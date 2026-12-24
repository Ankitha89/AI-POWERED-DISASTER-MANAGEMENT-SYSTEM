import { MLModelSummary } from '../components/ml/MLModelSummary';
import { PageLoadingSkeleton } from '../components/common/PageLoadingSkeleton';
import { DataSyncStatus } from '../components/common/DataSyncStatus';
import { LiveTacticalMap } from '../components/common/LiveTacticalMap';
import React from 'react';
import {
  Activity,
  MapPin,
  Building2,
  Route,
  RefreshCw,
  PackageCheck,
} from 'lucide-react';

import { StatCard } from '../components/common/StatCard';
import { useApp } from '../context/AppContext';

const formatNumber = (value: number | null) =>
  value === null ? 'Unavailable' : value.toLocaleString();

function sumKnown(values: (number | null)[]): number | null {
  if (values.some(value => value === null)) return null;

  return values.reduce<number>(
    (total, value) => total + (value ?? 0),
    0
  );
}

const panelClass =
  'bg-white border border-[#DCE6F2] rounded-xl p-5';

export const LiveGovernmentDashboard: React.FC = () => {
  const {
    user,
    setActivePage,
    liveDashboardData,
    liveDashboardLoading,
    liveDashboardError,
    refreshLiveDashboard,
  } = useApp();

  if (!user || user.role !== 'government') return null;

  const refreshButton = (
    <button
      type="button"
      onClick={refreshLiveDashboard}
      disabled={liveDashboardLoading}
      className="inline-flex items-center gap-2 px-4 py-2
      text-xs font-semibold text-white bg-[#0B1F3A]
      rounded-lg disabled:opacity-50"
    >
      <RefreshCw className="w-4 h-4" />
      Refresh Data
    </button>
  );

  if (liveDashboardLoading && !liveDashboardData) {
    return (
      <PageLoadingSkeleton
        message="Loading disaster dashboard..."
      />
    );
  }

  if (!liveDashboardData) {
    return (
      <div className={panelClass}>
        <h2 className="font-semibold text-red-700">
          Dashboard data unavailable
        </h2>

        <p className="text-sm my-4">
          {liveDashboardError ??
            'No live dashboard response received.'}
        </p>

        {refreshButton}
      </div>
    );
  }

  const {
    disasters,
    villages,
    reliefCentres,
    roads,
    resources,
  } = liveDashboardData;

  const activeDisasters = disasters.filter(
    disaster => disaster.status?.toLowerCase() === 'active'
  );

  const activeDisasterIds = new Set(
    activeDisasters.map(disaster => disaster.id)
  );

  const activeVillages = villages.filter(
    village =>
      village.disasterId !== null &&
      activeDisasterIds.has(village.disasterId)
  );

  const activeCentres = reliefCentres.filter(
    centre => centre.status?.toLowerCase() === 'active'
  );

  const highPriorityVillages = activeVillages.filter(
    village =>
      village.severity === 'Critical' ||
      village.severity === 'High'
  );

  const affectedPopulation = sumKnown(
    activeVillages.map(village => village.affectedCount)
  );

  const totalCapacity = sumKnown(
    activeCentres.map(centre => centre.capacity)
  );

  const totalOccupied = sumKnown(
    activeCentres.map(centre => centre.occupied)
  );

  const openRoads = roads.filter(
    road => road.status === 'Open'
  ).length;

  const blockedRoads = roads.filter(
    road => road.status === 'Blocked'
  ).length;

  const severityRank: Record<string, number> = {
    Critical: 1,
    High: 2,
    Moderate: 3,
    Low: 4,
  };

  const priorityVillages = [...activeVillages].sort(
    (a, b) =>
      (severityRank[a.severity ?? ''] ?? 5) -
      (severityRank[b.severity ?? ''] ?? 5)
  );

  const resourceGroups = new Map<
    string,
    {
      name: string;
      unit: string;
      quantities: (number | null)[];
    }
  >();

  resources.forEach(resource => {
    const key = JSON.stringify([
      resource.name,
      resource.unit,
    ]);

    const existing = resourceGroups.get(key);

    if (existing) {
      existing.quantities.push(resource.availableQty);
    } else {
      resourceGroups.set(key, {
        name: resource.name,
        unit: resource.unit,
        quantities: [resource.availableQty],
      });
    }
  });

  const resourceTotals = Array.from(
    resourceGroups.values()
  ).map(resource => ({
    name: resource.name,
    unit: resource.unit,
    quantity: sumKnown(resource.quantities),
  }));

  return (
    <div className="space-y-6">

      {/* Government Header */}
      <div className={`${panelClass} flex flex-wrap
        items-center justify-between gap-4`}>

        <div>
          <p className="text-xs font-medium text-[#1D4ED8]">
            Government Authority · Database Connected
          </p>

          <h1 className="mt-1 text-2xl font-bold
            text-[#0B1F3A] font-display">
            Disaster Management Command Centre
          </h1>

          <p className="mt-1 text-sm text-[#4A6282]">
            Operational records retrieved from Supabase
            through the authenticated Flask API.
          </p>
        </div>

        {refreshButton}
      </div>

      <DataSyncStatus />

      <p className="text-xs text-slate-500">
        Development environment · TEST records are
        demonstration data. Dashboard is read-only.
        Other unfinished pages may contain simulated data.
      </p>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2
        xl:grid-cols-4 gap-4">

        <StatCard
          label="Active Disasters"
          value={activeDisasters.length}
          detail={`${formatNumber(affectedPopulation)}
            recorded affected population`}
          icon={Activity}
          tone="crimson"
        />

        <StatCard
          label="Affected Villages"
          value={activeVillages.length}
          detail={`${highPriorityVillages.length}
            recorded high or critical severity`}
          icon={MapPin}
          tone="amber"
        />

        <StatCard
          label="Active Relief Centres"
          value={activeCentres.length}
          detail={`${formatNumber(totalOccupied)} /
            ${formatNumber(totalCapacity)} occupied`}
          icon={Building2}
          tone="sky"
        />

        <StatCard
          label="Open Road Corridors"
          value={`${openRoads} / ${roads.length}`}
          detail={`${blockedRoads} recorded blocked corridors`}
          icon={Route}
          tone="navy"
        />

      </div>


      {/* Live Disaster and Village Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <div className={panelClass}>
          <h2 className="font-semibold text-[#0B1F3A]">
            Disaster Monitoring Summary
          </h2>

          <p className="text-xs text-[#5B7290] mt-1">
            Current disaster records from the live database.
          </p>

          <div className="grid grid-cols-2 gap-3 mt-4">
            {[
              {
                label: 'Total Disasters',
                value: disasters.length,
                color: 'text-[#0B1F3A]',
              },
              {
                label: 'Active',
                value: activeDisasters.length,
                color: 'text-emerald-700',
              },
              {
                label: 'Other Statuses',
                value: disasters.filter(d =>
                  Boolean(d.status) &&
                  d.status?.toLowerCase() !== 'active'
                ).length,
                color: 'text-blue-700',
              },
              {
                label: 'Status Unavailable',
                value: disasters.filter(d => !d.status).length,
                color: 'text-slate-600',
              },
            ].map(item => (
              <div key={item.label}
                className="rounded-lg bg-[#F4F8FC] p-4">
                <p className="text-xs text-[#5B7290]">
                  {item.label}
                </p>
                <p className={`mt-1 text-2xl font-bold ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className={panelClass}>
          <h2 className="font-semibold text-[#0B1F3A]">
            Village Severity Summary
          </h2>

          <p className="text-xs text-[#5B7290] mt-1">
            Recorded severity of villages linked to active disasters.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            {[
              { label: 'Critical', color: 'text-red-700' },
              { label: 'High', color: 'text-orange-700' },
              { label: 'Moderate', color: 'text-amber-700' },
              { label: 'Low', color: 'text-emerald-700' },
            ].map(item => (
              <div key={item.label}
                className="rounded-lg bg-[#F4F8FC] p-3">
                <p className="text-xs text-[#5B7290]">
                  {item.label}
                </p>
                <p className={`mt-1 text-2xl font-bold ${item.color}`}>
                  {activeVillages.filter(v =>
                    v.severity === item.label
                  ).length}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-[#5B7290]">
            Unassessed or unavailable: {
              activeVillages.filter(v =>
                !['Critical', 'High', 'Moderate', 'Low']
                  .includes(v.severity ?? '')
              ).length
            }
          </p>
        </div>

      </div>

      {/* Machine Learning Research Summary */}

      <MLModelSummary
        key={user.id}
        ownerId={user.id}
        onOpenAnalysis={() => setActivePage('disasters')}
      />

      {/* Disaster Events */}
      <div className={panelClass}>
        <h2 className="font-semibold text-[#0B1F3A]">
          Disaster Events
        </h2>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FBFF] text-[#5B7290]">
              <tr>
                <th className="p-3">Disaster</th>
                <th className="p-3">Type</th>
                <th className="p-3">Location</th>
                <th className="p-3">Severity</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E6EEF8]">
              {disasters.map(disaster => (
                <tr key={disaster.id}>
                  <td className="p-3 font-medium">
                    {disaster.title}
                  </td>
                  <td className="p-3">{disaster.type}</td>
                  <td className="p-3">{disaster.location}</td>
                  <td className="p-3">
                    {disaster.severity ?? 'Unavailable'}
                  </td>
                  <td className="p-3 capitalize">
                    {disaster.status ?? 'Unavailable'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {disasters.length === 0 && (
            <p className="p-4 text-sm text-[#5B7290]">
              No disaster records available.
            </p>
          )}
        </div>
      </div>

      {/* Live Leaflet GIS */}
      <div className={panelClass}>
        <LiveTacticalMap />
      </div>

      {/* Resources and Relief Centres */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <div className={panelClass}>
          <h2 className="font-semibold text-[#0B1F3A]">
            Available Resource Inventory
          </h2>

          <p className="text-xs text-[#5B7290] mt-1">
            Recorded stock across all inventory records.
            Allocation and dispatch quantities are not shown.
          </p>

          <div className="mt-4 space-y-3">
            {resourceTotals.map(resource => (
              <div
                key={JSON.stringify([
                  resource.name,
                  resource.unit,
                ])}
                className="flex items-center justify-between
                gap-3 p-4 rounded-lg bg-[#F4F8FC]"
              >
                <div className="flex items-center gap-3">
                  <PackageCheck className="w-5 h-5
                    text-[#1D4ED8]" />

                  <span className="text-sm font-medium">
                    {resource.name}
                  </span>
                </div>

                <span className="text-sm font-bold
                  text-[#0B1F3A]">
                  {formatNumber(resource.quantity)}
                  {' '}{resource.unit}
                </span>
              </div>
            ))}

            {resourceTotals.length === 0 && (
              <p className="text-sm text-[#5B7290]">
                No inventory records available.
              </p>
            )}
          </div>
        </div>

        <div className={panelClass}>
          <h2 className="font-semibold text-[#0B1F3A]">
            Relief Centre Capacity
          </h2>

          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FBFF] text-[#5B7290]">
                <tr>
                  <th className="p-3">Centre</th>
                  <th className="p-3">Occupancy</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6EEF8]">
                {reliefCentres.map(centre => (
                  <tr key={centre.id}>
                    <td className="p-3">
                      <div className="font-medium">
                        {centre.name}
                      </div>

                      <div className="text-[#5B7290]">
                        {centre.location}
                      </div>
                    </td>

                    <td className="p-3">
                      {formatNumber(centre.occupied)}
                      {' / '}
                      {formatNumber(centre.capacity)}
                    </td>

                    <td className="p-3 capitalize">
                      {centre.status ?? 'Unavailable'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {reliefCentres.length === 0 && (
              <p className="p-4 text-sm text-[#5B7290]">
                No relief centre records available.
              </p>
            )}
          </div>
        </div>

      </div>

      {/* Affected Villages */}
      <div className={panelClass}>
        <h2 className="font-semibold text-[#0B1F3A]">
          Priority Affected Villages
        </h2>

        <p className="text-xs text-[#5B7290] mt-1">
          Ordered by recorded severity for active disasters.
        </p>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FBFF] text-[#5B7290]">
              <tr>
                <th className="p-3">Village</th>
                <th className="p-3">Severity</th>
                <th className="p-3">Affected</th>
                <th className="p-3">Injured</th>
                <th className="p-3">Ground Report</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E6EEF8]">
              {priorityVillages.map(village => (
                <tr key={village.id}>
                  <td className="p-3">
                    <div className="font-medium">
                      {village.name}
                    </div>

                    <div className="text-[#5B7290]">
                      {village.district ?? 'Unavailable'}
                    </div>
                  </td>

                  <td className={`p-3 font-semibold ${
                    village.severity === 'Critical'
                      ? 'text-red-700'
                      : village.severity === 'High'
                        ? 'text-orange-700'
                        : 'text-[#0B1F3A]'
                  }`}>
                    {village.severity ?? 'Not assessed'}
                  </td>

                  <td className="p-3">
                    {formatNumber(village.affectedCount)}
                  </td>

                  <td className="p-3">
                    {formatNumber(village.injuredPeople)}
                  </td>

                  <td className="p-3">
                    {village.hasApprovedReportReference
                      ? 'Approved report linked'
                      : 'No approved report linked'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {priorityVillages.length === 0 && (
            <p className="p-4 text-sm text-[#5B7290]">
              No village records linked to active disasters.
            </p>
          )}
        </div>
      </div>

      {/* Field Coordination */}
      <div className={panelClass}>
        <h2 className="font-semibold text-[#0B1F3A]">
          Field Coordination Summary
        </h2>

        <div className="mt-4 divide-y divide-[#E6EEF8]">
          {[
            ['Deployed Volunteers', 'Pending integration'],
            ['NGO Contributions', 'Pending integration'],
            ['Citizen Reports', 'Pending integration'],
            ['Blocked Road Corridors', String(blockedRoads)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-3 py-3 text-sm"
            >
              <span>{label}</span>

              <span className="font-medium text-[#5B7290]">
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};