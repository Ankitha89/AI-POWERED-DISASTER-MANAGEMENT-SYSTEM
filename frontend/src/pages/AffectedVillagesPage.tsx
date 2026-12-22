import { LiveAffectedVillagesPage } from './LiveAffectedVillagesPage';

import React, { useMemo, useState } from 'react';
import { ClipboardEdit, Search } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';
import { AccessStatus, SeverityLevel, Village } from '../types/disaster';

const LegacyAffectedVillagesPage: React.FC = () => {
  const { user, villages, updateVillageAssessment } = useApp();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [accessFilter, setAccessFilter] = useState<'All' | AccessStatus>('All');
  const [editingVillage, setEditingVillage] = useState<Village | null>(null);

  const [editSeverity, setEditSeverity] = useState<SeverityLevel>('High');
  const [editScore, setEditScore] = useState(75);
  const [editAccess, setEditAccess] = useState<AccessStatus>('Restricted');
  const [editEvac, setEditEvac] = useState(80);

  const canAssess = user ? ROLE_CONFIGS[user.role].canWriteDisasters || user.role === 'ngo' : false;

  const filtered = useMemo(() => {
    return villages.filter((v) => {
      const mSearch =
        !search.trim() ||
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.district.toLowerCase().includes(search.toLowerCase());
      const mSev = severityFilter === 'All' || v.severity === severityFilter;
      const mAcc = accessFilter === 'All' || v.accessStatus === accessFilter;
      return mSearch && mSev && mAcc;
    });
  }, [villages, search, severityFilter, accessFilter]);

  const openEditor = (v: Village) => {
    setEditingVillage(v);
    setEditSeverity(v.severity);
    setEditScore(v.damageScore);
    setEditAccess(v.accessStatus);
    setEditEvac(v.evacuationProgress);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVillage) return;
    updateVillageAssessment(editingVillage.id, {
      severity: editSeverity,
      damageScore: Number(editScore),
      accessStatus: editAccess,
      evacuationProgress: Number(editEvac),
    });
    setEditingVillage(null);
  };

  const totalAffected = villages.reduce((a, v) => a + v.affectedCount, 0);
  const cutOffCount = villages.filter((v) => v.accessStatus === 'Cut Off').length;
  const avgEvac = Math.round(
    villages.reduce((a, v) => a + v.evacuationProgress, 0) / Math.max(1, villages.length)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
          Affected Villages &amp; Severity Assessment
        </h1>
        <p className="mt-1 text-sm text-[#4A6282]">
          Prioritized community impact scoring, evacuation progress, and last-mile access conditions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Affected Residents"
          value={totalAffected.toLocaleString()}
          detail={`Across ${villages.length} assessed villages`}
          tone="navy"
        />
        <StatCard
          label="Villages Cut Off by Road"
          value={cutOffCount}
          detail="Require boat ferry or aerial drop"
          tone="crimson"
        />
        <StatCard
          label="Average Evacuation Progress"
          value={`${avgEvac}%`}
          detail="Updated from field shelter check-ins"
          tone="sky"
        />
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#5B7290] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter village or district..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#DCE6F2] rounded-lg focus:outline-2 focus:outline-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'All' | SeverityLevel)}
            className="px-3 py-2 text-xs font-medium bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Filter by road access"
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value as 'All' | AccessStatus)}
            className="px-3 py-2 text-xs font-medium bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
          >
            <option value="All">All Access Statuses</option>
            <option value="Accessible">Accessible</option>
            <option value="Restricted">Restricted</option>
            <option value="Cut Off">Cut Off</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-3 px-4">Village &amp; District</th>
                <th className="py-3 px-3 text-right">Damage Index</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3">Access Status</th>
                <th className="py-3 px-3 text-right">Affected / Pop.</th>
                <th className="py-3 px-3">Priority Needs</th>
                <th className="py-3 px-3 text-right">Evacuation</th>
                {canAssess && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#0B1F3A]">{v.name}</div>
                    <div className="text-[11px] text-[#5B7290]">{v.district}</div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    {v.damageScore} / 100
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusText status={v.severity} />
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusText status={v.accessStatus} />
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#334E68]">
                    {v.affectedCount.toLocaleString()} / {v.population.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3 text-[#334E68] max-w-[200px]">
                    {v.priorityNeeds.join(' · ')}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-[#EBF3FB] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB]"
                          style={{ width: `${v.evacuationProgress}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-[#0B1F3A]">
                        {v.evacuationProgress}%
                      </span>
                    </div>
                  </td>
                  {canAssess && (
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditor(v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EBF3FB] hover:bg-[#DBEAFE] rounded-md transition-colors"
                      >
                        <ClipboardEdit className="w-3.5 h-3.5" /> Assess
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
        open={Boolean(editingVillage)}
        onClose={() => setEditingVillage(null)}
        title={`Update Assessment · ${editingVillage?.name ?? ''}`}
        subtitle="Adjust damage index, severity rating, and evacuation completion."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Severity Level</label>
              <select
                value={editSeverity}
                onChange={(e) => setEditSeverity(e.target.value as SeverityLevel)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Access Status</label>
              <select
                value={editAccess}
                onChange={(e) => setEditAccess(e.target.value as AccessStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Accessible">Accessible</option>
                <option value="Restricted">Restricted</option>
                <option value="Cut Off">Cut Off</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Damage Index (0–100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={editScore}
                onChange={(e) => setEditScore(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Evacuation Progress (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={editEvac}
                onChange={(e) => setEditEvac(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingVillage(null)}
              className="px-4 py-2 text-xs font-semibold text-[#4A6282] hover:bg-[#F4F8FC] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg"
            >
              Save Assessment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};


export const AffectedVillagesPage: React.FC = () => {

  const { user } = useApp();

  if (user?.role === 'government') {
    return <LiveAffectedVillagesPage />;
  }

  return <LegacyAffectedVillagesPage />;

};
