import React from 'react';
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

export const DataSyncStatus: React.FC = () => {
  const {
    liveDashboardData,
    liveDashboardLoading,
    liveDashboardRefreshing,
    liveDashboardLastUpdated,
    liveDashboardError,
  } = useApp();

  const lastUpdated = liveDashboardLastUpdated
    ? new Date(liveDashboardLastUpdated)
        .toLocaleTimeString()
    : 'Not synchronized';

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center
      justify-between gap-3 rounded-lg border
      border-[#DCE6F2] bg-white px-4 py-3"
    >
      <div className="flex items-center gap-2">

        {liveDashboardError ? (
          <>
            <AlertTriangle
              className="w-4 h-4 text-amber-600"
            />

            <span className="text-xs font-medium
              text-amber-700">
              {liveDashboardData
                ? 'Showing last known data'
                : 'Data unavailable'}
            </span>
          </>
        ) : liveDashboardRefreshing ? (
          <>
            <RefreshCw
              className="w-4 h-4 animate-spin
              text-blue-600"
            />

            <span className="text-xs font-medium
              text-blue-700">
              Synchronizing data...
            </span>
          </>
        ) : liveDashboardLoading ? (
          <>
            <RefreshCw
              className="w-4 h-4 animate-spin
              text-blue-600"
            />

            <span className="text-xs font-medium
              text-blue-700">
              Connecting to database...
            </span>
          </>
        ) : liveDashboardData ? (
          <>
            <CheckCircle2
              className="w-4 h-4 text-emerald-600"
            />

            <span className="text-xs font-medium
              text-emerald-700">
              Database Connected
            </span>
          </>
        ) : (
          <span className="text-xs text-slate-500">
            Waiting for database records
          </span>
        )}

      </div>

      <div className="flex items-center gap-2
        text-xs text-slate-500">

        <Clock className="w-3.5 h-3.5" />

        Last synchronized: {lastUpdated}

      </div>

      {liveDashboardError && (
        <p className="w-full text-xs text-amber-700">
          {liveDashboardError}
        </p>
      )}

    </div>
  );
};