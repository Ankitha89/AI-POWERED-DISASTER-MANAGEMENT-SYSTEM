import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';

import {
  ClipboardPlus,
  ClipboardList,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

import { useApp } from '../context/AppContext';

import {
  requestLiveApi,
} from '../services/liveApi';

import {
  getGroundReports,
} from '../services/groundReportService';

import {
  GroundReportForm,
} from '../components/groundReports/GroundReportForm';

import type {
  GroundReport,
  GroundReportStatus,
} from '../types/groundReports';

interface DisasterOption {
  id: string;
  name: string;
  disaster_type: string;
  location: string;
  status: string;
}

interface VillageOption {
  id: string;
  disaster_id: string;
  village_name: string;
  district: string | null;
  population: number | null;
}

interface OptionsResponse {
  status: 'success';
  data: {
    disasters: DisasterOption[];
    villages: VillageOption[];
  };
}

type ReportFilter = 'all' | GroundReportStatus;

const statusStyles: Record<GroundReportStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

export const CitizenReportingPage: React.FC = () => {
  const { user } = useApp();

  const [disasters, setDisasters] =
    useState<DisasterOption[]>([]);

  const [villages, setVillages] =
    useState<VillageOption[]>([]);

  const [disasterId, setDisasterId] = useState('');

  const [reports, setReports] =
    useState<GroundReport[]>([]);

  const [filter, setFilter] =
    useState<ReportFilter>('all');

  const [optionsLoading, setOptionsLoading] =
    useState(true);

  const [reportsLoading, setReportsLoading] =
    useState(false);

  const [optionsError, setOptionsError] = useState('');
  const [reportsError, setReportsError] = useState('');
  const [success, setSuccess] = useState('');

  const [formOpen, setFormOpen] = useState(false);

  const optionsVersion = useRef(0);
  const reportsVersion = useRef(0);

  const userId = user?.id;
  const role = user?.role;

  const loadOptions = useCallback(async () => {
    if (!userId || role !== 'citizen') return;

    const version = ++optionsVersion.current;

    setOptionsLoading(true);
    setOptionsError('');

    try {
      const response =
        await requestLiveApi<OptionsResponse>(
          '/citizen/report-options'
        );

      if (
        response.status !== 'success' ||
        !Array.isArray(response.data?.disasters) ||
        !Array.isArray(response.data?.villages)
      ) {
        throw new Error('Invalid reporting options.');
      }

      if (version !== optionsVersion.current) return;

      const activeDisasters =
        response.data.disasters.filter(
          (item) => item.status === 'active'
        );

      setDisasters(activeDisasters);
      setVillages(response.data.villages);

      setDisasterId((previous) =>
        activeDisasters.some(
          (item) => item.id === previous
        )
          ? previous
          : activeDisasters[0]?.id || ''
      );

    } catch (err) {
      if (version !== optionsVersion.current) return;

      setOptionsError(
        err instanceof Error
          ? err.message
          : 'Unable to load reporting options.'
      );

    } finally {
      if (version === optionsVersion.current) {
        setOptionsLoading(false);
      }
    }
  }, [userId, role]);

  const loadReports = useCallback(async () => {
    const version = ++reportsVersion.current;

    if (!disasterId || !userId || role !== 'citizen') {
      setReports([]);
      setReportsLoading(false);
      return;
    }

    setReportsLoading(true);
    setReportsError('');
    setReports([]);

    try {
      const result = await getGroundReports(disasterId, undefined, 'mine');

      if (version !== reportsVersion.current) return;

      if (
        result.some(
          (report) => report.submitted_by !== userId
        )
      ) {
        throw new Error(
          'Unexpected report ownership. Access blocked.'
        );
      }

      setReports(result);

    } catch (err) {
      if (version !== reportsVersion.current) return;

      setReportsError(
        err instanceof Error
          ? err.message
          : 'Unable to retrieve report history.'
      );

    } finally {
      if (version === reportsVersion.current) {
        setReportsLoading(false);
      }
    }
  }, [disasterId, userId, role]);

  useEffect(() => {
    void loadOptions();

    return () => {
      optionsVersion.current++;
    };
  }, [loadOptions]);

  useEffect(() => {
    void loadReports();

    return () => {
      reportsVersion.current++;
    };
  }, [loadReports]);

  const selectedDisaster = disasters.find(
    (item) => item.id === disasterId
  );

  const availableVillages = villages
    .filter((item) => item.disaster_id === disasterId)
    .map((item) => ({
      id: item.id,
      disasterId: item.disaster_id,
      name: item.village_name,
      district: item.district,
      population: item.population,
    }));

  const visibleReports = reports.filter(
    (report) =>
      filter === 'all' || report.status === filter
  );

  const statistics = [
    {
      label: 'My Reports',
      count: reports.length,
      Icon: ClipboardList,
      color: 'text-blue-700 bg-blue-50',
    },
    {
      label: 'Pending',
      count: reports.filter(
        (r) => r.status === 'pending'
      ).length,
      Icon: Clock,
      color: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Approved',
      count: reports.filter(
        (r) => r.status === 'approved'
      ).length,
      Icon: CheckCircle2,
      color: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Rejected',
      count: reports.filter(
        (r) => r.status === 'rejected'
      ).length,
      Icon: XCircle,
      color: 'text-red-700 bg-red-50',
    },
  ];

  const handleSuccess = (report: GroundReport) => {
    setFormOpen(false);
    setFilter('all');

    setSuccess(
      `Report ${report.id.slice(0, 8)} submitted successfully. Awaiting government verification.`
    );

    void loadReports();
  };

  if (!user || user.role !== 'citizen') {
    return (
      <p role="alert" className="p-5 text-red-700">
        Citizen access required.
      </p>
    );
  }

  return (
    <div className="space-y-6 min-w-0">

      <section className="rounded-xl bg-[#0B1F3A] text-white p-6">
        <p className="text-xs font-semibold text-blue-200">
          DISASTERLINK AI — COMMUNITY PORTAL
        </p>

        <h1 className="text-2xl font-bold mt-2 text-white" style={{ color: "#FFFFFF" }}>
          Welcome, {user.fullName}
        </h1>

        <p className="text-sm text-slate-300 mt-2">
          Submit disaster ground reports and track
          government verification.
        </p>

        <div className="flex items-center gap-2 mt-4 text-sm text-emerald-300">
          <ShieldCheck className="w-5 h-5" />
          Approved Citizen Account
        </div>
      </section>

      <section className="rounded-xl border border-[#DCE6F2] bg-white p-5">

        <h2 className="font-bold text-[#0B1F3A]">
          Select Active Disaster
        </h2>

        <div className="flex flex-wrap gap-3 mt-4">

          <select
            aria-label="Select active disaster"
            value={disasterId}
            disabled={optionsLoading || formOpen}
            onChange={(event) => {
              reportsVersion.current++;
              setReports([]);
              setReportsError('');
              setReportsLoading(true);
              setDisasterId(event.target.value);
              setSuccess('');
              setFilter('all');
            }}
            className="flex-1 min-w-0 border rounded-lg p-3 text-sm"
          >
            <option value="">
              {optionsLoading
                ? 'Loading disasters...'
                : 'Select disaster'}
            </option>

            {disasters.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.location}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={
              optionsLoading ||
              reportsLoading ||
              formOpen
            }
            onClick={() => {
              void loadOptions();
              void loadReports();
            }}
            className="flex items-center gap-2 border rounded-lg px-4 py-2 text-sm disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>

          <button
            type="button"
            disabled={
              !selectedDisaster ||
              availableVillages.length === 0 ||
              optionsLoading ||
              !!optionsError ||
              formOpen
            }
            onClick={() => {
              setSuccess('');
              setFormOpen(true);
            }}
            className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <ClipboardPlus className="w-4 h-4" />
            New Ground Report
          </button>

        </div>

        {!optionsLoading &&
          !optionsError &&
          disasters.length === 0 && (
          <p className="text-sm text-slate-500 mt-3">
            No active disasters available.
          </p>
        )}

        {selectedDisaster && (
          <p className="text-xs text-slate-500 mt-3">
            {availableVillages.length} registered
            affected villages available for reporting.
          </p>
        )}

      </section>

      {(optionsError || reportsError) && (
        <div
          role="alert"
          className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800"
        >
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            {optionsError && <p>{optionsError}</p>}
            {reportsError && <p>{reportsError}</p>}
          </div>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-sm text-emerald-800"
        >
          {success}
        </div>
      )}

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">

        {statistics.map(({ label, count, Icon, color }) => (
          <div
            key={label}
            className="bg-white border border-[#DCE6F2] rounded-xl p-4"
          >
            <div className={`inline-flex p-2 rounded-lg ${color}`}>
              <Icon className="w-5 h-5" />
            </div>

            <p className="text-sm text-slate-500 mt-3">
              {label}
            </p>

            <p className="text-2xl font-bold text-[#0B1F3A]">
              {reportsLoading || reportsError ? '—' : count}
            </p>
          </div>
        ))}

      </section>

      <section className="bg-white border border-[#DCE6F2] rounded-xl p-5">

        <div className="flex flex-wrap justify-between items-center gap-3">

          <div>
            <h2 className="font-bold text-[#0B1F3A]">
              My Ground Reports
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Report history for the selected disaster.
            </p>
          </div>

          <select
            aria-label="Filter report status"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as ReportFilter)
            }
            className="border rounded-lg p-2 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

        </div>

        {reportsLoading ? (
          <p className="p-6 text-sm text-slate-500">
            Loading your reports...
          </p>
        ) : reportsError ? (
          <p className="p-6 text-sm text-red-700">
            Report history unavailable. Please refresh.
          </p>
        ) : visibleReports.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No matching reports for this disaster.
          </p>
        ) : (
          <div className="overflow-x-auto mt-5">

            <table className="w-full min-w-[850px] text-sm text-left">

              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {[
                    'Report / Date',
                    'Village',
                    'Affected',
                    'Injured',
                    'Damage',
                    'Hazard',
                    'Status',
                    'Verification Remarks',
                  ].map((heading) => (
                    <th key={heading} className="p-3">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleReports.map((report) => (
                  <tr key={report.id} className="border-b align-top">

                    <td className="p-3">
                      <p className="font-semibold">
                        {report.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(report.submitted_at)
                          .toLocaleString('en-IN')}
                      </p>
                      {report.description && (
                        <p className="text-xs mt-2 max-w-[220px] break-words">
                          {report.description}
                        </p>
                      )}
                    </td>

                    <td className="p-3">
                      {villages.find(
                        (v) => v.id === report.village_id
                      )?.village_name || report.village_id}
                    </td>

                    <td className="p-3">
                      {report.affected_population}
                    </td>

                    <td className="p-3">
                      {report.injured_people}
                    </td>

                    <td className="p-3">
                      {report.infrastructure_damage}/10
                    </td>

                    <td className="p-3">
                      {report.hazard_intensity}/10
                    </td>

                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${statusStyles[report.status]}`}>
                        {report.status}
                      </span>
                    </td>

                    <td className="p-3 max-w-[240px] break-words">
                      {report.verification_notes ||
                        (report.status === 'pending'
                          ? 'Awaiting verification'
                          : 'No remarks')}

                      {report.verified_at && (
                        <p className="text-xs text-slate-500 mt-2">
                          {new Date(report.verified_at)
                            .toLocaleString('en-IN')}
                        </p>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </section>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <strong>Government verification required.</strong>
        <p className="mt-1">
          Submitted reports remain pending until reviewed
          by an authorized government officer.
          Village severity is updated only after approval.
        </p>
      </div>

      {formOpen && selectedDisaster && (
        <GroundReportForm
          key={selectedDisaster.id}
          disasterId={selectedDisaster.id}
          disasterName={selectedDisaster.name}
          villages={availableVillages}
          onClose={() => setFormOpen(false)}
          onSuccess={handleSuccess}
          onRefreshRequired={() => {
            setFormOpen(false);
            void loadReports();
          }}
        />
      )}

    </div>
  );
};
