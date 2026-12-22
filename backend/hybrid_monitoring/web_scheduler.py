"""Single-process, read-only monitoring scheduler for the local Flask app."""
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from threading import Event, Lock, Thread
from uuid import UUID

from database.authorization import require_government
from hybrid_monitoring.database_monitoring_cycle import run_database_monitoring_cycle
from hybrid_monitoring.supabase_monitoring_adapter import get_monitoring_locations


class SchedulerBusy(Exception):
    pass


class SchedulerForbidden(Exception):
    pass


ACTIVE = {"running", "stopping"}


def now():
    return datetime.now(timezone.utc)


class WebMonitoringScheduler:
    def __init__(self, authorize=require_government,
                 cycle=run_database_monitoring_cycle,
                 locations=get_monitoring_locations):
        self._authorize = authorize
        self._cycle = cycle
        self._locations = locations
        self._lock = Lock()
        self._manual_running = False
        self._owner = None
        self._job = None
        self._stop = None

    def _active(self):
        return self._job is not None and self._job["state"] in ACTIVE

    def _snapshot(self, owner):
        if self._job is not None and self._owner == owner:
            data = deepcopy(self._job)
        else:
            data = {
                "state": "busy" if self._active() else "idle",
                "disaster_id": None, "disaster_name": None,
                "interval_seconds": None, "cycle_running": False,
                "last_run_at": None, "next_run_at": None,
                "cycle_count": 0, "latest_result": None,
                "history": [], "error": None,
            }
        data["manual_running"] = self._manual_running
        return data

    def status(self, owner):
        with self._lock:
            return self._snapshot(owner)

    def start(self, owner, token, client, disaster_id, interval):
        if not isinstance(disaster_id, str):
            raise ValueError("Select an active flood disaster.")
        try:
            disaster_id = str(UUID(disaster_id))
        except ValueError:
            raise ValueError("Invalid disaster ID.") from None
        if type(interval) is not int or not 60 <= interval <= 3600:
            raise ValueError("Interval must be a whole number from 60 to 3600 seconds.")

        with self._lock:
            if self._active() or self._manual_running:
                raise SchedulerBusy("Another monitoring operation is already running.")
        locations = self._locations(client, disaster_id)
        if not locations["locations"]:
            raise ValueError("The disaster has no villages with valid coordinates.")

        with self._lock:
            if self._active() or self._manual_running:
                raise SchedulerBusy("Another monitoring operation is already running.")
            self._owner = owner
            self._job = {
                "state": "running", "disaster_id": disaster_id,
                "disaster_name": locations["disaster_name"],
                "interval_seconds": interval, "cycle_running": False,
                "last_run_at": None, "next_run_at": now().isoformat(),
                "cycle_count": 0, "latest_result": None,
                "history": [], "error": None,
            }
            stop = Event()
            self._stop = stop
            worker = Thread(target=self._worker,
                            args=(token, disaster_id, interval, stop),
                            name="web-monitoring-scheduler", daemon=True)
            try:
                worker.start()
            except Exception:
                self._job.update(state="failed", next_run_at=None,
                                 error="Unable to start the monitoring worker.")
                self._stop = None
                raise
            return self._snapshot(owner)

    def stop(self, owner):
        with self._lock:
            if self._active():
                if self._owner != owner:
                    raise SchedulerForbidden("Only the officer who started monitoring can stop it.")
                self._stop.set()
                self._job.update(state="stopping", next_run_at=None)
            return self._snapshot(owner)

    def run_manual(self, client, disaster_id, runner=run_database_monitoring_cycle):
        with self._lock:
            if self._active() or self._manual_running:
                raise SchedulerBusy("Stop scheduled monitoring or wait for the current cycle to finish.")
            self._manual_running = True
        try:
            return runner(client=client, disaster_id=disaster_id)
        finally:
            with self._lock:
                self._manual_running = False

    def _worker(self, token, disaster_id, interval, stop):
        failure = None
        auth_failed = False
        try:
            while not stop.is_set():
                with self._lock:
                    if stop.is_set():
                        break
                    self._job.update(cycle_running=True, next_run_at=None)
                try:
                    client = self._authorize(token)
                except Exception:
                    auth_failed = True
                    failure = "Government authorization expired, was revoked, or is unavailable."
                    break
                if stop.is_set():
                    break
                try:
                    result = self._cycle(client=client, disaster_id=disaster_id)
                    if (not isinstance(result, dict)
                            or result.get("disaster_id") != disaster_id
                            or result.get("automatic_allocation_enabled") is not False
                            or "allocation_result" not in result
                            or result["allocation_result"] is not None):
                        raise RuntimeError("Unexpected monitoring result")
                except Exception:
                    failure = "Monitoring cycle failed. Check backend connectivity and disaster data."
                    break
                try:
                    self._authorize(token)
                except Exception:
                    auth_failed = True
                    failure = "Government authorization expired, was revoked, or is unavailable."
                    break

                finished = now()
                with self._lock:
                    job = self._job
                    job["cycle_count"] += 1
                    job["last_run_at"] = finished.isoformat()
                    job["latest_result"] = result
                    job["cycle_running"] = False
                    job["history"].insert(0, {
                        "cycle": job["cycle_count"],
                        "finished_at": finished.isoformat(),
                        "status": result.get("status"),
                        "monitored_locations": result.get("monitored_locations", 0),
                    })
                    del job["history"][20:]
                    job["next_run_at"] = (
                        None if stop.is_set()
                        else (finished + timedelta(seconds=interval)).isoformat()
                    )
                if stop.wait(interval):
                    break
        except Exception:
            failure = "Monitoring scheduler stopped after an unexpected failure."
        finally:
            with self._lock:
                self._job.update(state="failed" if failure else "stopped",
                                 cycle_running=False, next_run_at=None, error=failure)
                if auth_failed:
                    self._job.update(latest_result=None, history=[])
                self._stop = None


web_scheduler = WebMonitoringScheduler()
