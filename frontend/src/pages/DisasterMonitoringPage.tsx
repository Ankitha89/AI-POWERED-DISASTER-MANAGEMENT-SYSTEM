
import React, { useMemo, useState } from 'react';
import { LiveDisasterMonitoringPage } from './LiveDisasterMonitoringPage';
import { Plus, Search, Activity, MapPin, SlidersHorizontal } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { StatusText } from '../components/common/StatusText';
import { TacticalMap } from '../components/common/TacticalMap';
import { ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';
import { DisasterStatus, DisasterType, SeverityLevel } from '../types/disaster';

export const DisasterMonitoringPage: React.FC = () => {

  const { user } = useApp();

  if (user?.role === 'government') {
    return <LiveDisasterMonitoringPage />;
  }

  return <LegacyDisasterMonitoringPage />;
};

const LegacyDisasterMonitoringPage: React.FC = () => {
  const { user, disasters, addDisaster, villages, reliefCentres, roads } = useApp();

  const [typeFilter, setTypeFilter] = useState<'All' | DisasterType>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<DisasterType>('Flood');
  const [formDistrict, setFormDistrict] = useState('East Godavari');
  const [formRegion, setFormRegion] = useState('Coastal Delta Sector');
  const [formSeverity, setFormSeverity] = useState<SeverityLevel>('High');
  const [formStatus, setFormStatus] = useState<DisasterStatus>('Active');
  const [formAffected, setFormAffected] = useState('4500');
  const [formVillages, setFormVillages] = useState('4');
  const [formMetric, setFormMetric] = useState('Water level +2.4m');

  const canWrite = user ? ROLE_CONFIGS[user.role].canWriteDisasters : false;

  const filtered = useMemo(() => {
    return disasters.filter((d) => {
      const matchType = typeFilter === 'All' || d.type === typeFilter;
      const matchSeverity = severityFilter === 'All' || d.severity === severityFilter;
      const searchTerm = search.trim().toLowerCase();

      const matchSearch =
        !searchTerm ||
        d.title.toLowerCase().includes(searchTerm) ||
        d.district.toLowerCase().includes(searchTerm) ||
        d.code.toLowerCase().includes(searchTerm);

      return matchType && matchSeverity && matchSearch;
    });
  }, [disasters, typeFilter, severityFilter, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();

    const affected = Number(formAffected);
    const villageCount = Number(formVillages);

    if (!formTitle.trim() || !formDistrict.trim() || !formRegion.trim()) {
      alert('Please fill in all required fields.');
      return;
    }

    if (!Number.isFinite(affected) || affected < 0) {
      alert('Affected population cannot be negative.');
      return;
    }

    if (!Number.isInteger(villageCount) || villageCount < 1) {
      alert('Villages impacted must be at least 1.');
      return;
    }

    addDisaster({
      title: formTitle.trim(),
      type: formType,
      district: formDistrict.trim(),
      region: formRegion.trim(),
      severity: formSeverity,
      status: formStatus,
      affectedPopulation: affected,
      villagesImpacted: villageCount,
      windOrWaterMetric: formMetric.trim() || 'Telemetry active',
      coordinates: {
        x: Math.floor(25 + Math.random() * 55),
        y: Math.floor(20 + Math.random() * 55),
        lat: 17.2,
        lng: 81.9,
      },
      reportedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });

    setFormTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-7 pb-6">

      {/* Redesigned Page Header */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0B1F3A] px-6 py-7 sm:px-8 sm:py-8 shadow-lg">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="absolute right-24 -bottom-24 h-52 w-52 rounded-full border-[25px] border-white/5" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-blue-200 text-xs font-bold uppercase tracking-[0.18em] mb-3">
              <Activity className="w-4 h-4" />
              Operations Control Centre
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white font-display tracking-tight">
              Multi-Disaster Monitoring
            </h1>

            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Monitor disaster events, affected regions and emergency conditions
              across active districts.
            </p>
          </div>

          {canWrite && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#0B1F3A] bg-white hover:bg-blue-50 rounded-xl shadow-md transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Log Disaster Event
            </button>
          )}
        </div>
      </section>

      {/* Existing Tactical Map */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-3 sm:p-4 shadow-sm">
        <div className="flex items-center gap-2 px-2 pb-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
            <MapPin className="w-5 h-5 text-blue-700" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Regional Disaster Map
            </h2>
            <p className="text-xs text-[#71839B]">
              Geographic view of monitored disaster activity
            </p>
          </div>
        </div>

        <TacticalMap
          disasters={filtered}
          villages={villages}
          reliefCentres={reliefCentres}
          roads={roads}
          initialLayer="disasters"
          heightClass="h-[380px]"
        />
      </section>

      {/* Existing Search and Filters */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <SlidersHorizontal className="w-4 h-4 text-blue-700" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0B1F3A]">
              Disaster Event Filters
            </h2>
            <p className="text-xs text-[#71839B]">
              Search and filter the existing disaster records
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-1">
            <Search className="w-4 h-4 text-[#71839B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event, code or district..."
              className="w-full h-11 pl-10 pr-3 text-sm bg-[#F8FAFD] border border-[#DCE6F2] rounded-xl text-[#0B1F3A] placeholder:text-[#8A9BB0] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <select
            aria-label="Filter by disaster type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | DisasterType)}
            className="w-full h-11 px-3 text-sm font-medium bg-[#F8FAFD] border border-[#DCE6F2] rounded-xl text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="All">All Disaster Types</option>
            <option value="Flood">Flood</option>
            <option value="Cyclone">Cyclone</option>
            <option value="Landslide">Landslide</option>
            <option value="Earthquake">Earthquake</option>
            <option value="Heatwave">Heatwave</option>
          </select>

          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'All' | SeverityLevel)}
            className="w-full h-11 px-3 text-sm font-medium bg-[#F8FAFD] border border-[#DCE6F2] rounded-xl text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </section>

      {/* Existing Disaster Events Table */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-5 sm:px-6 border-b border-[#E6EEF8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Disaster Event Register
            </h2>
            <p className="text-xs text-[#71839B] mt-1">
              Event details, telemetry readings and severity status
            </p>
          </div>

          <div className="text-xs font-semibold text-[#526985] bg-[#F1F5FA] rounded-lg px-3 py-2">
            {filtered.length} matching events
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F7FB] border-b border-[#E3EAF3] text-[10px] uppercase tracking-wider font-bold text-[#526985]">
                <th className="py-4 px-5">Code & Event</th>
                <th className="py-4 px-3">Type</th>
                <th className="py-4 px-3">District</th>
                <th className="py-4 px-3">Sensor / Telemetry</th>
                <th className="py-4 px-3 text-right">Affected Population</th>
                <th className="py-4 px-3">Severity</th>
                <th className="py-4 px-5">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E8EEF5] text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="text-sm font-semibold text-[#334E68]">
                      No disaster events found
                    </div>
                    <p className="text-xs text-[#71839B] mt-1">
                      Try changing your search or filter selection.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr
                    key={d.id}
                    className="hover:bg-[#F5F9FE] transition-colors duration-150"
                  >
                    <td className="py-4 px-5">
                      <span className="font-mono text-[10px] font-semibold text-[#71839B]">
                        {d.code}
                      </span>
                      <div className="mt-1 font-bold text-[#0B1F3A]">
                        {d.title}
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <span className="inline-flex px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 font-semibold text-xs">
                        {d.type}
                      </span>
                    </td>

                    <td className="py-4 px-3 text-[#334E68]">
                      <div className="font-semibold">{d.district}</div>
                      <span className="block text-[11px] text-[#8292A7] mt-1">
                        {d.region}
                      </span>
                    </td>

                    <td className="py-4 px-3 text-[#334E68]">
                      {d.windOrWaterMetric}
                    </td>

                    <td className="py-4 px-3 text-right font-mono tabular-nums font-bold text-[#0B1F3A]">
                      {d.affectedPopulation.toLocaleString()}
                    </td>

                    <td className="py-4 px-3">
                      <StatusText status={d.severity} />
                    </td>

                    <td className="py-4 px-5">
                      <StatusText status={d.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Existing Log Disaster Event Form */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log New Disaster Event"
        subtitle="Enter the details to register a new disaster event."
      >
        <form onSubmit={handleCreate} className="space-y-4">

          <div>
            <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
              Event Title
            </label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Vamsadhara River Basin Overflow"
              className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
                Disaster Type
              </label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as DisasterType)}
                className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Flood">Flood</option>
                <option value="Cyclone">Cyclone</option>
                <option value="Landslide">Landslide</option>
                <option value="Earthquake">Earthquake</option>
                <option value="Heatwave">Heatwave</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
                Severity
              </label>
              <select
                value={formSeverity}
                onChange={(e) => setFormSeverity(e.target.value as SeverityLevel)}
                className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
                District
              </label>
              <input
                type="text"
                required
                value={formDistrict}
                onChange={(e) => setFormDistrict(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
                Status
              </label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as DisasterStatus)}
                className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="Active">Active</option>
                <option value="Escalating">Escalating</option>
                <option value="Monitoring">Monitoring</option>
                <option value="Contained">Contained</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
              Region
            </label>
            <input
              type="text"
              required
              value={formRegion}
              onChange={(e) => setFormRegion(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
                Affected Population
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={formAffected}
                onChange={(e) => setFormAffected(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
                Villages Impacted
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={formVillages}
                onChange={(e) => setFormVillages(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334E68] mb-1.5">
              Telemetry Reading
            </label>
            <input
              type="text"
              value={formMetric}
              onChange={(e) => setFormMetric(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-[#DCE6F2] rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E6EEF8]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 text-xs font-semibold text-[#4A6282] hover:bg-[#F4F8FC] rounded-lg"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors"
            >
              Save Disaster Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
