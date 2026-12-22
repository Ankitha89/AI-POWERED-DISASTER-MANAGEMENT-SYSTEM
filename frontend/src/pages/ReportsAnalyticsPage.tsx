import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { GroupedBarChart, TrendLineChart } from '../components/common/SimpleCharts';
import { StatCard } from '../components/common/StatCard';
import { useApp } from '../context/AppContext';

export const ReportsAnalyticsPage: React.FC = () => {
  const { disasters, villages, reliefCentres, resources, ngos, donations } = useApp();
  const [districtFilter, setDistrictFilter] = useState('All');

  const districts = useMemo(() => {
    const set = new Set(villages.map((v) => v.district));
    return ['All', ...Array.from(set)];
  }, [villages]);

  const filteredVillages = useMemo(() => {
    return villages.filter((v) =>
      districtFilter === 'All' ? true : v.district === districtFilter
    );
  }, [villages, districtFilter]);

  const totalAffected = filteredVillages.reduce((a, v) => a + v.affectedCount, 0);
  const totalShelterOccupied = reliefCentres.reduce((a, c) => a + c.occupied, 0);
  const totalAidUsd =
    ngos.reduce((a, n) => a + n.deliveredValueUsd, 0) +
    donations.reduce((a, d) => a + d.amountUsd, 0);

  const villageChartData = filteredVillages.map((v) => ({
    label: v.name,
    primary: v.affectedCount,
    secondary: Math.round((v.affectedCount * v.evacuationProgress) / 100),
  }));

  const handleExportCsv = () => {
    const headers = [
      'Village',
      'District',
      'Population',
      'Affected',
      'Severity',
      'DamageScore',
      'AccessStatus',
      'EvacuationPercent',
    ];
    const rows = filteredVillages.map((v) => [
      `"${v.name}"`,
      `"${v.district}"`,
      v.population,
      v.affectedCount,
      v.severity,
      v.damageScore,
      v.accessStatus,
      v.evacuationProgress,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `disaster-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
            Reports &amp; Operational Analytics
          </h1>
          <p className="mt-1 text-sm text-[#4A6282]">
            Cross-sector situational metrics, evacuation effectiveness, and exportable audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <select
            aria-label="Filter analytics by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#DCE6F2] rounded-lg text-[#0B1F3A]"
          >
            {districts.map((d) => (
              <option key={d} value={d}>
                {d === 'All' ? 'All Districts' : d}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors"
          >
            <Printer className="w-3.5 h-3.5" /> Print Briefing
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Active Incidents Monitored"
          value={disasters.length}
          detail="Across coastal & highland zones"
          tone="navy"
        />
        <StatCard
          label="Residents Impacted (Filtered)"
          value={totalAffected.toLocaleString()}
          detail={`${filteredVillages.length} villages in scope`}
          tone="amber"
        />
        <StatCard
          label="Sheltered Evacuees"
          value={totalShelterOccupied.toLocaleString()}
          detail={`Across ${reliefCentres.length} relief centres`}
          tone="sky"
        />
        <StatCard
          label="Verified Aid Mobilized"
          value={`$${totalAidUsd.toLocaleString()}`}
          detail="Combined NGO deliveries & donations"
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl p-5">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
            7-Day Evacuation &amp; Resource Dispatch Trend
          </h2>
          <p className="text-xs text-[#5B7290] mb-4">
            Daily cumulative evacuees sheltered vs. supply kits delivered
          </p>
          <TrendLineChart
            labels={['Nov 21', 'Nov 22', 'Nov 23', 'Nov 24', 'Nov 25', 'Nov 26', 'Nov 27']}
            seriesA={{
              name: 'Sheltered Evacuees',
              values: [1450, 2120, 2980, 3640, 4410, 5190, totalShelterOccupied],
            }}
            seriesB={{
              name: 'Supply Units Dispatched',
              values: [2200, 3900, 6100, 8800, 11400, 14200, 16600],
            }}
          />
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl p-5">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
            Affected Residents vs. Evacuated by Village
          </h2>
          <p className="text-xs text-[#5B7290] mb-4">
            Comparison of impact scale and evacuation completion
          </p>
          <GroupedBarChart
            data={villageChartData}
            primaryName="Affected Residents"
            secondaryName="Evacuated Residents"
            unit="people"
          />
        </div>
      </div>

      {/* Resource Valuation Summary */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6EEF8]">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
            Inventory Valuation &amp; Procurement Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-3 px-4">Supply Item</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Available Qty</th>
                <th className="py-3 px-3 text-right">Allocated Qty</th>
                <th className="py-3 px-4 text-right">Allocated Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {resources.map((r) => (
                <tr key={r.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3 px-4 font-medium text-[#0B1F3A]">{r.name}</td>
                  <td className="py-3 px-3 text-[#4A6282]">{r.category}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                    {r.availableQty.toLocaleString()} {r.unit}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#334E68]">
                    {r.allocatedQty.toLocaleString()} {r.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    ${(r.allocatedQty * r.unitCostUsd).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
