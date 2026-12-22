import React, { useEffect, useRef, useState } from 'react';
import { Clock, Loader2, Play, Square } from 'lucide-react';
import { requestLiveApi } from '../../services/liveApi';
import { validateMonitoringResponse } from '../../services/monitoringService';
import type { DisasterMonitoringResponse } from '../../types/monitoring';
import { EnvironmentalMonitoringResults } from './EnvironmentalMonitoringResults';
import { GroundAssessmentResults } from './GroundAssessmentResults';

type State = 'idle' | 'busy' | 'running' | 'stopping' | 'stopped' | 'failed';

interface Cycle {
  cycle: number;
  finished_at: string;
  status: string;
  monitored_locations: number;
}

interface Snapshot {
  state: State;
  disaster_id: string | null;
  disaster_name: string | null;
  interval_seconds: number | null;
  cycle_running: boolean;
  manual_running: boolean;
  cycle_count: number;
  last_run_at: string | null;
  next_run_at: string | null;
  latest_result: DisasterMonitoringResponse | null;
  history: Cycle[];
  error: string | null;
}

function parseSnapshot(response: unknown): Snapshot {
  const envelope = response as { status?: unknown; data?: unknown } | null;
  const value = envelope?.data;
  if (envelope?.status !== 'success' || !value || typeof value !== 'object') {
    throw new Error('Invalid scheduler response.');
  }
  const s = value as Snapshot;
  const validDate = (x: unknown) => x === null ||
    (typeof x === 'string' && Number.isFinite(Date.parse(x)));
  const optionalString = (x: unknown) => x === null || typeof x === 'string';
  const count = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= 0;
  if (!['idle', 'busy', 'running', 'stopping', 'stopped', 'failed'].includes(s.state)
      || !optionalString(s.disaster_id) || !optionalString(s.disaster_name)
      || !optionalString(s.error)
      || !(s.interval_seconds === null || (count(s.interval_seconds) &&
        s.interval_seconds >= 60 && s.interval_seconds <= 3600))
      || typeof s.cycle_running !== 'boolean' || typeof s.manual_running !== 'boolean'
      || !count(s.cycle_count) || !validDate(s.last_run_at) || !validDate(s.next_run_at)
      || !Array.isArray(s.history) || s.history.length > 20
      || !s.history.every(h => h && count(h.cycle) && typeof h.finished_at === 'string'
        && validDate(h.finished_at) && typeof h.status === 'string' && count(h.monitored_locations))) {
    throw new Error('Invalid scheduler status information.');
  }
  if (['running', 'stopping', 'stopped', 'failed'].includes(s.state)
      && (!s.disaster_id || !s.disaster_name || s.interval_seconds === null)) {
    throw new Error('Missing scheduler disaster information.');
  }
  if (s.latest_result !== null) {
    if (!s.disaster_id) throw new Error('Missing scheduled disaster ID.');
    return { ...s, latest_result: validateMonitoringResponse(s.latest_result, s.disaster_id) };
  }
  return s;
}

function displayTime(value: string | null) {
  return value ? new Date(value).toLocaleString() : '—';
}

interface Props {
  selectedDisasterId: string | null;
  canStart: boolean;
  manualRunning: boolean;
  onBusyChange: (busy: boolean) => void;
}

export function ScheduledMonitoringPanel({
  selectedDisasterId, canStart, manualRunning, onBusyChange,
}: Props) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [interval, setIntervalSeconds] = useState(300);
  const [working, setWorking] = useState(false);
  const [pollError, setPollError] = useState('');
  const [actionError, setActionError] = useState('');
  const actionLock = useRef(false);
  const alive = useRef(false);
  const sequence = useRef(0);

  useEffect(() => {
    alive.current = true;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      if (!actionLock.current) {
        const version = ++sequence.current;
        try {
          const data = parseSnapshot(await requestLiveApi<unknown>('/monitoring/scheduler'));
          if (!cancelled && sequence.current === version) {
            setSnapshot(data);
            setPollError('');
          }
        } catch (error) {
          if (!cancelled && sequence.current === version) {
            setSnapshot(null);
            setPollError(error instanceof Error ? error.message : 'Scheduler unavailable.');
          }
        }
      }
      if (!cancelled) timer = setTimeout(poll, 5000);
    };

    void poll();
    return () => {
      cancelled = true;
      alive.current = false;
      sequence.current++;
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  const scheduleActive = snapshot?.state === 'running' ||
    snapshot?.state === 'stopping' || snapshot?.state === 'busy';

  useEffect(() => {
    onBusyChange(working || scheduleActive || !!snapshot?.manual_running);
  }, [working, scheduleActive, snapshot?.manual_running, onBusyChange]);

  async function action(kind: 'start' | 'stop') {
    if (actionLock.current) return;
    if (kind === 'start' && (!selectedDisasterId || !canStart || manualRunning ||
        !snapshot || scheduleActive || snapshot.manual_running)) return;
    if (kind === 'stop' && snapshot?.state !== 'running') return;
    actionLock.current = true;
    const version = ++sequence.current;
    setWorking(true);
    setActionError('');
    try {
      const data = parseSnapshot(await requestLiveApi<unknown>(
        '/monitoring/scheduler/' + kind, {
          method: 'POST',
          body: JSON.stringify(kind === 'start' ? {
            disaster_id: selectedDisasterId, interval_seconds: interval,
          } : {}),
        },
      ));
      if (alive.current && sequence.current === version) {
        setSnapshot(data);
        setPollError('');
      }
    } catch (error) {
      if (alive.current && sequence.current === version) {
        setSnapshot(null);
        setActionError((error instanceof Error ? error.message : 'Request failed.') +
          ' The status will be checked again before retrying.');
      }
    } finally {
      actionLock.current = false;
      if (alive.current) setWorking(false);
    }
  }

  const latest = snapshot?.latest_result;
  const label = !snapshot ? 'Status unavailable'
    : snapshot.state === 'running'
      ? snapshot.cycle_running ? 'Monitoring in progress' : 'Waiting for next cycle'
      : snapshot.state === 'busy' ? 'Running for another officer'
      : snapshot.state === 'stopping' ? 'Stopping after current cycle'
      : snapshot.state === 'failed' ? 'Stopped with error'
      : snapshot.state === 'stopped' ? 'Stopped' : 'Not running';

  return (
    <div className="space-y-4 border border-[#DCE6F2] rounded-xl p-4 bg-slate-50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#0B1F3A] flex items-center gap-2">
            <Clock className="w-4 h-4" /> Scheduled Monitoring
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Runs on the backend while it remains online and your session is authorized.
          </p>
        </div>
        <span role="status" className={`px-3 py-1 rounded-full text-xs font-semibold ${
          snapshot?.state === 'running' ? 'bg-green-100 text-green-800'
          : snapshot?.state === 'failed' || pollError ? 'bg-red-100 text-red-800'
          : 'bg-slate-200 text-slate-700'
        }`}>{(!snapshot && !pollError && !actionError) ? 'Checking status…' : label}</span>
      </div>

      {snapshot?.disaster_name && <p className="text-sm text-[#0B1F3A]">
        <strong>Scheduled disaster:</strong> {snapshot.disaster_name}
      </p>}

      <div className="flex flex-wrap gap-2 items-end">
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
          Monitoring interval
          <select value={interval} onChange={e => setIntervalSeconds(Number(e.target.value))}
            disabled={working || scheduleActive}
            className="bg-white border border-[#DCE6F2] rounded-lg px-3 py-2 text-sm">
            <option value={60}>1 minute</option>
            <option value={300}>5 minutes</option>
            <option value={900}>15 minutes</option>
            <option value={1800}>30 minutes</option>
            <option value={3600}>60 minutes</option>
          </select>
        </label>
        <button type="button" onClick={() => void action('start')}
          disabled={working || !snapshot || scheduleActive || manualRunning ||
            snapshot.manual_running || !selectedDisasterId || !canStart}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold px-4 py-2 disabled:opacity-50">
          {working ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          Start Scheduler
        </button>
        <button type="button" onClick={() => void action('stop')}
          disabled={working || snapshot?.state !== 'running'}
          className="inline-flex items-center gap-2 rounded-lg bg-white border border-red-200 text-red-700 text-sm font-semibold px-4 py-2 disabled:opacity-50">
          <Square className="w-4 h-4" /> Stop Scheduler
        </button>
      </div>

      {(pollError || actionError || snapshot?.error) && <div role="alert"
        className="bg-red-50 border border-red-200 p-3 rounded-lg text-sm text-red-700 space-y-1">
        {pollError && <p>{pollError}</p>}
        {actionError && <p>{actionError}</p>}
        {snapshot?.error && <p>{snapshot.error}</p>}
      </div>}

      {snapshot?.disaster_id && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {[
            ['Completed cycles', String(snapshot.cycle_count)],
            ['Interval', `${snapshot.interval_seconds! / 60} min`],
            ['Last cycle', displayTime(snapshot.last_run_at)],
            ['Next cycle', displayTime(snapshot.next_run_at)],
          ].map(([name, value]) => <div key={name} className="bg-white rounded-lg border border-slate-200 p-3">
            <p className="text-xs text-slate-500">{name}</p>
            <p className="text-sm font-semibold text-[#0B1F3A] mt-1">{value}</p>
          </div>)}
        </div>
      )}

      {latest && (
        <div className="space-y-3">
          <h4 className="font-semibold text-[#0B1F3A]">Latest scheduled result</h4>
          <div className="bg-white border border-slate-200 rounded-lg p-3 text-sm">
            <strong>{latest.status}</strong>
            <p className="text-xs text-slate-500 mt-1">{displayTime(latest.monitoring_time)}</p>
            <p className="mt-2">Locations: {latest.monitored_locations} · Verified reports: {latest.verified_ground_reports} · Pending updates: {latest.pending_update_count}</p>
            {latest.failed_locations.length > 0 && <p className="text-amber-700">
              Failed locations: {latest.failed_locations.length}
            </p>}
            {latest.skipped_locations.length > 0 && <p className="text-amber-700">
              Skipped locations: {latest.skipped_locations.length}
            </p>}
            {latest.inventory_error && <p className="text-amber-700">{latest.inventory_error}</p>}
          </div>
          <EnvironmentalMonitoringResults results={latest.monitoring_results} />
          <GroundAssessmentResults results={latest.monitoring_results} />
        </div>
      )}

      {!!snapshot?.history.length && <details className="bg-white rounded-lg p-3 border border-slate-200">
        <summary className="font-semibold cursor-pointer text-sm">Recent cycle history</summary>
        <div className="mt-2 space-y-2">
          {snapshot.history.map(c => <div key={c.cycle} className="text-xs border-t border-slate-100 pt-2">
            Cycle {c.cycle} · {displayTime(c.finished_at)} · {c.status} · {c.monitored_locations} locations
          </div>)}
        </div>
      </details>}
      <p className="text-xs text-slate-600">
        Stop the scheduler before signing out. The schedule and recent history reset when the backend restarts.
      </p>
    </div>
  );
}
