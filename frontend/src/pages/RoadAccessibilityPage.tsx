import React, { useMemo, useState } from 'react';
import { RefreshCw, Route as RouteIcon } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { TacticalMap } from '../components/common/TacticalMap';
import { ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';
import { RoadRoute, RoadStatus } from '../types/disaster';

export const RoadAccessibilityPage: React.FC = () => {
  const { user, roads, updateRoadStatus, disasters, villages, reliefCentres } = useApp();
  const [statusFilter, setStatusFilter] = useState<'All' | RoadStatus>('All');
  const [editingRoad, setEditingRoad] = useState<RoadRoute | null>(null);

  const [newStatus, setNewStatus] = useState<RoadStatus>('Open');
  const [hazardNote, setHazardNote] = useState('');
  const [clearanceHours, setClearanceHours] = useState('');

  const canUpdate = user
    ? ROLE_CONFIGS[user.role].canWriteDisasters ||
      user.role === 'ngo' ||
      (user.role === 'citizen' && Boolean(user.volunteerActive))
    : false;

  const filtered = useMemo(() => {
    return roads.filter((r) => (statusFilter === 'All' ? true : r.status === statusFilter));
  }, [roads, statusFilter]);

  const openCount = roads.filter((r) => r.status === 'Open').length;
  const restrictedCount = roads.filter((r) => r.status === 'Restricted').length;
  const blockedCount = roads.filter((r) => r.status === 'Blocked').length;

  const openEditor = (road: RoadRoute) => {
    setEditingRoad(road);
    setNewStatus(road.status);
    setHazardNote(road.hazardNote);
    setClearanceHours(road.estimatedClearanceHours ? String(road.estimatedClearanceHours) : '');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoad) return;
    updateRoadStatus(
      editingRoad.id,
      newStatus,
      hazardNote.trim() || 'Updated by field inspection unit.',
      newStatus === 'Open' ? null : Number(clearanceHours) || 4
    );
    setEditingRoad(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
          Road Accessibility &amp; Route Monitoring
        </h1>
        <p className="mt-1 text-sm text-[#4A6282]">
          Monitor supply convoy passability, submerged bridges, debris clearance timelines, and safe evacuation corridors.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Open Freight Corridors"
          value={openCount}
          detail="Cleared for standard relief convoys"
          icon={RouteIcon}
          tone="emerald"
        />
        <StatCard
          label="Restricted / Convoy Only"
          value={restrictedCount}
          detail="Single-lane or 4x4 high-clearance"
          icon={RouteIcon}
          tone="amber"
        />
        <StatCard
          label="Blocked / Submerged"
          value={blockedCount}
          detail="Requires alternate detour or boat ferry"
          icon={RouteIcon}
          tone="crimson"
        />
      </div>

      <TacticalMap
        disasters={disasters}
        villages={villages}
        reliefCentres={reliefCentres}
        roads={filtered}
        initialLayer="roads"
        heightClass="h-[320px]"
      />

      <div className="bg-white border border-[#DCE6F2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-[#4A6282]">
          Showing {filtered.length} monitored highway and feeder corridors
        </p>
        <div className="flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg">
          {(['All', 'Open', 'Restricted', 'Blocked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                statusFilter === tab
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-[#4A6282] hover:text-[#0B1F3A]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-3 px-4">Corridor &amp; Endpoints</th>
                <th className="py-3 px-3 text-right">Distance</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Vehicle Clearance</th>
                <th className="py-3 px-3">Field Condition Note</th>
                <th className="py-3 px-3 text-right">Est. Clearance</th>
                {canUpdate && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {filtered.map((road) => (
                <tr key={road.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#0B1F3A]">{road.corridorName}</div>
                    <div className="text-[11px] text-[#5B7290]">
                      {road.fromLocation} to {road.toLocation} · {road.district}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                    {road.distanceKm} km
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusText status={road.status} />
                  </td>
                  <td className="py-3.5 px-3 text-[#334E68]">{road.vehicleClass}</td>
                  <td className="py-3.5 px-3 text-[#4A6282] max-w-xs">{road.hazardNote}</td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                    {road.estimatedClearanceHours ? `${road.estimatedClearanceHours} hrs` : 'Clear'}
                  </td>
                  {canUpdate && (
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditor(road)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EBF3FB] hover:bg-[#DBEAFE] rounded-md transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" /> Update
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(editingRoad)}
        onClose={() => setEditingRoad(null)}
        title={`Update Corridor · ${editingRoad?.corridorName ?? ''}`}
        subtitle="Broadcast live route accessibility change across logistics and field units."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Road Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as RoadStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Open">Open</option>
                <option value="Restricted">Restricted</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Est. Clearance (hours)
              </label>
              <input
                type="number"
                min="0"
                disabled={newStatus === 'Open'}
                value={clearanceHours}
                onChange={(e) => setClearanceHours(e.target.value)}
                placeholder={newStatus === 'Open' ? 'Clear' : 'e.g. 6'}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg disabled:bg-[#F4F8FC]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334E68] mb-1">Hazard / Field Note</label>
            <textarea
              rows={3}
              value={hazardNote}
              onChange={(e) => setHazardNote(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingRoad(null)}
              className="px-4 py-2 text-xs font-semibold text-[#4A6282] hover:bg-[#F4F8FC] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg"
            >
              Save Route Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
