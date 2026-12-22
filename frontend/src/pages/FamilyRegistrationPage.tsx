import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle2, QrCode, Search, UserPlus } from 'lucide-react';
import { StatusText } from '../components/common/StatusText';
import { useApp } from '../context/AppContext';
import { FamilyRecord } from '../types/disaster';

const DeterministicQrMatrix: React.FC<{ code: string }> = ({ code }) => {
  return (
    <QRCodeSVG
      value={code}
      size={160}
      level="H"
      bgColor="#FFFFFF"
      fgColor="#0B1F3A"
      includeMargin
    />
  );
};
   
export const FamilyRegistrationPage: React.FC = () => {
  const [isScannerOpen, setIsScannerOpen] = useState(false);
const [scanMessage, setScanMessage] = useState('');
  const { families, registerFamily, updateFamilyStatus, reliefCentres, villages } = useApp();

  const [headName, setHeadName] = useState('');
  const [phone, setPhone] = useState('');
  const [villageName, setVillageName] = useState(villages[0]?.name || '');
  const [memberCount, setMemberCount] = useState('4');
  const [vulnerableMembers, setVulnerableMembers] = useState('1');
  const [reliefCentreId, setReliefCentreId] = useState(reliefCentres[0]?.id || '');

  const [activePass, setActivePass] = useState<FamilyRecord>(families[0]);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyMessage, setVerifyMessage] = useState<{
    ok: boolean;
    text: string;
    record?: FamilyRecord;
  } | null>(null);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headName.trim() || !phone.trim()) return;
    const centre = reliefCentres.find((rc) => rc.id === reliefCentreId);
    const created = registerFamily({
      headName: headName.trim(),
      phone: phone.trim(),
      villageName,
      memberCount: Math.max(1, Number(memberCount) || 1),
      vulnerableMembers: Math.max(0, Number(vulnerableMembers) || 0),
      reliefCentreId,
      reliefCentreName: centre?.name || 'Assigned Shelter',
    });
    setActivePass(created);
    setHeadName('');
    setPhone('');
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const query = verifyInput.trim().toUpperCase();
    if (!query) return;
    const found = families.find(
      (f) => f.qrCode.toUpperCase() === query || f.headName.toUpperCase().includes(query)
    );
    if (found) {
      setActivePass(found);
      setVerifyMessage({
        ok: true,
        text: `Pass verified for ${found.headName} (${found.memberCount} members) at ${found.reliefCentreName}.`,
        record: found,
      });
    } else {
      setVerifyMessage({
        ok: false,
        text: `No registered family record found matching "${verifyInput}".`,
      });
    }
  };
  const startQrScanner = async () => {
  setIsScannerOpen(true);
  setScanMessage('');

  setTimeout(async () => {
    try {
      const scanner = new Html5Qrcode('qr-reader');

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          setScanMessage(`QR Scanned: ${decodedText}`);

          scanner.stop().catch(console.error);

          setIsScannerOpen(false);
          setVerifyInput(decodedText);
        },
        () => {}
      );
    } catch (error) {
      setScanMessage('Camera could not start. Please allow camera permission.');
      console.error(error);
    }
  }, 300);
};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
          Family Registration &amp; QR Verification
        </h1>
        <p className="mt-1 text-sm text-[#4A6282]">
          Register displaced households, issue scannable QR relief passes, and verify shelter check-ins or ration disbursement.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Registration Form */}
        <div className="lg:col-span-5 bg-white border border-[#DCE6F2] rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#1D4ED8]" /> Register Displaced Family
          </h2>
          <form onSubmit={handleRegister} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Head of Family Full Name
              </label>
              <input
                type="text"
                required
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                placeholder="e.g. Suresh Babu N."
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Mobile Number
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98480 12345"
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Origin Village
                </label>
                <select
                  value={villageName}
                  onChange={(e) => setVillageName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                >
                  {villages.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Total Members
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={memberCount}
                  onChange={(e) => setMemberCount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334E68] mb-1">
                  Elderly / Children / Medical
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={vulnerableMembers}
                  onChange={(e) => setVulnerableMembers(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334E68] mb-1">
                Assigned Relief Centre
              </label>
              <select
                value={reliefCentreId}
                onChange={(e) => setReliefCentreId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
              >
                {reliefCentres.map((rc) => (
                  <option key={rc.id} value={rc.id}>
                    {rc.name} ({rc.district})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg transition-colors"
            >
              Register &amp; Generate QR Pass
            </button>
          </form>
        </div>

        {/* QR Verification & Active Digital Pass */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DCE6F2] rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0B1F3A] font-display flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#1D4ED8]" /> QR Pass Verification Scanner
            </h2>
            <p className="mt-1 text-xs text-[#5B7290]">
              Enter or scan a family QR code (for example <span className="font-mono">NDMS-FAM-88412</span>) to confirm shelter eligibility.
            </p>
            <form onSubmit={handleVerify} className="mt-4 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5B7290] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="Enter QR ID (e.g. NDMS-FAM-88412) or Head Name..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE6F2] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap"
              >
                Verify QR Pass
              </button>
            </form>
                        <button
              type="button"
              onClick={startQrScanner}
              className="mt-3 w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg"
            >
              Scan QR Code with Camera
            </button>

            {isScannerOpen && (
              <div className="mt-4 p-3 border border-[#DCE6F2] rounded-lg">
                <p className="mb-2 text-sm font-semibold text-[#0B1F3A]">
                  Camera Scanner
                </p>
                <div id="qr-reader" className="w-full" />
              </div>
            )}

            {scanMessage && (
              <p className="mt-3 text-sm text-[#15803D]">
                {scanMessage}
              </p>
            )}

            {verifyMessage && (
              <div
                className={`mt-3 p-3 rounded-lg border text-xs ${
                  verifyMessage.ok
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                }`}
              >
                {verifyMessage.text}
              </div>
            )}
          </div>

          {activePass && (
            <div className="bg-white border border-[#DCE6F2] rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-start gap-5">
                <DeterministicQrMatrix code={activePass.qrCode} />
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1D4ED8]">
                    {activePass.qrCode}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#0B1F3A] font-display">
                    {activePass.headName}
                  </h3>
                  <p className="mt-1 text-xs text-[#4A6282]">
                    {activePass.villageName} · {activePass.memberCount} members ({activePass.vulnerableMembers} priority care)
                  </p>
                  <p className="mt-1 text-xs text-[#334E68]">
                    Assigned Shelter: <span className="font-semibold">{activePass.reliefCentreName}</span>
                  </p>
                  <div className="mt-3">
                    <StatusText status={activePass.verificationStatus} />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    updateFamilyStatus(activePass.id, 'Verified');
                    setActivePass({ ...activePass, verificationStatus: 'Verified' });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#163661] rounded-lg whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Checked-In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateFamilyStatus(activePass.id, 'Ration Issued');
                    setActivePass({ ...activePass, verificationStatus: 'Ration Issued' });
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EBF3FB] hover:bg-[#DBEAFE] rounded-lg whitespace-nowrap"
                >
                  Issue Relief Ration
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Registered Families Table */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6EEF8]">
          <h2 className="text-base font-semibold text-[#0B1F3A] font-display">
            Registered Households Ledger
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6EEF8] bg-[#F8FBFF] text-[11px] font-semibold text-[#5B7290]">
                <th className="py-3 px-4">QR Pass ID</th>
                <th className="py-3 px-3">Head of Family</th>
                <th className="py-3 px-3">Village</th>
                <th className="py-3 px-3">Assigned Centre</th>
                <th className="py-3 px-3 text-right">Members</th>
                <th className="py-3 px-3">Verification</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEF8] text-xs">
              {families.map((fam) => (
                <tr key={fam.id} className="hover:bg-[#F8FBFF]">
                  <td className="py-3.5 px-4 font-mono font-semibold text-[#1D4ED8]">
                    {fam.qrCode}
                  </td>
                  <td className="py-3.5 px-3 font-medium text-[#0B1F3A]">
                    {fam.headName}
                    <span className="block text-[11px] font-normal text-[#5B7290]">{fam.phone}</span>
                  </td>
                  <td className="py-3.5 px-3 text-[#334E68]">{fam.villageName}</td>
                  <td className="py-3.5 px-3 text-[#4A6282]">{fam.reliefCentreName}</td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                    {fam.memberCount} ({fam.vulnerableMembers} vul.)
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusText status={fam.verificationStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setActivePass(fam)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      View Pass
                    </button>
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
