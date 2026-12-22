import { ResourceOptimization } from
  '../components/common/ResourceOptimization';
import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Package, Truck } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';
import { ResourceCategory, SeverityLevel } from '../types/disaster';

export const ResourceInventoryPage: React.FC = () => {
  const { user, resources, allocations, allocateResource, reliefCentres, villages } = useApp();
  const [catFilter, setCatFilter] = useState<'All' | ResourceCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [selectedResourceId, setSelectedResourceId] = useState(resources[0]?.id || '');
  const [destType, setDestType] = useState<'Relief Centre' | 'Village'>('Relief Centre');
  const [destName, setDestName] = useState(reliefCentres[0]?.name || '');
  const [quantity, setQuantity] = useState('250');
  const [priority, setPriority] = useState<SeverityLevel>('High');

  const canAllocate = user ? ROLE_CONFIGS[user.role].canAllocateResources : false;

  const filtered = useMemo(() => {
    return resources.filter((r) => (catFilter === 'All' ? true : r.category === catFilter));
  }, [resources, catFilter]);

  const lowStockCount = resources.filter((r) => r.availableQty <= r.reorderThreshold).length;
  const totalAvailableUnits = resources.reduce((a, r) => a + r.availableQty, 0);
  const totalAllocatedUnits = resources.reduce((a, r) => a + r.allocatedQty, 0);

 
const handleDispatch = (e: React.FormEvent) => {
  e.preventDefault();

  if (!selectedResourceId || !destName) return;

  const selectedResource = resources.find(
    (r) => r.id === selectedResourceId
  );

  const requestedQty = Number(quantity);

  if (!selectedResource) {
    alert('Please select a valid resource.');
    return;
  }

  if (!Number.isFinite(requestedQty) || requestedQty <= 0) {
    alert('Enter a valid quantity greater than zero.');
    return;
  }

  if (requestedQty > selectedResource.availableQty) {
    alert(
      `Insufficient stock. Available quantity: ${selectedResource.availableQty}`
    );
    return;
  }

  allocateResource({
    resourceId: selectedResourceId,
    quantity: requestedQty,
    destinationType: destType,
    destinationName: destName,
    priority,
  });

  setModalOpen(false);
};

  return (
    <div className="space-y-6">
      <ResourceOptimization />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
            Resource Inventory &amp; Dynamic Allocation
          </h1>
          <p className="mt-1 text-sm text-[#4A6282]">
            Manage central warehouse stock and dispatch allocations to relief centres and high-severity villages.
          </p>
        </div>

        {canAllocate && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap self-start"
          >
            <Truck className="w-4 h-4" /> Dispatch Resource Allocation
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Stock Available"
          value={totalAvailableUnits.toLocaleString()}
          detail="Across 3 regional logistics depots"
          icon={Package}
          tone="navy"
        />
        <StatCard
          label="Units Dispatched / Allocated"
          value={totalAllocatedUnits.toLocaleString()}
          detail={`${allocations.length} tracked allocation orders`}
          icon={Truck}
          tone="sky"
        />
        <StatCard
          label="Near Reorder Threshold"
          value={lowStockCount}
          detail="Items requiring replenishment order"
          tone={lowStockCount > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Category Filter */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg overflow-x-auto">
          {(['All', 'Food', 'Water', 'Medical', 'Shelter', 'Rescue'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                catFilter === cat
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-[#4A6282] hover:text-[#0B1F3A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#5B7290]">
          Allocation engine contract: <span className="font-mono">/api/v1/allocations/optimize</span> (PuLP integration ready)
        </p>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-3 px-4">SKU &amp; Supply Item</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Warehouse</th>
                <th className="py-3 px-3 text-right">Available</th>
                <th className="py-3 px-3 text-right">Allocated</th>
                <th className="py-3 px-3 text-right">Unit Cost</th>
                {canAllocate && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {filtered.map((item) => {
                const isLow = item.availableQty <= item.reorderThreshold;
                return (
                  <tr key={item.id} className="hover:bg-[#F8FBFF]">
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[11px] text-[#5B7290]">{item.sku}</span>
                      <div className="font-semibold text-[#0B1F3A]">{item.name}</div>
                    </td>
                    <td className="py-3.5 px-3 text-[#334E68]">{item.category}</td>
                    <td className="py-3.5 px-3 text-[#4A6282]">{item.warehouse}</td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono tabular-nums font-semibold ${
                        isLow ? 'text-[#B45309]' : 'text-[#0B1F3A]'
                      }`}
                    >
                      {item.availableQty.toLocaleString()} {item.unit}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#334E68]">
                      {item.allocatedQty.toLocaleString()} {item.unit}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#4A6282]">
                      ${item.unitCostUsd}
                    </td>
                    {canAllocate && (
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedResourceId(item.id);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EBF3FB] hover:bg-[#DBEAFE] rounded-md transition-colors"
                        >
                          Allocate <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Allocation Orders */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6EEF8]">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
            Recent Resource Dispatch Orders
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-2.5 px-4">Resource</th>
                <th className="py-2.5 px-3">Destination</th>
                <th className="py-2.5 px-3 text-right">Quantity</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Requested By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {allocations.map((order) => (
                <tr key={order.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3 px-4 font-medium text-[#0B1F3A]">{order.resourceName}</td>
                  <td className="py-3 px-3 text-[#334E68]">
                    {order.destinationName}
                    <span className="block text-[11px] text-[#5B7290]">{order.destinationType}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    {order.quantity.toLocaleString()} {order.unit}
                  </td>
                  <td className="py-3 px-3">
                    <StatusText status={order.priority} />
                  </td>
                  <td className="py-3 px-3">
                    <StatusText status={order.status} />
                  </td>
                  <td className="py-3 px-4 text-right text-[#4A6282]">
                    {order.requestedBy}
                    <span className="block font-mono text-[10px] text-[#5B7290]">{order.createdAt}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Dispatch Resource Allocation"
        subtitle="Deduct stock from regional warehouse and assign to destination."
      >
        <form onSubmit={handleDispatch} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#334E68] mb-1">Supply Item</label>
            <select
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
            >
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.availableQty.toLocaleString()} {r.unit} available)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Destination Type</label>
              <select
                value={destType}
                onChange={(e) => {
                  const t = e.target.value as 'Relief Centre' | 'Village';
                  setDestType(t);
                  setDestName(
                    t === 'Relief Centre'
                      ? reliefCentres[0]?.name || ''
                      : villages[0]?.name || ''
                  );
                }}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Relief Centre">Relief Centre</option>
                <option value="Village">Village</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SeverityLevel)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Destination</label>
              <select
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                {destType === 'Relief Centre'
                  ? reliefCentres.map((rc) => (
                      <option key={rc.id} value={rc.name}>
                        {rc.name}
                      </option>
                    ))
                  : villages.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.name}
                      </option>
                    ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Quantity</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-[#4A6282] hover:bg-[#F4F8FC] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg"
            >
              Confirm Dispatch
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
