
import React from 'react';
import { LiveGovernmentDashboard } from './LiveGovernmentDashboard';
import {
  Activity,
  ArrowRight,
  Building2,
  Coins,
  MapPin,
  PackageCheck,
  QrCode,
  Route,
  Users,
} from 'lucide-react';
import { GroupedBarChart } from '../components/common/SimpleCharts';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { TacticalMap } from '../components/common/TacticalMap';
import { getEffectiveAllowedPages, ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';

export const DashboardPage: React.FC = () => {
  const {
    user,
    disasters,
    villages,
    reliefCentres,
    roads,
    resources,
    ngos,
    volunteers,
    donations,
    citizenReports,
    setActivePage,
    toggleVolunteerMode,
  } = useApp();

  if (!user) return null;

  if (user.role === 'government') {
    return <LiveGovernmentDashboard />;
  }


  const roleCfg = ROLE_CONFIGS[user.role];
  const allowedPages = getEffectiveAllowedPages(user);
  const isVolunteerMode =
    user.role === 'citizen' && Boolean(user.volunteerActive);

  const totalAffectedPop = disasters.reduce(
    (acc, d) => acc + d.affectedPopulation,
    0
  );

  const criticalVillages = villages.filter(
    (v) => v.severity === 'Critical' || v.severity === 'High'
  );

  // Display villages according to severity priority
  const severityRank: Record<string, number> = {
    Critical: 1,
    High: 2,
    Medium: 3,
    Low: 4,
  };

  const priorityVillages = [...villages].sort(
    (a, b) =>
      (severityRank[a.severity] ?? 5) -
      (severityRank[b.severity] ?? 5)
  );

  const totalCapacity = reliefCentres.reduce(
    (acc, c) => acc + c.capacity,
    0
  );

  const totalOccupied = reliefCentres.reduce(
    (acc, c) => acc + c.occupied,
    0
  );

  const openRoads = roads.filter((r) => r.status === 'Open').length;

  const totalDonationsUsd = donations.reduce(
    (acc, d) => acc + d.amountUsd,
    0
  );

  const totalNgoDeliveredUsd = ngos.reduce(
    (acc, n) => acc + n.deliveredValueUsd,
    0
  );

  const resourceChartData = resources.slice(0, 5).map((r) => ({
    label: r.name.length > 28 ? `${r.name.slice(0, 28)}...` : r.name,
    primary: r.availableQty,
    secondary: r.allocatedQty,
  }));

  return (
    <div className="space-y-6">

      {/* Role-Specific Command Header */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8]">
            {isVolunteerMode
              ? 'Citizens & Volunteers · Volunteer Field Mode'
              : roleCfg.label} · {user.organization}
          </p>

          <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#0B1F3A] font-display">
            {isVolunteerMode
              ? 'Field Volunteer Assignment Hub'
              : roleCfg.dashboardHeadline}
          </h1>

          <p className="mt-1 text-sm text-[#4A6282] max-w-3xl">
            {isVolunteerMode
              ? 'Active deployment schedule, shelter check-in queues, village damage status, and safe corridor updates.'
              : roleCfg.dashboardSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user.role === 'citizen' ? (
            <>
              <button
                type="button"
                onClick={() => toggleVolunteerMode()}
                className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  isVolunteerMode
                    ? 'bg-[#EBF3FB] border-[#2563EB] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                    : 'bg-[#F4F8FC] border-[#DCE6F2] text-[#0B1F3A] hover:bg-[#EBF3FB]'
                }`}
              >
                {isVolunteerMode
                  ? 'Return to Citizen View'
                  : 'Activate Volunteer Mode'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setActivePage(
                    isVolunteerMode ? 'families' : 'citizen-portal'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap"
              >
                {isVolunteerMode ? (
                  <>
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Verify Family QR Pass</span>
                  </>
                ) : (
                  <>
                    <span>Report Incident or Donate</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </>
          ) : user.role === 'funding' ? (
            <button
              type="button"
              onClick={() => setActivePage('reports')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Export Financial Audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActivePage('resources')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Allocate Relief Resources</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      {user.role === 'funding' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Public & Institutional Funds"
            value={`$${totalDonationsUsd.toLocaleString()}`}
            detail={`${donations.length} verified fund contributions`}
            icon={Coins}
            tone="navy"
            onClick={() => setActivePage('citizen-portal')}
          />

          <StatCard
            label="NGO Aid Delivered"
            value={`$${totalNgoDeliveredUsd.toLocaleString()}`}
            detail={`${ngos.length} partner organizations active`}
            icon={PackageCheck}
            tone="emerald"
            onClick={() => setActivePage('ngos')}
          />

          <StatCard
            label="Active Disaster Events"
            value={disasters.length}
            detail={`${totalAffectedPop.toLocaleString()} residents impacted`}
            icon={Activity}
            tone="crimson"
            onClick={() => setActivePage('disasters')}
          />

          <StatCard
            label="High-Priority Villages"
            value={criticalVillages.length}
            detail={`Out of ${villages.length} assessed sectors`}
            icon={MapPin}
            tone="amber"
            onClick={() => setActivePage('villages')}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Active Disasters"
            value={disasters.length}
            detail={`${totalAffectedPop.toLocaleString()} affected residents`}
            icon={Activity}
            tone="crimson"
            onClick={() => setActivePage('disasters')}
          />

          <StatCard
            label="Affected Villages"
            value={villages.length}
            detail={`${criticalVillages.length} high or critical severity`}
            icon={MapPin}
            tone="amber"
            onClick={() => setActivePage('villages')}
          />

          <StatCard
            label="Active Relief Centres"
            value={reliefCentres.length}
            detail={`${totalOccupied.toLocaleString()} / ${totalCapacity.toLocaleString()} beds occupied`}
            icon={Building2}
            tone="sky"
            onClick={() => setActivePage('relief-centres')}
          />

          <StatCard
            label="Passable Road Corridors"
            value={`${openRoads} / ${roads.length}`}
            detail={`${roads.filter((r) => r.status === 'Blocked').length} corridors currently blocked`}
            icon={Route}
            tone="navy"
            onClick={() => setActivePage('roads')}
          />
        </div>
      )}

      {/* Tactical Map */}
      <TacticalMap
        disasters={disasters}
        villages={villages}
        reliefCentres={reliefCentres}
        roads={roads}
      />

      {/* Charts and Relief Centre Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Resource Chart */}
        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
                Resource Availability vs. Allocated
              </h2>
              <p className="text-xs text-[#5B7290]">
                Live depot balances across priority supply categories
              </p>
            </div>

            {allowedPages.includes('resources') && (
              <button
                type="button"
                onClick={() => setActivePage('resources')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Manage Stock
              </button>
            )}
          </div>

          <GroupedBarChart
            data={resourceChartData}
            primaryName="Available Stock"
            secondaryName="Allocated"
            unit="units"
          />
        </div>

        {/* Relief Centre Table */}
        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-[#E6EEF8]">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
                Active Relief Centres Capacity
              </h2>
              <p className="text-xs text-[#5B7290]">
                Permanent shelters &amp; temporary emergency camps
              </p>
            </div>

            {allowedPages.includes('relief-centres') && (
              <button
                type="button"
                onClick={() => setActivePage('relief-centres')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                View All Centres
              </button>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                  <th className="py-2.5 px-4">Centre</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 text-right">Occupancy</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6EEF8] text-xs">
                {reliefCentres.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-sm text-[#5B7290]"
                    >
                      No relief centres available.
                    </td>
                  </tr>
                ) : (
                  reliefCentres.slice(0, 5).map((rc) => {
                    const pct =
                      rc.capacity > 0
                        ? Math.round(
                            (rc.occupied / rc.capacity) * 100
                          )
                        : 0;

                    return (
                      <tr key={rc.id} className="hover:bg-[#F8FBFF]">
                        <td className="py-3 px-4 font-medium text-[#0B1F3A]">
                          <div>{rc.name}</div>
                          <div className="text-[11px] text-[#5B7290]">
                            {rc.district}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-[#4A6282]">
                          {rc.category}
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                          {rc.occupied.toLocaleString()} /{' '}
                          {rc.capacity.toLocaleString()} ({pct}%)
                        </td>

                        <td className="py-3 px-4 text-right">
                          <StatusText status={rc.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Affected Villages and Field Coordination */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Affected Villages Table */}
        <div className="lg:col-span-8 bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-[#E6EEF8]">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
                Priority Affected Villages
              </h2>
              <p className="text-xs text-[#5B7290]">
                Ranked by field damage index and road access constraints
              </p>
            </div>

            {allowedPages.includes('villages') && (
              <button
                type="button"
                onClick={() => setActivePage('villages')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Full Assessment Matrix
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                  <th className="py-2.5 px-4">Village</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Road Access</th>
                  <th className="py-2.5 px-3 text-right">Affected</th>
                  <th className="py-2.5 px-4 text-right">Evacuation</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E6EEF8] text-xs">
                {priorityVillages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-sm text-[#5B7290]"
                    >
                      No affected villages reported.
                    </td>
                  </tr>
                ) : (
                  priorityVillages.slice(0, 5).map((v) => (
                    <tr key={v.id} className="hover:bg-[#F8FBFF]">
                      <td className="py-3 px-4 font-medium text-[#0B1F3A]">
                        {v.name}
                        <span className="block text-[11px] font-normal text-[#5B7290]">
                          {v.district} · Needs:{' '}
                          {v.priorityNeeds.slice(0, 2).join(', ')}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <StatusText status={v.severity} />
                      </td>

                      <td className="py-3 px-3">
                        <StatusText status={v.accessStatus} />
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                        {v.affectedCount.toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0B1F3A]">
                        {v.evacuationProgress}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Field Coordination Summary */}
        <div className="lg:col-span-4 bg-white border border-[#DCE6F2] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
              Field Coordination Pulse
            </h2>

            <p className="mt-1 text-xs text-[#5B7290]">
              Live summary tailored to {roleCfg.label}
            </p>

            <div className="mt-4 divide-y divide-[#E6EEF8] text-xs">
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#4A6282] inline-flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Deployed Volunteers
                </span>

                <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                  {volunteers.filter((v) => v.status === 'Deployed').length} /{' '}
                  {volunteers.length}
                </span>
              </div>

              <div className="py-3 flex items-center justify-between">
                <span className="text-[#4A6282]">
                  Accredited NGOs Active
                </span>

                <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                  {ngos.filter(
                    (n) => n.verificationStatus === 'Accredited'
                  ).length}
                </span>
              </div>

              <div className="py-3 flex items-center justify-between">
                <span className="text-[#4A6282]">
                  Citizen Distress Reports
                </span>

                <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                  {citizenReports.length} logged
                </span>
              </div>

              <div className="py-3 flex items-center justify-between">
                <span className="text-[#4A6282]">
                  Blocked Road Corridors
                </span>

                <span className="font-mono font-semibold text-[#B91C1C] tabular-nums">
                  {roads.filter((r) => r.status === 'Blocked').length}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setActivePage(
                allowedPages.includes('reports') ? 'reports' : 'disasters'
              )
            }
            className="mt-4 w-full py-2.5 px-4 text-xs font-semibold text-[#0B1F3A] bg-[#EBF3FB] hover:bg-[#DBEAFE] rounded-lg transition-colors"
          >
            {allowedPages.includes('reports')
              ? 'Open Analytics & Export'
              : 'Inspect Active Disasters'}
          </button>
        </div>
      </div>
    </div>
  );
};
