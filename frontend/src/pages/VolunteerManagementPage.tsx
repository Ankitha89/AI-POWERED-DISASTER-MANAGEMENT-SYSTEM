import React, { useMemo, useState } from 'react';
import { Plus, Search, Users } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { useApp } from '../context/AppContext';
import { VolunteerProfile } from '../types/disaster';

export const VolunteerManagementPage: React.FC = () => {
  const { volunteers, addOrUpdateVolunteer, updateVolunteerStatus, reliefCentres , updateVolunteer, deleteVolunteer,} = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | VolunteerProfile['status']>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVolunteerId, setEditingVolunteerId] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [skillSet, setSkillSet] = useState<VolunteerProfile['skillSet']>('Medical & First Aid');
  const [customSkill, setCustomSkill] = useState('');
  const [district, setDistrict] = useState('East Godavari');
  const [assignedLocation, setAssignedLocation] = useState(reliefCentres[0]?.name || '');
  const [shiftWindow, setShiftWindow] = useState('08:00 – 16:00');
  const [phone, setPhone] = useState('+91 98480 55110');

  const filtered = useMemo(() => {
    return volunteers.filter((v) => {
      const mStatus = statusFilter === 'All' || v.status === statusFilter;
      const mSearch =
        !search.trim() ||
        v.fullName.toLowerCase().includes(search.toLowerCase()) ||
        v.skillSet.toLowerCase().includes(search.toLowerCase()) ||
        v.assignedLocation.toLowerCase().includes(search.toLowerCase());
      return mStatus && mSearch;
    });
  }, [volunteers, statusFilter, search]);

  const deployedCount = volunteers.filter((v) => v.status === 'Deployed').length;
  const availableCount = volunteers.filter((v) => v.status === 'Available').length;
  const totalHours = volunteers.reduce((a, v) => a + v.hoursLogged, 0);

  const handleAdd = (e: React.FormEvent) => {
  e.preventDefault();
 if (!fullName.trim()) return;

if (skillSet === 'Other' && !customSkill.trim()) {
  alert('Please enter a custom volunteer skill.');
  return;
}

  const volunteerData = {
    fullName: fullName.trim(),
    skillSet: skillSet === 'Other' ? customSkill.trim() : skillSet,
    district: district.trim(),
    assignedLocation: assignedLocation.trim(),
    shiftWindow,
    phone: phone.trim(),
  };

  if (editingVolunteerId) {
    updateVolunteer(editingVolunteerId, volunteerData);
  } else {
    addOrUpdateVolunteer({
      ...volunteerData,
      status: 'Deployed',
      hoursLogged: 0,
    });
  }

  setFullName('');
  setEditingVolunteerId(null);
  setCustomSkill('');
  setModalOpen(false);
};
  const handleEdit = (volunteer: VolunteerProfile) => {
  setEditingVolunteerId(volunteer.id);
  setFullName(volunteer.fullName);
  setSkillSet(volunteer.skillSet);
  setDistrict(volunteer.district);
  setAssignedLocation(volunteer.assignedLocation);
  setShiftWindow(volunteer.shiftWindow);
  setPhone(volunteer.phone);
  setModalOpen(true);
};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
            Volunteer Management
          </h1>
          <p className="mt-1 text-sm text-[#4A6282]">
            Coordinate field responders by specialization, shift window, and active relief centre assignment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
  setEditingVolunteerId(null);
  setCustomSkill('');
  setFullName('');
  setSkillSet('Medical & First Aid');
  setDistrict('');
  setAssignedLocation('');
  setShiftWindow('');
  setPhone('');
  setModalOpen(true);
}}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" /> Register &amp; Assign Volunteer
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Currently Deployed"
          value={deployedCount}
          detail="Active in disaster zones & camps"
          icon={Users}
          tone="emerald"
        />
        <StatCard
          label="Available for Dispatch"
          value={availableCount}
          detail="On standby for immediate shift"
          tone="sky"
        />
        <StatCard
          label="Total Field Hours Logged"
          value={totalHours.toLocaleString()}
          detail="Cumulative verified response hours"
          tone="navy"
        />
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#5B7290] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search volunteer, skill, or location..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#DCE6F2] rounded-lg focus:outline-2 focus:outline-[#2563EB]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg self-start">
          {(['All', 'Deployed', 'Available', 'Off Duty'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
                <th className="py-3 px-4">Volunteer</th>
                <th className="py-3 px-3">Specialization</th>
                <th className="py-3 px-3">Assigned Location</th>
                <th className="py-3 px-3">Shift Window</th>
                <th className="py-3 px-3 text-right">Hours</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Quick Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#0B1F3A]">{v.fullName}</div>
                    <div className="font-mono text-[11px] text-[#5B7290]">{v.phone}</div>
                  </td>
                  <td className="py-3.5 px-3 text-[#334E68]">{v.skillSet}</td>
                  <td className="py-3.5 px-3 text-[#4A6282]">
                    {v.assignedLocation}
                    <span className="block text-[11px] text-[#5B7290]">{v.district}</span>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-[#334E68]">{v.shiftWindow}</td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                    {v.hoursLogged} hrs
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusText status={v.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
  <button
    type="button"
    onClick={() => handleEdit(v)}
    className="mr-2 px-3 py-1 text-xs font-semibold text-blue-700 bg-blue-50 rounded-md"
  >
    Edit
  </button>

  <select
    aria-label={`Change status for ${v.fullName}`}
    value={v.status}
    onChange={(e) =>
      updateVolunteerStatus(
        v.id,
        e.target.value as VolunteerProfile['status']
      )
    }
    className="px-2.5 py-1 text-xs bg-[#F4F8FC] border border-[#DCE6F2] rounded-md text-[#0B1F3A]"
  >
    <option value="Deployed">Deployed</option>
    <option value="Available">Available</option>
    <option value="Off Duty">Off Duty</option>
  </select>
  <button
  type="button"
  onClick={() => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${v.fullName}?`
    );

    if (confirmed) {
      deleteVolunteer(v.id);
    }
  }}
  className="mr-2 px-3 py-1 text-xs font-semibold text-red-700 bg-red-50 rounded-md"
>
  Delete
</button> 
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
        title={editingVolunteerId ? "Edit Volunteer" : "Register & Assign Volunteer"}
        subtitle="Onboard responder and assign to a relief centre or district."
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aditya Sharma"
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Skill Set</label>
             <select
  value={skillSet}
  onChange={(e) => setSkillSet(e.target.value)}
  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
>
  <option value="Medical & First Aid">Medical &amp; First Aid</option>
  <option value="Search & Rescue">Search &amp; Rescue</option>
  <option value="Logistics & Supply">Logistics &amp; Supply</option>
  <option value="Communications">Communications</option>
  <option value="Shelter Support">Shelter Support</option>
  <option value="Other">Other</option>
  


</select>
{skillSet === 'Other' && (
  <input
    type="text"
    value={customSkill}
    onChange={(e) => setCustomSkill(e.target.value)}
    placeholder="Enter any custom volunteer skill"
    className="w-full mt-2 px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
  />
)}

            </div>
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">Shift Window</label>
              <input
                type="text"
                value={shiftWindow}
                onChange={(e) => setShiftWindow(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Assigned Camp / Post
              </label>
              <input
  type="text"
  value={assignedLocation}
  onChange={(e) => setAssignedLocation(e.target.value)}
  placeholder="Enter camp or post name"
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
              {editingVolunteerId ? 'Save Changes' : 'Assign Volunteer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
