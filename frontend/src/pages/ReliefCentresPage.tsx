import React, { useMemo, useState } from 'react';
import { Building2, Phone, Plus, Search } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';
import { CentreCategory, CentreStatus } from '../types/disaster';

export const ReliefCentresPage: React.FC = () => {
  const { user, reliefCentres, addReliefCentre } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<'All' | CentreCategory>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<CentreCategory>('Temporary');
  const [facilityType, setFacilityType] = useState('School Annex Shelter');
  const [district, setDistrict] = useState('East Godavari');
  const [capacity, setCapacity] = useState('600');
  const [occupied, setOccupied] = useState('120');
  const [coordinatorName, setCoordinatorName] = useState('');
  const [contactPhone, setContactPhone] = useState('+91 98480 00000');

  const canManage = user ? ROLE_CONFIGS[user.role].canManageReliefCentres : false;

  const filtered = useMemo(() => {
    return reliefCentres.filter((rc) => {
      const mCat = categoryFilter === 'All' || rc.category === categoryFilter;
      const mSearch =
        !search.trim() ||
        rc.name.toLowerCase().includes(search.toLowerCase()) ||
        rc.district.toLowerCase().includes(search.toLowerCase());
      return mCat && mSearch;
    });
  }, [reliefCentres, categoryFilter, search]);

  const permanentCount = reliefCentres.filter((c) => c.category === 'Permanent').length;
  const temporaryCount = reliefCentres.filter((c) => c.category === 'Temporary').length;
  const totalBedsFree = reliefCentres.reduce((a, c) => a + Math.max(0, c.capacity - c.occupied), 0);

  const handleAddCentre = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cap = Math.max(10, Number(capacity) || 500);
    const occ = Math.min(cap, Math.max(0, Number(occupied) || 0));
    const ratio = occ / cap;
    const status: CentreStatus =
      ratio >= 0.98 ? 'Full' : ratio >= 0.85 ? 'Near Capacity' : 'Operational';

    addReliefCentre({
      name: name.trim(),
      category,
      facilityType: facilityType.trim(),
      district: district.trim(),
      capacity: cap,
      occupied: occ,
      status,
      facilities: ['First Aid Post', 'Drinking Water', 'Sanitation Units'],
      coordinatorName: coordinatorName.trim() || 'Assigned Field Officer',
      contactPhone: contactPhone.trim(),
      foodDaysRemaining: 5,
      waterLitres: 8000,
      coordinates: {
        x: Math.floor(25 + Math.random() * 55),
        y: Math.floor(20 + Math.random() * 55),
      },
    });
    setName('');
    setCoordinatorName('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
            Relief Centre Management
          </h1>
          <p className="mt-1 text-sm text-[#4A6282]">
            Monitor occupancy, food &amp; water reserves across permanent shelters and temporary emergency camps.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap self-start"
          >
            <Plus className="w-4 h-4" /> Add Relief Centre
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Permanent Shelters"
          value={permanentCount}
          detail="Reinforced cyclone & multi-purpose halls"
          icon={Building2}
          tone="navy"
        />
        <StatCard
          label="Temporary Relief Centres"
          value={temporaryCount}
          detail="Schools, auditoriums & modular tent camps"
          icon={Building2}
          tone="sky"
        />
        <StatCard
          label="Available Shelter Capacity"
          value={totalBedsFree.toLocaleString()}
          detail="Open beds ready for incoming evacuees"
          tone="emerald"
        />
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#5B7290] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search relief centre or district..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#DCE6F2] rounded-lg focus:outline-2 focus:outline-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg self-start">
          {(['All', 'Permanent', 'Temporary'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCategoryFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === tab
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-[#4A6282] hover:text-[#0B1F3A]'
              }`}
            >
              {tab === 'All' ? 'All Centres' : `${tab} Shelters`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((rc) => {
          const pct = Math.min(100, Math.round((rc.occupied / rc.capacity) * 100));
          const barColor =
            pct >= 95 ? 'bg-[#DC2626]' : pct >= 85 ? 'bg-[#D97706]' : 'bg-[#2563EB]';

          return (
            <article
              key={rc.id}
              className="bg-white border border-[#DCE6F2] rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#5B7290]">
                  <span>
                    {rc.category} · {rc.facilityType}
                  </span>
                  <StatusText status={rc.status} />
                </div>

                <h2 className="mt-2 text-base font-semibold text-[#0B1F3A] font-display">
                  {rc.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#4A6282]">{rc.district}</p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#4A6282]">Occupancy</span>
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {rc.occupied.toLocaleString()} / {rc.capacity.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#EBF3FB] rounded-full overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[#E6EEF8] grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#5B7290] block">Food Reserve</span>
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {rc.foodDaysRemaining} days
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5B7290] block">Potable Water</span>
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {rc.waterLitres.toLocaleString()} L
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-xs text-[#4A6282]">
                  Facilities: {rc.facilities.join(' · ')}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E6EEF8] flex items-center justify-between text-xs text-[#334E68]">
                <span className="font-medium truncate">{rc.coordinatorName}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5B7290] shrink-0">
                  <Phone className="w-3 h-3" /> {rc.contactPhone}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Relief Centre"
        subtitle="Activate a permanent shelter or temporary emergency camp."
      >
        <form onSubmit={handleAddCentre} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#334E68] mb-1">Centre Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kakinada Polytechnic Temporary Camp"
              className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CentreCategory)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Temporary">Temporary</option>
                <option value="Permanent">Permanent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Facility Type</label>
              <input
                type="text"
                value={facilityType}
                onChange={(e) => setFacilityType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">District</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Capacity</label>
              <input
                type="number"
                min="20"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Occupied</label>
              <input
                type="number"
                min="0"
                value={occupied}
                onChange={(e) => setOccupied(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Coordinator</label>
              <input
                type="text"
                value={coordinatorName}
                onChange={(e) => setCoordinatorName(e.target.value)}
                placeholder="Officer Name"
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Contact Phone</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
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
              Activate Relief Centre
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
