import React, { useState } from 'react';
import { HandHeart, Plus } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { GroupedBarChart } from '../components/common/SimpleCharts';
import { StatCard } from '../components/common/StatCard';
import { StatusText } from '../components/common/StatusText';
import { useApp } from '../context/AppContext';
import { NGOOrganization } from '../types/disaster';

export const NgoManagementPage: React.FC = () => {
  const { ngos, logNgoContribution, registerNgo,updateNgoStatus,updateNgo, } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [ngoModalOpen, setNgoModalOpen] = useState(false);
  const [editingNgoId, setEditingNgoId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

const [ngoForm, setNgoForm] = useState({
  name: '',
  focusArea: '',
  registrationId: '',
  assignedDistrict: '',
  activePersonnel: '0',
  committedValueUsd: '0',
  contactEmail: '',
  contactPhone: '',
  address: '',
  supplyItemsSummary: '',
  availableFood: '0',
  availableWater: '0',
  availableMedicalKits: '0',
  availableBlankets: '0',
});
  const [selectedNgoId, setSelectedNgoId] = useState(ngos[0]?.id || '');
  const [contribValue, setContribValue] = useState('15000');
  const [contribSummary, setContribSummary] = useState('');

  const totalCommitted = ngos.reduce((a, n) => a + n.committedValueUsd, 0);
  const totalDelivered = ngos.reduce((a, n) => a + n.deliveredValueUsd, 0);
  const totalPersonnel = ngos.reduce((a, n) => a + n.activePersonnel, 0);

  const chartData = ngos.map((n) => ({
    label: n.name,
    primary: n.committedValueUsd,
    secondary: n.deliveredValueUsd,
  }));
 const filteredNgos = ngos.filter((ngo) => {
  const matchesSearch =
    ngo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ngo.registrationId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ngo.assignedDistrict.toLowerCase().includes(searchTerm.toLowerCase());

  const matchesStatus =
    statusFilter === 'All' || ngo.verificationStatus === statusFilter;

  return matchesSearch && matchesStatus;
});
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNgoId || !contribSummary.trim()) return;
    logNgoContribution(selectedNgoId, Number(contribValue) || 1000, contribSummary.trim());
    setContribSummary('');
    setModalOpen(false);
  };
  const handleNgoSubmit = (e: React.FormEvent) => {
  e.preventDefault();

  if (
    !ngoForm.name.trim() ||
    !ngoForm.focusArea.trim() ||
    !ngoForm.registrationId.trim() ||
    !ngoForm.assignedDistrict.trim() ||
    !ngoForm.contactEmail.trim()
  ) {
    alert('Please fill in all required fields.');
    return;
  }

   const ngoData = {
  name: ngoForm.name.trim(),
  focusArea: ngoForm.focusArea.trim(),
  registrationId: ngoForm.registrationId.trim(),
  assignedDistrict: ngoForm.assignedDistrict.trim(),
  activePersonnel: Number(ngoForm.activePersonnel) || 0,
  committedValueUsd: Number(ngoForm.committedValueUsd) || 0,
  contactEmail: ngoForm.contactEmail.trim(),
  contactPhone: ngoForm.contactPhone.trim(),
  address: ngoForm.address.trim(),
  supplyItemsSummary: ngoForm.supplyItemsSummary.trim(),
  availableFood: Number(ngoForm.availableFood) || 0,
  availableWater: Number(ngoForm.availableWater) || 0,
  availableMedicalKits: Number(ngoForm.availableMedicalKits) || 0,
  availableBlankets: Number(ngoForm.availableBlankets) || 0,
};

if (editingNgoId) {
  updateNgo(editingNgoId, ngoData);
  alert('NGO details updated successfully!');
  setEditingNgoId(null);
} else {
  registerNgo({
    ...ngoData,
    deliveredValueUsd: 0,
    verificationStatus: 'Under Review',
  });
  
}

  setNgoForm({
    name: '',
    focusArea: '',
    registrationId: '',
    assignedDistrict: '',
    activePersonnel: '0',
    committedValueUsd: '0',
    contactEmail: '',
    contactPhone: '',
    address: '',
    supplyItemsSummary: '',
    availableFood: '0',
    availableWater: '0',
    availableMedicalKits: '0',
    availableBlankets: '0',
  });

  setNgoModalOpen(false);
};
const handleEditNgo = (ngo: NGOOrganization) => {
  setEditingNgoId(ngo.id);

  setNgoForm({
    name: ngo.name,
    focusArea: ngo.focusArea,
    registrationId: ngo.registrationId,
    assignedDistrict: ngo.assignedDistrict,
    activePersonnel: String(ngo.activePersonnel),
    committedValueUsd: String(ngo.committedValueUsd),
    contactEmail: ngo.contactEmail,
    contactPhone: ngo.contactPhone ?? '',
    address: ngo.address ?? '',
    supplyItemsSummary: ngo.supplyItemsSummary,
    availableFood: String(ngo.availableFood ?? 0),
    availableWater: String(ngo.availableWater ?? 0),
    availableMedicalKits: String(ngo.availableMedicalKits ?? 0),
    availableBlankets: String(ngo.availableBlankets ?? 0),
  });

  setNgoModalOpen(true);
};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
            NGO Management &amp; Resource Contribution
          </h1>
          <p className="mt-1 text-sm text-[#4A6282]">
            Coordinate accredited humanitarian partners, track pledged aid fulfillment, and verify field supply deliveries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" /> Log NGO Contribution
          
        </button>
      </div>
      <button
  type="button"
  onClick={() => {
  setEditingNgoId(null);
  setNgoForm({
    name: '',
    focusArea: '',
    registrationId: '',
    assignedDistrict: '',
    activePersonnel: '0',
    committedValueUsd: '0',
    contactEmail: '',
    contactPhone: '',
    address: '',
    supplyItemsSummary: '',
    availableFood: '0',
    availableWater: '0',
    availableMedicalKits: '0',
    availableBlankets: '0',
  });
  setNgoModalOpen(true);
}}
  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0891B2] hover:bg-[#0E7490] rounded-lg transition-colors whitespace-nowrap self-start"
>
  + Register New NGO
</button>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Committed Aid"
          value={`$${totalCommitted.toLocaleString()}`}
          detail={`Across ${ngos.length} partner organizations`}
          icon={HandHeart}
          tone="navy"
        />
        <StatCard
          label="Verified Aid Delivered"
          value={`$${totalDelivered.toLocaleString()}`}
          detail={`${Math.round((totalDelivered / Math.max(1, totalCommitted)) * 100)}% fulfillment rate`}
          tone="emerald"
        />
        <StatCard
          label="Partner Field Personnel"
          value={totalPersonnel}
          detail="Active medical, water & shelter staff"
          tone="sky"
        />
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl p-6">
        <h2 className="text-base font-semibold text-[#0B1F3A] font-display mb-4">
          Committed vs. Delivered Contribution Value (USD)
        </h2>
        <GroupedBarChart
          data={chartData}
          primaryName="Committed Value"
          secondaryName="Delivered to Field"
          unit="USD"
        />
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E6EEF8]">
  <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search NGO by name, registration ID or district..."
    className="w-full px-4 py-3 text-sm border border-[#DCE6F2] rounded-lg outline-none focus:border-[#0891B2]"
  />
  <select
  value={statusFilter}
  onChange={(e) => setStatusFilter(e.target.value)}
  className="mt-3 w-full px-4 py-3 text-sm border border-[#DCE6F2] rounded-lg"
>
  <option value="All">All NGOs</option>
  <option value="Under Review">Under Review</option>
  <option value="Accredited">Accredited</option>
  <option value="Rejected">Rejected</option>
</select>
</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-3 px-4">Organization &amp; Reg. ID</th>
                <th className="py-3 px-3">Focus Area</th>
                <th className="py-3 px-3">District</th>
                <th className="py-3 px-3">Delivered Supplies</th>
                <th className="py-3 px-3">Available Resources</th>
                <th className="py-3 px-3 text-right">Personnel</th>
                <th className="py-3 px-3 text-right">Delivered Value</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {filteredNgos.map((ngo) => (
                <tr key={ngo.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#0B1F3A]">{ngo.name}</div>
                    <div className="font-mono text-[11px] text-[#5B7290]">{ngo.registrationId}</div>
                  </td>
                  <td className="py-3.5 px-3 text-[#334E68]">{ngo.focusArea}</td>
                  <td className="py-3.5 px-3 text-[#4A6282]">{ngo.assignedDistrict}</td>
                  <td className="py-3.5 px-3 text-[#334E68] max-w-xs">{ngo.supplyItemsSummary}</td>
                  <td className="py-3.5 px-3 text-[#334E68]">
  <div>Food: {ngo.availableFood ?? 0}</div>
  <div>Water: {ngo.availableWater ?? 0}</div>
  <div>Medical Kits: {ngo.availableMedicalKits ?? 0}</div>
  <div>Blankets: {ngo.availableBlankets ?? 0}</div>
</td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                    {ngo.activePersonnel}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    ${ngo.deliveredValueUsd.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-2">
  <div className="flex flex-col gap-2">
  <StatusText status={ngo.verificationStatus} />

  {ngo.verificationStatus === 'Under Review' && (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => updateNgoStatus(ngo.id, 'Accredited')}
        className="px-3 py-1 text-xs font-semibold text-white bg-green-600 rounded-lg"
      >
        Approve
      </button>

      <button
        type="button"
        onClick={() => updateNgoStatus(ngo.id, 'Rejected')}
        className="px-3 py-1 text-xs font-semibold text-white bg-red-600 rounded-lg"
      >
        Reject
      </button>
    </div>
  )}

  <button
    type="button"
    onClick={() => handleEditNgo(ngo)}
    className="px-3 py-1 text-xs font-semibold text-white bg-[#0891B2] rounded-lg"
  >
    Edit
  </button>
</div>

</div>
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
        title="Log NGO Resource Contribution"
        subtitle="Record verified relief items or monetary aid delivered by an NGO partner."
      >
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#334E68] mb-1">
              Partner Organization
            </label>
            <select
              value={selectedNgoId}
              onChange={(e) => setSelectedNgoId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
            >
              {ngos.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.assignedDistrict})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334E68] mb-1">
              Estimated Aid Value (USD)
            </label>
            <input
              type="number"
              min="100"
              value={contribValue}
              onChange={(e) => setContribValue(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334E68] mb-1">
              Supplies / Services Delivered
            </label>
            <input
              type="text"
              required
              value={contribSummary}
              onChange={(e) => setContribSummary(e.target.value)}
              placeholder="e.g. 500 Hygiene Kits & 2 Water Tankers"
              className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
            />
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
              
              Record Contribution
            </button>
          </div>

        </form>
      </Modal>
      <Modal
      open={ngoModalOpen}
  onClose={() => setNgoModalOpen(false)}
  title={editingNgoId ? 'Edit NGO Details' : 'Register New NGO'}
>
  <form onSubmit={handleNgoSubmit} className="space-y-3">

    <input
      required
      placeholder="NGO Organization Name"
      value={ngoForm.name}
      onChange={(e) => setNgoForm({ ...ngoForm, name: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      required
      placeholder="Focus Area"
      value={ngoForm.focusArea}
      onChange={(e) => setNgoForm({ ...ngoForm, focusArea: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      required
      placeholder="Registration ID"
      value={ngoForm.registrationId}
      onChange={(e) => setNgoForm({ ...ngoForm, registrationId: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      required
      placeholder="Assigned District"
      value={ngoForm.assignedDistrict}
      onChange={(e) => setNgoForm({ ...ngoForm, assignedDistrict: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      required
      type="email"
      placeholder="Contact Email"
      value={ngoForm.contactEmail}
      onChange={(e) => setNgoForm({ ...ngoForm, contactEmail: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      placeholder="Contact Phone"
      value={ngoForm.contactPhone}
      onChange={(e) => setNgoForm({ ...ngoForm, contactPhone: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      placeholder="Address"
      value={ngoForm.address}
      onChange={(e) => setNgoForm({ ...ngoForm, address: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      type="number"
      min="0"
      placeholder="Active Personnel"
      value={ngoForm.activePersonnel}
      onChange={(e) => setNgoForm({ ...ngoForm, activePersonnel: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      type="number"
      min="0"
      placeholder="Committed Value (USD)"
      value={ngoForm.committedValueUsd}
      onChange={(e) => setNgoForm({ ...ngoForm, committedValueUsd: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      type="number"
      min="0"
      placeholder="Available Food"
      value={ngoForm.availableFood}
      onChange={(e) => setNgoForm({ ...ngoForm, availableFood: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      type="number"
      min="0"
      placeholder="Available Water"
      value={ngoForm.availableWater}
      onChange={(e) => setNgoForm({ ...ngoForm, availableWater: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      type="number"
      min="0"
      placeholder="Available Medical Kits"
      value={ngoForm.availableMedicalKits}
      onChange={(e) => setNgoForm({ ...ngoForm, availableMedicalKits: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <input
      type="number"
      min="0"
      placeholder="Available Blankets"
      value={ngoForm.availableBlankets}
      onChange={(e) => setNgoForm({ ...ngoForm, availableBlankets: e.target.value })}
      className="w-full p-3 border rounded-lg"
    />

    <textarea
      placeholder="Supplies and Services Summary"
      value={ngoForm.supplyItemsSummary}
      onChange={(e) => setNgoForm({ ...ngoForm, supplyItemsSummary: e.target.value })}
      className="w-full p-3 border rounded-lg"
      rows={3}
    />

    <button
      type="submit"
      className="w-full py-3 bg-[#0B1F3A] text-white rounded-lg font-semibold"
    >
      {editingNgoId ? 'Update NGO Details' : 'Submit NGO Registration'}
    </button>

  </form>
</Modal>
    </div>
  );
};
