
import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  TrendingUp,
} from 'lucide-react';
import { GroupedBarChart } from './SimpleCharts';
import { useApp } from '../../context/AppContext';
import { ResourceCategory, SeverityLevel } from '../../types/disaster';

const severityRank: Record<SeverityLevel, number> = {
  Critical: 1,
  High: 2,
  Moderate: 3,
  Low: 4,
};

// Planning estimates only, not verified field demand.
const demandFactor: Record<ResourceCategory, number> = {
  Food: 0.8,
  Water: 0.25,
  Medical: 0.04,
  Shelter: 0.15,
  Rescue: 0.002,
};

const needMatches: Record<ResourceCategory, string[]> = {
  Food: ['food', 'ration', 'dry ration'],
  Water: ['water', 'purifier', 'chlorine'],
  Medical: ['medical', 'trauma', 'first aid'],
  Shelter: ['tarpaulin', 'blanket', 'shelter', 'generator'],
  Rescue: ['rescue boat', 'earthmover', 'rescue'],
};

export const ResourceOptimization: React.FC = () => {
  const { villages, resources, allocateResource, user } = useApp();

  const recommendations = useMemo(() => {
    const stockRemaining = resources.map((item) => ({
      ...item,
      remaining: item.availableQty,
    }));

    const sortedVillages = [...villages].sort(
      (a, b) =>
        severityRank[a.severity] - severityRank[b.severity] ||
        b.affectedCount - a.affectedCount
    );

    const results: {
      villageId: string;
      villageName: string;
      severity: SeverityLevel;
      resourceId: string;
      resourceName: string;
      quantity: number;
      unit: string;
      availableBefore: number;
    }[] = [];

    sortedVillages.forEach((village) => {
      const villageNeeds = village.priorityNeeds.map((need) =>
        need.toLowerCase()
      );

      resources.forEach((resource) => {
        const matchingNeed = villageNeeds.some((need) =>
          needMatches[resource.category].some((keyword) =>
            need.includes(keyword)
          )
        );

        if (!matchingNeed) return;

        const estimate = Math.ceil(
          village.affectedCount * demandFactor[resource.category]
        );

        const stock = stockRemaining.find(
          (item) => item.id === resource.id
        );

        if (!stock || stock.remaining <= 0) return;

        const quantity = Math.min(estimate, stock.remaining);

        if (quantity <= 0) return;

        results.push({
          villageId: village.id,
          villageName: village.name,
          severity: village.severity,
          resourceId: resource.id,
          resourceName: resource.name,
          quantity,
          unit: resource.unit,
          availableBefore: stock.remaining,
        });

        stock.remaining -= quantity;
      });
    });

    return results;
  }, [villages, resources]);

  const totalRecommended = recommendations.reduce(
  (sum, item) => sum + item.quantity,
  0
);

const estimatedDemand = recommendations.reduce(
  (sum, item) => sum + Math.ceil(
    villages.find((v) => v.id === item.villageId)?.affectedCount ?? 0
  ),
  0
);

const fulfillmentPercentage =
  estimatedDemand > 0
    ? Math.min(100, Math.round((totalRecommended / estimatedDemand) * 100))
    : 0;

const shortageQuantity = Math.max(
  0,
  estimatedDemand - totalRecommended
);

  const criticalCount = recommendations.filter(
    (item) => item.severity === 'Critical'
  ).length;

  const shortageItems = resources.filter(
    (item) => item.availableQty <= item.reorderThreshold
  );

  const chartData = resources.map((item) => ({
    label: item.name,
    primary: item.availableQty,
    secondary: item.allocatedQty,
  }));

  const canAllocate = user?.role === 'government' ||
    user?.role === 'ngo';

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1F3A] font-display">
            Optimized Resource Allocation
          </h2>
          <p className="text-xs text-[#5B7290] mt-1">
            Severity-based village prioritization and stock recommendations.
          </p>
        </div>

        <span className="text-xs font-semibold px-3 py-2 rounded-lg bg-blue-50 text-blue-700 self-start">
          Planning Preview
        </span>
      </div>

      {/* KPI cards */}
     
{/* KPI Dashboard */}
<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

  {/* Recommended Units */}
  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className="p-3 bg-blue-50 rounded-xl">
        <Package className="w-6 h-6 text-blue-600" />
      </div>
      <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
        Inventory
      </span>
    </div>
    <p className="text-sm text-slate-500 mt-4">
      Recommended Units
    </p>
    <h3 className="text-3xl font-bold text-slate-900 mt-1">
      {totalRecommended.toLocaleString()}
    </h3>
    <p className="text-xs text-slate-400 mt-2">
      Based on recorded village needs
    </p>
  </div>

  {/* Critical Recommendations */}
  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className="p-3 bg-red-50 rounded-xl">
        <AlertTriangle className="w-6 h-6 text-red-600" />
      </div>
      <span className="text-xs font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-full">
        Urgent
      </span>
    </div>
    <p className="text-sm text-slate-500 mt-4">
      Critical Recommendations
    </p>
    <h3 className="text-3xl font-bold text-slate-900 mt-1">
      {criticalCount}
    </h3>
    <p className="text-xs text-slate-400 mt-2">
      Require priority review
    </p>
  </div>

  {/* Stock Alerts */}
  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className="p-3 bg-amber-50 rounded-xl">
        <TrendingUp className="w-6 h-6 text-amber-600" />
      </div>
      <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
        Monitoring
      </span>
    </div>
    <p className="text-sm text-slate-500 mt-4">
      Replenishment Alerts
    </p>
    <h3 className="text-3xl font-bold text-slate-900 mt-1">
      {shortageItems.length}
    </h3>
    <p className="text-xs text-slate-400 mt-2">
      Items near reorder threshold
    </p>
  </div>

  {/* Fulfillment */}
  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className="p-3 bg-emerald-50 rounded-xl">
        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
      </div>
      <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
        Planning
      </span>
    </div>
    <p className="text-sm text-slate-500 mt-4">
      Estimated Fulfillment
    </p>
    <h3 className="text-3xl font-bold text-slate-900 mt-1">
      {fulfillmentPercentage}%
    </h3>
    <p className="text-xs text-slate-400 mt-2">
      Estimated unmet quantity: {shortageQuantity.toLocaleString()}
    </p>
  </div>

</div>


      {/* Demand estimation notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <div className="flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Estimated planning demand
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Quantities are calculated using illustrative planning factors
              and affected population. They are not verified field requests.
              Validate actual requirements before dispatch.
            </p>
          </div>
        </div>
      </div>

      {/* Stock comparison */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
       <h3 className="text-base font-semibold text-[#0B1F3A]">
  Available vs Allocated Resources
</h3>
        <p className="text-xs text-[#5B7290] mt-1 mb-4">
          Current warehouse inventory comparison
        </p>

        <GroupedBarChart
          data={chartData}
          primaryName="Available"
          secondaryName="Allocated"
          unit="units"
        />
      </div>

      {/* Recommendations table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-[#E6EEF8]">
          <h3 className="text-base font-semibold text-[#0B1F3A]">
            Village-wise Allocation Recommendations
          </h3>
         Available vs Allocated Resources <p className="text-xs text-[#5B7290] mt-1">
            Higher severity villages are considered first.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3">Village</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Resource</th>
                <th className="p-3 text-right">Suggested Quantity</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {recommendations.map((item, index) => (
                <tr key={`${item.villageId}-${item.resourceId}-${index}`}>
                  <td className="p-3 font-semibold text-[#0B1F3A]">
                    {item.villageName}
                  </td>

                  <td className="p-3">
                    <span className={
                      item.severity === 'Critical'
                        ? 'text-red-700 font-bold'
                        : item.severity === 'High'
                        ? 'text-orange-700 font-semibold'
                        : 'text-slate-600'
                    }>
                      {item.severity}
                    </span>
                  </td>

                  <td className="p-3 text-[#334E68]">
                    {item.resourceName}
                  </td>

                  <td className="p-3 text-right font-mono font-semibold">
                    {item.quantity.toLocaleString()} {item.unit}
                  </td>

                  <td className="p-3 text-right">
                    {canAllocate ? (
                      <button
                        type="button"
                        onClick={() => {
                          const confirmed = window.confirm(
                            `Dispatch ${item.quantity} ${item.unit} of ${item.resourceName} to ${item.villageName}?`
                          );

                          if (!confirmed) return;

                          allocateResource({
                            resourceId: item.resourceId,
                            quantity: item.quantity,
                            destinationType: 'Village',
                            destinationName: item.villageName,
                            priority: item.severity,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Approve <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="text-slate-400">View only</span>
                    )}
                  </td>
                </tr>
              ))}

              {recommendations.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No matching inventory items found for the recorded
                    village needs.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shortage alerts */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
        <h3 className="font-semibold text-[#0B1F3A]">
          Replenishment Monitoring
        </h3>

        <div className="mt-3 space-y-3">
          {resources
            .filter((item) => item.availableQty <= item.reorderThreshold)
            .map((item) => (
              <div
                key={item.id}
                className="flex justify-between items-center gap-3 p-3 bg-amber-50 rounded-lg"
              >
                <div>
                  <p className="text-xs font-semibold text-[#0B1F3A]">
                    {item.name}
                  </p>
                  <p className="text-xs text-amber-800 mt-1">
                    Available: {item.availableQty.toLocaleString()} {item.unit}
                    {' · '}
                    Reorder level: {item.reorderThreshold.toLocaleString()}
                  </p>
                </div>
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              </div>
            ))}

          {shortageItems.length === 0 && (
            <p className="text-sm text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              No items are below their reorder thresholds.
            </p>
          )}
        </div>
      </div>

    </div>
  );
};
