import React, { useRef, useState } from 'react';

import {
  Activity,
  Play,
  Loader2,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';
import { ScheduledMonitoringPanel } from './ScheduledMonitoringPanel';

import {
  EnvironmentalMonitoringResults,
} from './EnvironmentalMonitoringResults';

import {
  GroundAssessmentResults,
} from './GroundAssessmentResults';

import {
  runDisasterMonitoring,
} from '../../services/monitoringService';

import type {
  DisasterMonitoringResponse,
} from '../../types/monitoring';


export const HybridMonitoringPanel: React.FC = () => {

  const { user, liveDashboardData, liveDashboardLoading, liveDashboardError } = useApp();

  const [selectedDisasterId, setSelectedDisasterId] =
    useState('');

  const [running, setRunning] = useState(false);

  const [error, setError] = useState('');

  const [result, setResult] =
    useState<DisasterMonitoringResponse | null>(null);

  const requestLock = useRef(false);
  const [schedulerBusy, setSchedulerBusy] = useState(false);


  // Only active flood disasters support monitoring

  const eligibleDisasters =
    liveDashboardData?.disasters.filter(
      disaster =>
        disaster.status?.toLowerCase() === 'active' &&
        disaster.type?.toLowerCase() === 'flood'
    ) ?? [];


  const selectedDisaster = eligibleDisasters.find(
    disaster => disaster.id === selectedDisasterId
  );


  const visibleResult =
    selectedDisaster &&
    result?.disaster_id === selectedDisaster.id
      ? result
      : null;


  // Change selected disaster

  const handleDisasterChange = (id: string) => {

    setSelectedDisasterId(id);

    setResult(null);

    setError('');

  };


  // Execute actual hybrid monitoring

  const handleRunMonitoring = async () => {

    if (requestLock.current || schedulerBusy || liveDashboardLoading || liveDashboardError) return;

    if (!selectedDisaster) {

      setError('Please select an active flood disaster.');

      return;

    }

    requestLock.current = true;

    setRunning(true);

    setError('');

    setResult(null);

    try {

      const response = await runDisasterMonitoring(
        selectedDisaster.id
      );

      setResult(response);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to execute disaster monitoring.'
      );

    } finally {

      requestLock.current = false;

      setRunning(false);

    }

  };


  return (

    <section className="bg-white border border-[#DCE6F2] rounded-2xl p-5 shadow-sm space-y-5">

      {/* Panel heading */}

      <div className="flex items-start gap-3">

        <div className="bg-blue-50 rounded-xl p-3">

          <Activity className="w-6 h-6 text-blue-600" />

        </div>

        <div>

          <h2 className="text-lg font-bold text-[#0B1F3A]">

            Hybrid Monitoring Control Panel

          </h2>

          <p className="text-xs text-[#71839B] mt-1">

            Automatic environmental monitoring combined
            with verified ground assessments.

          </p>

        </div>

      </div>


      {/* Disaster selection */}

      <div>

        <label
          htmlFor="monitoring-disaster"
          className="block text-sm font-semibold text-[#334E68] mb-2"
        >

          Select Active Flood Disaster

        </label>

        <select
          id="monitoring-disaster"
          value={selectedDisasterId}
          disabled={running}
          onChange={e =>
            handleDisasterChange(e.target.value)
          }
          className="w-full bg-white border border-[#DCE6F2] rounded-lg px-4 py-3 text-sm text-[#0B1F3A] disabled:opacity-60"
        >

          <option value="">

            Select disaster event

          </option>

          {eligibleDisasters.map(disaster => (

            <option
              key={disaster.id}
              value={disaster.id}
            >

              {disaster.title} — {disaster.location}

            </option>

          ))}

        </select>

        {eligibleDisasters.length === 0 && (

          <p className="text-sm text-amber-700 mt-2">

            No active flood disasters are available.

          </p>

        )}

      </div>


      <ScheduledMonitoringPanel
        key={user?.id ?? 'signed-out'}
        selectedDisasterId={selectedDisaster?.id ?? null}
        canStart={!!user && user.role === 'government' && !liveDashboardLoading && !liveDashboardError}
        manualRunning={running}
        onBusyChange={setSchedulerBusy}
      />

      {/* Run monitoring button */}

      <button
        type="button"
        disabled={running || schedulerBusy || !selectedDisaster || liveDashboardLoading || !!liveDashboardError}
        onClick={handleRunMonitoring}
        className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F3A] rounded-xl text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >

        {running ? (

          <Loader2 className="w-4 h-4 animate-spin" />

        ) : (

          <Play className="w-4 h-4" />

        )}

        {running
          ? 'Monitoring in Progress...'
          : 'Run Monitoring'}

      </button>


      {/* Loading information */}

      {running && (

        <div
          role="status"
          className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800"
        >

          Fetching rainfall forecasts, river discharge
          and verified ground reports.

          Please wait until the monitoring cycle finishes.

        </div>

      )}


      {/* Error information */}

      {error && (

        <div
          role="alert"
          className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700"
        >

          <AlertTriangle className="w-5 h-5 shrink-0" />

          <span>{error}</span>

        </div>

      )}


      {/* Monitoring cycle summary */}

      {visibleResult && (

        <div className="border border-[#DCE6F2] rounded-xl p-4 space-y-4">

          <div
            role="status"
            className={`rounded-lg p-3 text-sm font-semibold ${
              visibleResult.status === 'Monitoring Completed'
                ? 'bg-green-50 text-green-700'
                : visibleResult.status === 'Monitoring Failed'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-amber-50 text-amber-800'
            }`}
          >

            {visibleResult.status}

          </div>

          <p className="text-sm font-semibold text-[#0B1F3A]">

            {visibleResult.disaster_name}

          </p>

          <div className="flex items-center gap-2 text-xs text-slate-500">

            <Clock className="w-4 h-4" />

            {new Date(
              visibleResult.monitoring_time
            ).toLocaleString()}

          </div>


          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

            <div className="bg-slate-50 rounded-lg p-3">

              <p className="text-xs text-slate-500">

                Monitored Locations

              </p>

              <p className="text-2xl font-bold text-[#0B1F3A] mt-1">

                {visibleResult.monitored_locations}

              </p>

            </div>

            <div className="bg-green-50 rounded-lg p-3">

              <p className="text-xs text-green-700">

                Verified Ground Reports

              </p>

              <p className="text-2xl font-bold text-green-700 mt-1">

                {visibleResult.verified_ground_reports}

              </p>

            </div>

            <div className="bg-amber-50 rounded-lg p-3">

              <p className="text-xs text-amber-700">

                Pending Updates

              </p>

              <p className="text-2xl font-bold text-amber-700 mt-1">

                {visibleResult.pending_update_count}

              </p>

            </div>

            <div className="bg-red-50 rounded-lg p-3">

              <p className="text-xs text-red-700">

                Failed Locations

              </p>

              <p className="text-2xl font-bold text-red-700 mt-1">

                {visibleResult.failed_locations.length}

              </p>

            </div>

          </div>

          {visibleResult.skipped_locations.length > 0 && (

            <p className="text-sm text-amber-700">

              Skipped locations: {
                visibleResult.skipped_locations.length
              }

            </p>

          )}

          {visibleResult.inventory_error && (

            <p className="text-sm text-amber-700">

              Inventory information unavailable: {
                visibleResult.inventory_error
              }

            </p>

          )}

        </div>

      )}


      {/* Village-wise Environmental Monitoring */}

      {visibleResult && (

        <EnvironmentalMonitoringResults
          results={visibleResult.monitoring_results}
        />

      )}


      {/* Verified Ground Assessment Results */}

      {visibleResult && (

        <GroundAssessmentResults
          results={visibleResult.monitoring_results}
        />

      )}


      {/* Allocation safety information */}

      <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">

        <ShieldCheck className="w-5 h-5 text-green-600 shrink-0" />

        <div>

          <p className="text-sm font-semibold text-[#0B1F3A]">

            Automatic Resource Allocation Disabled

          </p>

          <p className="text-xs text-[#526985] mt-1 leading-relaxed">

            Monitoring collects environmental information
            and verified ground assessments. Resource
            allocation requires a separate authorized
            operation.

          </p>

        </div>

      </div>

    </section>

  );

};