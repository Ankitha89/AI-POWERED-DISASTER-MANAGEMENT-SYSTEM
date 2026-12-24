import { HistoricalMLPanel } from '../components/ml/HistoricalMLPanel';
import { PageLoadingSkeleton } from '../components/common/PageLoadingSkeleton';
import { DataSyncStatus } from '../components/common/DataSyncStatus';
import React, { useMemo, useState } from 'react';

import {
  Activity,
  Plus,
  Search,
  RefreshCw,
  AlertTriangle,
  SlidersHorizontal,
  MapPin,
} from 'lucide-react';

import { useApp } from '../context/AppContext';

import {
  HybridMonitoringPanel,
} from '../components/monitoring/HybridMonitoringPanel';

import {
  LiveTacticalMap,
} from '../components/common/LiveTacticalMap';

import {
  LogDisasterForm,
} from '../components/disasters/LogDisasterForm';


export const LiveDisasterMonitoringPage: React.FC = () => {

  const {
    user,
    liveDashboardData,
    liveDashboardLoading,
    liveDashboardError,
    refreshLiveDashboard,
  } = useApp();


  // Search and filter states

  const [search, setSearch] = useState('');

  const [logDisasterOpen, setLogDisasterOpen] =
    useState(false);

  const [typeFilter, setTypeFilter] = useState('All');

  const [severityFilter, setSeverityFilter] = useState('All');

  const [statusFilter, setStatusFilter] = useState('All');


  // Retrieve actual disaster records

  const disasters = liveDashboardData?.disasters ?? [];


  // Available disaster types

  const disasterTypes = useMemo(() => {

    return Array.from(
      new Set(
        disasters.map(
          disaster => disaster.type.toLowerCase()
        )
      )
    ).sort();

  }, [disasters]);


  // Filter actual database records

  const filteredDisasters = useMemo(() => {

    const searchTerm = search.trim().toLowerCase();

    return disasters.filter(disaster => {

      const matchSearch =
        !searchTerm ||
        disaster.title.toLowerCase().includes(searchTerm) ||
        disaster.location.toLowerCase().includes(searchTerm) ||
        disaster.id.toLowerCase().includes(searchTerm);

      const matchType =
        typeFilter === 'All' ||
        disaster.type.toLowerCase() === typeFilter;

      const matchSeverity =
        severityFilter === 'All' ||
        disaster.severity === severityFilter;

      const matchStatus =
        statusFilter === 'All' ||
        disaster.status?.toLowerCase() === statusFilter;

      return (
        matchSearch &&
        matchType &&
        matchSeverity &&
        matchStatus
      );

    });

  }, [
    disasters,
    search,
    typeFilter,
    severityFilter,
    statusFilter,
  ]);


  // Disaster IDs matching the current filters

  const filteredDisasterIds = useMemo(
    () => filteredDisasters.map(disaster => disaster.id),
    [filteredDisasters]
  );


  // Restrict this page to Government users

  if (user?.role !== 'government') {
    return null;
  }


  // Format nullable numerical values

  const formatNumber = (value: number | null) => {

    return value === null
      ? 'Unavailable'
      : value.toLocaleString();

  };


  // Format severity colours

  const severityClass = (severity: string | null) => {

    switch (severity) {

      case 'Critical':
        return 'bg-red-50 text-red-700';

      case 'High':
        return 'bg-orange-50 text-orange-700';

      case 'Moderate':
        return 'bg-amber-50 text-amber-700';

      case 'Low':
        return 'bg-green-50 text-green-700';

      default:
        return 'bg-slate-100 text-slate-600';

    }

  };


  const filterClass =
    'w-full h-11 px-3 text-sm bg-[#F8FAFD] ' +
    'border border-[#DCE6F2] rounded-xl ' +
    'text-[#0B1F3A] focus:outline-none ' +
    'focus:border-blue-500';


  return (

    <div className="space-y-7 pb-6">

      {/* Page Header */}

      <section className="relative overflow-hidden rounded-2xl bg-[#0B1F3A] px-6 py-7 sm:px-8 sm:py-8 shadow-lg">

        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">

          <div>

            <div className="flex items-center gap-2 text-blue-200 text-xs font-bold uppercase tracking-widest mb-3">

              <Activity className="w-4 h-4" />

              Operations Control Centre

            </div>

            <h1 style={{ color: "#FFFFFF" }} className="text-2xl sm:text-3xl font-bold text-white">

              Multi-Disaster Monitoring

            </h1>

            <p className="mt-3 text-sm text-slate-300">

              Monitor actual disaster events and affected
              regions using authenticated database records.

            </p>

          </div>

          <div className="flex flex-wrap items-center gap-3">

          <button
            type="button"
            disabled={liveDashboardLoading}
            onClick={() => setLogDisasterOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-white text-[#0B1F3A] rounded-xl disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />

            Log Disaster Event

          </button>

          <button
            type="button"
            disabled={liveDashboardLoading}
            onClick={() => void refreshLiveDashboard()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-white text-[#0B1F3A] rounded-xl disabled:opacity-50"
          >

            <RefreshCw
              className={`w-4 h-4 ${
                liveDashboardLoading ? 'animate-spin' : ''
              }`}
            />

            Refresh Data

          </button>

          </div>

        </div>

      </section>


      <DataSyncStatus />

      {liveDashboardLoading && !liveDashboardData ? (
        <PageLoadingSkeleton
          message="Loading disaster records..."
        />
      ) : liveDashboardError || !liveDashboardData ? (

        /* Error State */

        <section className="bg-white border border-red-200 rounded-xl p-6">

          <div className="flex items-center gap-2 text-red-700 font-semibold">

            <AlertTriangle className="w-5 h-5" />

            Disaster records unavailable

          </div>

          <p className="mt-2 text-sm text-slate-600">

            {liveDashboardError ||
              'No live database response received.'}

          </p>

        </section>

      ) : (

        <>

          {/* Data Source Information */}

          <section className="bg-white border border-[#DCE6F2] rounded-xl p-4">

            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]">

              <Activity className="w-4 h-4 text-blue-600" />

              Connected Database Records

            </div>

            <p className="text-xs text-[#71839B] mt-2">

              Records are retrieved from Supabase through
              the authenticated Flask API. Use the Hybrid
              Monitoring Control Panel to initiate live
              flood monitoring.

            </p>

          </section>


          {/* Search and Filters */}

          <section className="bg-white border border-[#DCE6F2] rounded-2xl p-5 shadow-sm">

            <div className="flex items-center gap-2 mb-4">

              <SlidersHorizontal className="w-5 h-5 text-blue-700" />

              <h2 className="text-sm font-bold text-[#0B1F3A]">

                Disaster Event Filters

              </h2>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">

              <div className="relative">

                <Search className="w-4 h-4 text-[#71839B] absolute left-3 top-1/2 -translate-y-1/2" />

                <input
                  type="text"
                  aria-label="Search disaster events"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search event or location..."
                  className={`${filterClass} pl-10`}
                />

              </div>

              <select
                aria-label="Filter by disaster type"
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className={filterClass}
              >

                <option value="All">

                  All Disaster Types

                </option>

                {disasterTypes.map(type => (

                  <option key={type} value={type}>

                    {type.charAt(0).toUpperCase() + type.slice(1)}

                  </option>

                ))}

              </select>

              <select
                aria-label="Filter by severity"
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value)}
                className={filterClass}
              >

                <option value="All">All Severities</option>

                <option value="Critical">Critical</option>

                <option value="High">High</option>

                <option value="Moderate">Moderate</option>

                <option value="Low">Low</option>

              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className={filterClass}
              >

                <option value="All">All Statuses</option>

                <option value="active">Active</option>

                <option value="resolved">Resolved</option>

                <option value="closed">Closed</option>

              </select>

            </div>

          </section>


          {/* Actual Disaster Event Register */}

          <section className="bg-white border border-[#DCE6F2] rounded-2xl shadow-sm overflow-hidden">

            <div className="px-6 py-5 border-b border-[#E6EEF8] flex flex-wrap items-center justify-between gap-3">

              <div>

                <h2 className="text-lg font-bold text-[#0B1F3A]">

                  Disaster Event Register

                </h2>

                <p className="text-xs text-[#71839B] mt-1">

                  Actual disaster records and linked village data

                </p>

              </div>

              <span className="text-xs font-semibold bg-[#F1F5FA] text-[#526985] rounded-lg px-3 py-2">

                {filteredDisasters.length} matching events

              </span>

            </div>

            <div className="w-full min-w-0 overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Disaster monitoring table">
<p className="px-4 py-2 text-xs text-[#5B7290]">
              Scroll horizontally to view all disaster details.
            </p>

              <table className="w-full min-w-[950px] text-left border-collapse">

                <thead>

                  <tr className="bg-[#F4F7FB] text-xs uppercase font-bold text-[#526985]">

                    <th className="py-4 px-5">Event</th>

                    <th className="py-4 px-3">Type</th>

                    <th className="py-4 px-3">Location</th>

                    <th className="py-4 px-3">Villages</th>

                    <th className="py-4 px-3">Affected Population</th>

                    <th className="py-4 px-3">Recorded Severity</th>

                    <th className="py-4 px-3">Status</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-[#E8EEF5] text-sm">

                  {filteredDisasters.length === 0 ? (

                    <tr>

                      <td colSpan={7} className="py-12 text-center text-[#71839B]">

                        {disasters.length === 0
                          ? 'No disaster records available.'
                          : 'No events match the selected filters.'}

                      </td>

                    </tr>

                  ) : (

                    filteredDisasters.map(disaster => (

                      <tr
                        key={disaster.id}
                        className="hover:bg-[#F5F9FE]"
                      >

                        <td className="py-4 px-5">

                          <div className="font-bold text-[#0B1F3A]">

                            {disaster.title}

                          </div>

                          <div className="text-xs text-[#71839B] mt-1">

                            {disaster.description ||
                              'No description provided'}

                          </div>

                        </td>

                        <td className="py-4 px-3 capitalize">

                          {disaster.type}

                        </td>

                        <td className="py-4 px-3">

                          <div className="flex items-center gap-1">

                            <MapPin className="w-4 h-4 text-[#71839B]" />

                            {disaster.location}

                          </div>

                        </td>

                        <td className="py-4 px-3">

                          {disaster.villagesImpacted}

                        </td>

                        <td className="py-4 px-3 font-semibold tabular-nums">

                          {formatNumber(disaster.affectedPopulation)}

                        </td>

                        <td className="py-4 px-3">

                          <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${severityClass(disaster.severity)}`}>

                            {disaster.severity || 'Unavailable'}

                          </span>

                        </td>

                        <td className="py-4 px-3 capitalize">

                          {disaster.status || 'Unavailable'}

                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

          </section>


          {/* Live Regional Disaster Map */}

          <section className="bg-white border border-[#DCE6F2] rounded-2xl p-5 shadow-sm">

            <div className="mb-5">

              <h2 className="text-lg font-bold text-[#0B1F3A]">

                Regional Disaster Map

              </h2>

              <p className="text-xs text-[#71839B] mt-1">

                Geographic records associated with the
                currently filtered disaster events.

              </p>

            </div>

            {filteredDisasters.length === 0 ? (

              <div className="bg-slate-50 border border-[#DCE6F2] rounded-xl p-8 text-center text-sm text-[#526985]">

                No disaster events match the selected filters.
                Adjust the filters to display geographic records.

              </div>

            ) : (

              <LiveTacticalMap
                disasterIds={filteredDisasterIds}
              />

            )}

          </section>


          {/* Live Hybrid Monitoring */}

          <HybridMonitoringPanel />

          {user?.role === 'government' && (
            <HistoricalMLPanel
              key={user.id}
              ownerId={user.id}
            />
          )}

        </>

      )}

      <LogDisasterForm
        open={logDisasterOpen}
        onClose={() => setLogDisasterOpen(false)}
        onCreated={async () => {
          await refreshLiveDashboard();
        }}
      />

    </div>

  );

};