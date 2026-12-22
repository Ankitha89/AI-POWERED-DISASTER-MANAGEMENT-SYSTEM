"""Deterministic tests: no Supabase, weather API or real disaster writes."""
import time
import unittest
from threading import Event, Thread
from unittest.mock import Mock

from hybrid_monitoring.web_scheduler import (
    WebMonitoringScheduler, SchedulerBusy, SchedulerForbidden,
)

ID = "900d5fb1-3169-4734-9828-b0aed680c621"
OWNER = "officer-one"
OTHER = "officer-two"


def wait_for(predicate):
    deadline = time.monotonic() + 3
    while time.monotonic() < deadline:
        if predicate():
            return
        time.sleep(0.005)
    raise AssertionError("Timed out waiting for worker")


class SchedulerTests(unittest.TestCase):
    def setUp(self):
        self.authorize = Mock(return_value="client")
        self.release = Event()
        self.entered = Event()
        self.release.set()

        def cycle(**kwargs):
            self.entered.set()
            if not self.release.wait(3):
                raise RuntimeError("Timed out")
            return {"disaster_id": kwargs["disaster_id"],
                    "status": "Monitoring Completed", "monitored_locations": 2,
                    "automatic_allocation_enabled": False, "allocation_result": None}

        self.cycle = Mock(side_effect=cycle)
        self.locations = Mock(return_value={
            "disaster_name": "Test flood", "locations": [{}],
        })
        self.manager = WebMonitoringScheduler(self.authorize, self.cycle, self.locations)

    def start(self, interval=60):
        return self.manager.start(OWNER, "test-token", "client", ID, interval)

    def tearDown(self):
        self.release.set()
        self.manager.stop(OWNER)
        wait_for(lambda: self.manager.status(OWNER)["state"] not in ("running", "stopping"))

    def test_start_cycle_and_stop(self):
        self.start()
        wait_for(lambda: self.manager.status(OWNER)["cycle_count"] == 1)
        status = self.manager.status(OWNER)
        self.assertEqual(status["history"][0]["monitored_locations"], 2)
        self.assertTrue(status["next_run_at"])
        self.assertFalse(status["latest_result"]["automatic_allocation_enabled"])
        self.assertIsNone(status["latest_result"]["allocation_result"])
        self.assertNotIn("test-token", repr(status))
        self.manager.stop(OWNER)
        wait_for(lambda: self.manager.status(OWNER)["state"] == "stopped")
        self.assertIsNone(self.manager.status(OWNER)["next_run_at"])
        self.assertGreaterEqual(self.authorize.call_count, 2)

    def test_duplicate_and_manual_blocked_and_owner_protected(self):
        self.start()
        with self.assertRaises(SchedulerBusy):
            self.start()
        with self.assertRaises(SchedulerBusy):
            self.manager.run_manual("client", ID, self.cycle)
        other = self.manager.status(OTHER)
        self.assertEqual(other["state"], "busy")
        self.assertIsNone(other["disaster_id"])
        self.assertIsNone(other["latest_result"])
        with self.assertRaises(SchedulerForbidden):
            self.manager.stop(OTHER)

    def test_stop_waits_for_in_progress_cycle(self):
        self.release.clear()
        self.start()
        self.assertTrue(self.entered.wait(2))
        self.assertEqual(self.manager.stop(OWNER)["state"], "stopping")
        with self.assertRaises(SchedulerBusy):
            self.start()
        self.release.set()
        wait_for(lambda: self.manager.status(OWNER)["state"] == "stopped")
        self.manager.run_manual("client", ID, self.cycle)
        self.assertEqual(self.cycle.call_count, 2)

    def test_authorization_failure_stops(self):
        self.authorize.side_effect = PermissionError("internal detail")
        self.start()
        wait_for(lambda: self.manager.status(OWNER)["state"] == "failed")
        self.cycle.assert_not_called()
        self.assertNotIn("internal detail", self.manager.status(OWNER)["error"])

    def test_invalid_inputs_and_no_coordinates(self):
        for interval in (0, True, None, 59, 3601, 60.5):
            with self.assertRaises(ValueError):
                self.start(interval)
        with self.assertRaises(ValueError):
            self.manager.start(OWNER, "test-token", "client", "invalid", 60)
        self.locations.return_value["locations"] = []
        with self.assertRaises(ValueError):
            self.start()

    def test_manual_cycle_prevents_scheduler_start(self):
        self.release.clear()
        thread = Thread(target=self.manager.run_manual,
                        args=("client", ID, self.cycle), daemon=True)
        thread.start()
        try:
            self.assertTrue(self.entered.wait(2))
            self.assertTrue(self.manager.status(OWNER)["manual_running"])
            with self.assertRaises(SchedulerBusy):
                self.start()
        finally:
            self.release.set()
            thread.join(3)
        self.assertFalse(thread.is_alive())
        self.assertFalse(self.manager.status(OWNER)["manual_running"])
        self.start()

    def test_worker_rejects_unsafe_result(self):
        self.cycle.side_effect = None
        self.cycle.return_value = {"disaster_id": ID,
                                   "automatic_allocation_enabled": True}
        self.start()
        wait_for(lambda: self.manager.status(OWNER)["state"] == "failed")
        self.assertIsNone(self.manager.status(OWNER)["latest_result"])

    def test_reauthorization_failure_does_not_publish(self):
        self.authorize.side_effect = ["client", PermissionError("revoked")]
        self.start()
        wait_for(lambda: self.manager.status(OWNER)["state"] == "failed")
        self.assertIsNone(self.manager.status(OWNER)["latest_result"])
        self.assertEqual(self.manager.status(OWNER)["history"], [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
