import React, { useState } from 'react';
import { AlertCircle, HeartHandshake } from 'lucide-react';
import { StatusText } from '../components/common/StatusText';
import { useApp } from '../context/AppContext';
import { DisasterType, SeverityLevel } from '../types/disaster';

export const CitizenReportingPage: React.FC = () => {
  const {
    user,
    citizenReports,
    submitCitizenReport,
    updateCitizenReportStatus,
    donations,
    submitDonation,
  } = useApp();

  const [reporterName, setReporterName] = useState(user?.fullName || '');
  const [villageOrArea, setVillageOrArea] = useState('');
  const [disasterType, setDisasterType] = useState<DisasterType>('Flood');
  const [urgency, setUrgency] = useState<SeverityLevel>('High');
  const [description, setDescription] = useState('');
  const [reportNotice, setReportNotice] = useState('');

  const [donorName, setDonorName] = useState(user?.fullName || '');
  const [donorType, setDonorType] = useState<'Individual' | 'Corporate' | 'Foundation'>('Individual');
  const [contributionType, setContributionType] = useState<'Monetary Fund' | 'Supply Kit'>(
    'Monetary Fund'
  );
  const [amountUsd, setAmountUsd] = useState('150');
  const [supplyDescription, setSupplyDescription] = useState('');
  const [targetFund, setTargetFund] = useState('East Godavari Rescue Boats & Fuel');
  const [donationNotice, setDonationNotice] = useState('');

  const canVerifyReports = user?.role === 'government' || user?.role === 'ngo';

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!villageOrArea.trim() || !description.trim()) return;
    submitCitizenReport({
      reporterName: reporterName.trim() || 'Anonymous Resident',
      villageOrArea: villageOrArea.trim(),
      disasterType,
      urgency,
      description: description.trim(),
    });
    setVillageOrArea('');
    setDescription('');
    setReportNotice('Incident report submitted to emergency dispatch control.');
  };

  const handleDonationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitDonation({
      donorName: donorName.trim() || 'Community Contributor',
      donorType,
      contributionType,
      amountUsd: Math.max(10, Number(amountUsd) || 50),
      supplyDescription:
        contributionType === 'Supply Kit' ? supplyDescription.trim() : undefined,
      allocatedFundTarget: targetFund,
    });
    setSupplyDescription('');
    setDonationNotice('Contribution recorded in the public relief transparency ledger.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
          Citizen Disaster Reporting &amp; Donation Portal
        </h1>
        <p className="mt-1 text-sm text-[#4A6282]">
          Report local hazards or stranded households for immediate dispatch, and pledge verified relief funds or supply kits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Citizen Incident Report Form */}
        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#DC2626]" /> Submit Disaster Incident Report
          </h2>
          <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">Your Name</label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Village / Street / Landmark
                </label>
                <input
                  type="text"
                  required
                  value={villageOrArea}
                  onChange={(e) => setVillageOrArea(e.target.value)}
                  placeholder="e.g. Kovvur Ward 4 Bridge"
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Incident Type
                </label>
                <select
                  value={disasterType}
                  onChange={(e) => setDisasterType(e.target.value as DisasterType)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                >
                  <option value="Flood">Flood</option>
                  <option value="Cyclone">Cyclone</option>
                  <option value="Landslide">Landslide</option>
                  <option value="Earthquake">Earthquake</option>
                  <option value="Heatwave">Heatwave</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Urgency Level
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as SeverityLevel)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                >
                  <option value="Critical">Critical (Life Safety)</option>
                  <option value="High">High</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Situation Details &amp; Assistance Needed
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe water level, blocked access, or number of residents needing evacuation..."
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>

            {reportNotice && (
              <p className="text-xs font-medium text-[#15803D]">{reportNotice}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors"
            >
              Submit Emergency Report
            </button>
          </form>
        </div>

        {/* Citizen & Institutional Donation Form */}
        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#2563EB]" /> Relief Fund &amp; Supply Pledge
          </h2>
          <form onSubmit={handleDonationSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">Donor Name</label>
                <input
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">Donor Type</label>
                <select
                  value={donorType}
                  onChange={(e) =>
                    setDonorType(e.target.value as 'Individual' | 'Corporate' | 'Foundation')
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                >
                  <option value="Individual">Individual</option>
                  <option value="Corporate">Corporate</option>
                  <option value="Foundation">Foundation</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Contribution Type
                </label>
                <select
                  value={contributionType}
                  onChange={(e) =>
                    setContributionType(e.target.value as 'Monetary Fund' | 'Supply Kit')
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                >
                  <option value="Monetary Fund">Monetary Fund</option>
                  <option value="Supply Kit">Supply Kit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Amount / Value (USD)
                </label>
                <input
                  type="number"
                  min="10"
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
            </div>

            {contributionType === 'Supply Kit' && (
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Supply Items Description
                </label>
                <input
                  type="text"
                  required
                  value={supplyDescription}
                  onChange={(e) => setSupplyDescription(e.target.value)}
                  placeholder="e.g. 500 Blankets & 100 Water Filters"
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Target Relief Allocation
              </label>
              <select
                value={targetFund}
                onChange={(e) => setTargetFund(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                <option value="East Godavari Rescue Boats & Fuel">
                  East Godavari Rescue Boats &amp; Fuel
                </option>
                <option value="Araku Valley Medical Response">
                  Araku Valley Medical Response
                </option>
                <option value="Rajahmundry Shelter Food Reserve">
                  Rajahmundry Shelter Food Reserve
                </option>
                <option value="Visakhapatnam Temporary Camp Power">
                  Visakhapatnam Temporary Camp Power
                </option>
              </select>
            </div>

            {donationNotice && (
              <p className="text-xs font-medium text-[#15803D]">{donationNotice}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              Confirm Pledge &amp; Record Contribution
            </button>
          </form>
        </div>
      </div>

      {/* Incident Reports Feed & Public Donations Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6EEF8]">
            <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
              Submitted Citizen Incident Reports
            </h2>
          </div>
          <div className="divide-y divide-[#E6EEF8]">
            {citizenReports.map((rep) => (
              <div key={rep.id} className="p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0B1F3A]">
                    {rep.villageOrArea} · {rep.disasterType}
                  </span>
                  <StatusText status={rep.status} />
                </div>
                <p className="text-[#334E68] leading-relaxed">{rep.description}</p>
                <div className="flex items-center justify-between text-[11px] text-[#5B7290]">
                  <span>
                    Reported by {rep.reporterName} · {rep.submittedAt}
                  </span>
                  {canVerifyReports && (
                    <select
                      aria-label="Update incident status"
                      value={rep.status}
                      onChange={(e) =>
                        updateCitizenReportStatus(
                          rep.id,
                          e.target.value as typeof rep.status
                        )
                      }
                      className="px-2 py-1 text-[11px] bg-[#F4F8FC] border border-[#DCE6F2] rounded text-[#0B1F3A]"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Verified">Verified</option>
                      <option value="Response Dispatched">Response Dispatched</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6EEF8]">
            <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
              Transparent Donations &amp; Fund Ledger
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                  <th className="py-2.5 px-4">Donor</th>
                  <th className="py-2.5 px-3">Target Fund</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EEF8] text-xs">
                {donations.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F8FBFF]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0B1F3A]">{d.donorName}</div>
                      <div className="text-[11px] text-[#5B7290]">
                        {d.donorType} · {d.contributionType}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#334E68]">
                      {d.allocatedFundTarget}
                      {d.supplyDescription && (
                        <span className="block text-[11px] text-[#5B7290]">
                          {d.supplyDescription}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                      ${d.amountUsd.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <StatusText status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
