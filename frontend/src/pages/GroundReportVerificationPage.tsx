import { DataSyncStatus } from '../components/common/DataSyncStatus';
import React, {
    useEffect,
    useState,
    useMemo,
  } from 'react';
  
  import {
    ClipboardCheck,
    Clock,
    CheckCircle2,
    XCircle,
    RefreshCw,
    Search,
    AlertTriangle,
    Eye,
  } from 'lucide-react';
  
  import { useApp } from '../context/AppContext';

import { GroundReportForm } from '../components/groundReports/GroundReportForm';
import { GroundReportReview } from '../components/groundReports/GroundReportReview';
import { Plus } from 'lucide-react';
  
  import {
    getGroundReports,
  } from '../services/groundReportService';
  
  import type {
    GroundReport,
    GroundReportStatus,
  } from '../types/groundReports';
  
  type StatusFilter = 'all' | GroundReportStatus;
  
  const STATUS_STYLES: Record<
    GroundReportStatus,
    string
  > = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
  };
  
  function formatDate(value: string | null) {
    if (!value) return '—';
  
    return new Date(value).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  
  function formatNumber(value: number) {
    return value.toLocaleString('en-IN');
  }
  
  export const GroundReportVerificationPage: React.FC = () => {
  
    const {
      user,
      liveDashboardData,
      liveDashboardLoading,
      liveDashboardError,
      liveDashboardLastUpdated,
      refreshLiveDashboard,
    } = useApp();
  
    const disasters = liveDashboardData?.disasters ?? [];
    const villages = liveDashboardData?.villages ?? [];
  
    const [disasterId, setDisasterId] =
      useState('');
  
    const [statusFilter, setStatusFilter] =
      useState<StatusFilter>('all');
  
    const [search, setSearch] = useState('');

    const [showSubmission, setShowSubmission] = useState(false);
    const [submissionSuccess, setSubmissionSuccess] = useState('');
  
    const [reportData, setReportData] = useState<{
      disasterId: string;
      reports: GroundReport[];
      ownerId: string;
    } | null>(null);
  
    const [loading, setLoading] = useState(false);
  
    const [error, setError] = useState('');
  
    const [refreshKey, setRefreshKey] =
      useState(0);
  
    const [selectedReportId, setSelectedReportId] =
      useState<string | null>(null);
  
    // Select the first available active disaster.
  
    useEffect(() => {
  
      if (!liveDashboardData) return;
  
      const available = liveDashboardData.disasters;
  
      if (
        disasterId &&
        available.some((d) => d.id === disasterId)
      ) {
        return;
      }
  
      const first =
        available.find((d) => d.status === 'active') ??
        available[0];
  
      setDisasterId(first?.id ?? '');
  
    }, [liveDashboardData, disasterId]);
  
    // Synchronize reports with the dashboard.

    const ownerId =
      user?.role === 'government' ? user.id : null;

    const modalOpen =
      showSubmission || selectedReportId !== null;

    const reportSyncTime = modalOpen
      ? null
      : liveDashboardLastUpdated;

    const dashboardAvailable =
      Boolean(liveDashboardData);

    useEffect(() => {
      let cancelled = false;

      if (!ownerId || !disasterId || !dashboardAvailable) {
        setReportData(null);
        setSelectedReportId(null);
        setShowSubmission(false);
        setLoading(false);
        return;
      }

      if (modalOpen) {
        setLoading(false);
        return;
      }

      setLoading(true);

      getGroundReports(disasterId)
        .then(records => {
          if (cancelled) return;

          setReportData({
            disasterId,
            ownerId,
            reports: records,
          });

          setError('');
        })
        .catch(err => {
          if (cancelled) return;

          // Fail closed when fresh reports cannot be validated.
          setReportData(null);
          setSelectedReportId(null);

          setError(
            err instanceof Error
              ? err.message
              : 'Unable to retrieve ground reports.'
          );
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });

      return () => {
        cancelled = true;
      };

    }, [
      disasterId,
      ownerId,
      refreshKey,
      reportSyncTime,
      dashboardAvailable,
      modalOpen,
    ]);

    const hasReportData =
      dashboardAvailable &&
      ownerId !== null &&
      reportData?.ownerId === ownerId &&
      reportData?.disasterId === disasterId;

    const reports =
      hasReportData && reportData
        ? reportData.reports
        : [];

    const reportsReady =
      !loading &&
      !error &&
      hasReportData;

    const selectedDisaster = disasters.find(
      (d) => d.id === disasterId
    );
  
    const canSubmit =
      reportsReady &&
      !liveDashboardLoading &&
      !liveDashboardError &&
      selectedDisaster?.status === 'active' &&
      villages.some((v) => v.disasterId === disasterId);

    const selectedReport = reports.find(
      (r) => r.id === selectedReportId
    );
  
    const villageNames = useMemo(() => {
  
      return new Map(
        villages.map((v) => [v.id, v.name])
      );
  
    }, [villages]);
  
    const getVillageName = (id: string) =>
      villageNames.get(id) ?? 'Unknown village';
  
    const pendingCount = reports.filter(
      (r) => r.status === 'pending'
    ).length;
  
    const approvedCount = reports.filter(
      (r) => r.status === 'approved'
    ).length;
  
    const rejectedCount = reports.filter(
      (r) => r.status === 'rejected'
    ).length;
  
    const filteredReports = reports.filter((report) => {
  
      if (
        statusFilter !== 'all' &&
        report.status !== statusFilter
      ) {
        return false;
      }
  
      const query = search.trim().toLowerCase();
  
      if (!query) return true;
  
      return [
        getVillageName(report.village_id),
        report.description ?? '',
        report.id,
        report.status,
      ].some((value) =>
        value.toLowerCase().includes(query)
      );
    });
  
    const stats = [
      {
        label: 'Total Reports',
        value: reports.length,
        icon: ClipboardCheck,
        color: 'text-blue-700 bg-blue-50',
      },
      {
        label: 'Pending Review',
        value: pendingCount,
        icon: Clock,
        color: 'text-amber-700 bg-amber-50',
      },
      {
        label: 'Approved Reports',
        value: approvedCount,
        icon: CheckCircle2,
        color: 'text-emerald-700 bg-emerald-50',
      },
      {
        label: 'Rejected Reports',
        value: rejectedCount,
        icon: XCircle,
        color: 'text-red-700 bg-red-50',
      },
    ];
  
    const handleRefresh = () => {
      setReportData(null);
      setSelectedReportId(null);
      setRefreshKey((value) => value + 1);
      void refreshLiveDashboard();
    };
  
    if (user?.role !== 'government') {
      return (
        <div className="p-6 bg-white rounded-xl">
          Government authorization required.
        </div>
      );
    }
  
    return (
      <div className="space-y-6">
  
        {showSubmission && selectedDisaster && (
          <GroundReportForm
            disasterId={selectedDisaster.id}
            disasterName={selectedDisaster.title}
            villages={villages}
            onClose={() => setShowSubmission(false)}
            onSuccess={(report) => {
              setShowSubmission(false);
              setStatusFilter('pending');
              setSearch('');
              setSubmissionSuccess(
                `Ground report submitted successfully for ${getVillageName(report.village_id)}. Awaiting government verification.`
              );
              handleRefresh();
            }}
            onRefreshRequired={() => {
              setShowSubmission(false);
              setSubmissionSuccess('');
              setStatusFilter('all');
              setSearch('');
              handleRefresh();
            }}
          />
        )}

        {/* Page heading */}
  
        <div className="flex flex-wrap items-center justify-between gap-4">
  
          <div>
            <h1 className="text-2xl font-bold text-[#0B1F3A]">
              Ground Report Verification
            </h1>
  
            <p className="mt-1 text-sm text-[#4A6282]">
              Review field assessments and manage verified
              disaster information.
            </p>
          </div>
  
          <div className="flex flex-wrap items-center gap-3">

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              setSubmissionSuccess('');
              setSelectedReportId(null);
              setShowSubmission(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Submit Ground Report
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || liveDashboardLoading}
            className="flex items-center gap-2 px-4 py-2 border border-[#DCE6F2] bg-white rounded-lg text-sm font-semibold text-[#0B1F3A] disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                loading || liveDashboardLoading
                  ? 'animate-spin'
                  : ''
              }`}
            />
            Refresh
          </button>

          </div>

        </div>

        {submissionSuccess && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
          >
            <span>{submissionSuccess}</span>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setSubmissionSuccess('')}
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        )}

        <DataSyncStatus />

        {loading && hasReportData && (
          <p role="status" className="text-xs text-blue-700">
            Synchronizing ground reports...
          </p>
        )}

        {/* Disaster selection */}
  
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
  
          <label
            htmlFor="report-disaster"
            className="block text-sm font-semibold text-[#0B1F3A] mb-2"
          >
            Select Disaster
          </label>
  
          <select
            id="report-disaster"
            value={disasterId}
            onChange={(event) => {
              setReportData(null);
              setDisasterId(event.target.value);
              setShowSubmission(false);
              setSubmissionSuccess('');
              setSelectedReportId(null);
              setStatusFilter('all');
              setSearch('');
            }}
            className="w-full md:max-w-xl border border-[#DCE6F2] rounded-lg p-3 text-sm bg-white"
          >
            <option value="">
              Select a disaster
            </option>
  
            {disasters.map((disaster) => (
              <option
                key={disaster.id}
                value={disaster.id}
              >
                {disaster.title} ({disaster.status})
              </option>
            ))}
  
          </select>
  
          {selectedDisaster && (
            <p className="mt-3 text-xs text-[#4A6282]">
              Report statistics and records below belong
              to the selected disaster.
            </p>
          )}
  
        </div>
  
        {/* Statistics */}
  
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
  
          {stats.map((stat) => {
  
            const Icon = stat.icon;
  
            return (
              <div
                key={stat.label}
                className="bg-white border border-[#DCE6F2] rounded-xl p-5"
              >
  
                <div className="flex items-center justify-between">
  
                  <p className="text-sm font-medium text-[#4A6282]">
                    {stat.label}
                  </p>
  
                  <div className={`p-2 rounded-lg ${stat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
  
                </div>
  
                <p className="mt-3 text-3xl font-bold text-[#0B1F3A]">
                  {reportsReady ? stat.value : '—'}
                </p>
  
              </div>
            );
          })}
  
        </div>
  
        {/* Report register */}
  
        <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
  
          <div className="p-5 border-b border-[#DCE6F2]">
  
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Ground Report Register
            </h2>
  
            <div className="mt-4 flex flex-wrap gap-3">
  
              <div className="relative flex-1 min-w-[200px]">
  
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
  
                <input
                  type="text"
                  aria-label="Search ground reports"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search village or report..."
                  className="w-full border border-[#DCE6F2] rounded-lg py-2.5 pl-9 pr-3 text-sm"
                />
  
              </div>
  
              <select
                aria-label="Filter report status"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as StatusFilter
                  )
                }
                className="border border-[#DCE6F2] rounded-lg p-2.5 text-sm bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
  
            </div>
  
          </div>
  
          {error ? (
  
            <div className="p-6 text-sm text-red-700 bg-red-50">
              <AlertTriangle className="w-5 h-5 mb-2" />
              {error}
            </div>
  
          ) : loading && !hasReportData ? (
  
            <div className="p-10 text-center text-sm text-[#4A6282]">
              Retrieving live ground reports...
            </div>
  
          ) : !disasterId ? (
  
            <div className="p-10 text-center text-sm text-[#4A6282]">
              Select a disaster to view ground reports.
            </div>
  
          ) : !hasReportData ? (
  
            <div className="p-10 text-center text-sm text-[#4A6282]">
              Waiting for ground report data...
            </div>
  
          ) : filteredReports.length === 0 ? (
  
            <div className="p-10 text-center text-sm text-[#4A6282]">
              No matching ground reports found.
            </div>
  
          ) : (
  
            <div className="w-full min-w-0 overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Ground report verification table">
<p className="px-4 py-2 text-xs text-[#5B7290]">
              Scroll horizontally to view report status and verification actions.
            </p>
  
              <table className="w-full min-w-[1050px] text-sm text-left">
  
                <thead className="bg-[#F8FBFF] text-[#4A6282]">
  
                  <tr>
                    <th className="p-3">Village</th>
                    <th className="p-3">Affected</th>
                    <th className="p-3">Injured</th>
                    <th className="p-3">Damage / 10</th>
                    <th className="p-3">Hazard / 10</th>
                    <th className="p-3">Submitted At</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 sticky right-0 bg-[#F8FBFF] border-l border-[#DCE6F2]">
                      Actions
                    </th>
                  </tr>
  
                </thead>
  
                <tbody>
  
                  {filteredReports.map((report) => (
  
                    <tr
                      key={report.id}
                      className="border-t border-[#DCE6F2] hover:bg-slate-50"
                    >
  
                      <td className="p-3 font-semibold text-[#0B1F3A]">
                        {getVillageName(report.village_id)}
                      </td>
  
                      <td className="p-3">
                        {formatNumber(report.affected_population)}
                      </td>
  
                      <td className="p-3">
                        {formatNumber(report.injured_people)}
                      </td>
  
                      <td className="p-3">
                        {report.infrastructure_damage}
                      </td>
  
                      <td className="p-3">
                        {report.hazard_intensity}
                      </td>
  
                      <td className="p-3">
                        {formatDate(report.submitted_at)}
                      </td>
  
                      <td className="p-3">
  
                        <span className={`inline-flex px-2.5 py-1 rounded-full border text-xs font-semibold capitalize ${STATUS_STYLES[report.status]}`}>
                          {report.status}
                        </span>
  
                      </td>
  
                      <td className="p-3 sticky right-0 bg-white border-l border-[#DCE6F2]">
  
                        <button
                          type="button"
                          disabled={!reportsReady || liveDashboardLoading || !!liveDashboardError}
                          onClick={() =>
                            setSelectedReportId(report.id)
                          }
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </button>
  
                      </td>
  
                    </tr>
  
                  ))}
  
                </tbody>
  
              </table>
  
            </div>
  
          )}
  
          {reportsReady && (
            <div className="p-4 border-t border-[#DCE6F2] text-xs text-[#4A6282]">
              Showing {filteredReports.length} of {reports.length} retrieved reports.
            </div>
          )}
  
        </div>
  
        {/* Ground report review and verification */}

        {selectedReport && reportsReady && (

          <GroundReportReview
            key={selectedReport.id}
            report={selectedReport}
            villageName={getVillageName(selectedReport.village_id)}
            disasterName={
              selectedDisaster?.title || 'Unknown disaster'
            }
            disasterActive={
              selectedDisaster?.status === 'active' &&
              !liveDashboardLoading &&
              !liveDashboardError
            }
            currentVillage={
              !liveDashboardLoading && !liveDashboardError
                ? villages.find(
                    (v) =>
                      v.id === selectedReport.village_id &&
                      v.disasterId === selectedReport.disaster_id
                  ) || null
                : null
            }
            onClose={() => setSelectedReportId(null)}
            onSuccess={(result) => {

              setSelectedReportId(null);
              setSearch('');
              setStatusFilter(result.decision);

              if (result.decision === 'approved') {

                setSubmissionSuccess(
                  `Ground report approved successfully. Village assessment updated. Severity: ${result.severity} (${result.severity_score}/10).`
                );

              } else {

                setSubmissionSuccess(
                  'Ground report rejected successfully. Existing village assessment remains unchanged.'
                );

              }

              handleRefresh();

            }}
            onRefreshRequired={() => {

              setSelectedReportId(null);
              setSubmissionSuccess('');
              setSearch('');
              setStatusFilter('all');
              handleRefresh();

            }}
          />

        )}

        {/* Verification policy */}
  
        <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100">
  
          <ClipboardCheck className="w-5 h-5 text-blue-700 shrink-0" />
  
          <div>
  
            <h3 className="text-sm font-semibold text-blue-900">
              Ground Report Verification Policy
            </h3>
  
            <p className="mt-1 text-xs leading-relaxed text-blue-800">
              Only government-approved ground reports can update
              protected village assessment fields. Pending and
              rejected reports do not independently change
              village severity or resource allocation.
            </p>
  
          </div>
  
        </div>
  
      </div>
    );
  };