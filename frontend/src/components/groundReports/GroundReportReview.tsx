import React, { useRef, useState } from 'react';

import {
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ClipboardCheck,
} from 'lucide-react';

import {
  verifyGroundReport,
} from '../../services/groundReportService';

import type {
  GroundReport,
  GroundReportDecision,
  GroundReportVerificationResponse,
} from '../../types/groundReports';

interface CurrentVillage {
  id: string;
  population: number | null;
  affectedCount: number | null;
  injuredPeople: number | null;
  infrastructureDamage: number | null;
  hazardIntensity: number | null;
  severity: string | null;
  approvedReportId: string | null;
}

interface GroundReportReviewProps {
  report: GroundReport;
  villageName: string;
  disasterName: string;
  disasterActive: boolean;
  currentVillage: CurrentVillage | null;
  onClose: () => void;
  onSuccess: (
    result: GroundReportVerificationResponse
  ) => void;
  onRefreshRequired: () => void;
}

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
};

function formatValue(
  value: number | null | undefined,
  score = false
): string {

  if (value === null || value === undefined) {
    return 'Not available';
  }

  return score
    ? `${value}/10`
    : value.toLocaleString('en-IN');
}

function formatDate(value: string): string {

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

}

export const GroundReportReview: React.FC<
  GroundReportReviewProps
> = ({
  report,
  villageName,
  disasterName,
  disasterActive,
  currentVillage,
  onClose,
  onSuccess,
  onRefreshRequired,
}) => {

  const [notes, setNotes] = useState('');

  const [decision, setDecision] =
    useState<GroundReportDecision | null>(null);

  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState('');

  const [refreshRequired, setRefreshRequired] =
    useState(false);

  const operationLock = useRef(false);

  const isPending = report.status === 'pending';

  const populationExceeded =
    currentVillage?.population !== null &&
    currentVillage?.population !== undefined &&
    report.affected_population >
      currentVillage.population;

  const canApprove =
    isPending &&
    disasterActive &&
    currentVillage?.id === report.village_id &&
    !populationExceeded &&
    !processing &&
    !refreshRequired;

  const canReject =
    isPending &&
    !processing &&
    !refreshRequired;

  const currentAssessment =
    currentVillage?.approvedReportId
      ? currentVillage
      : null;

  const assessmentRows = [
    {
      label: 'Affected Population',
      current: currentAssessment?.affectedCount,
      submitted: report.affected_population,
      score: false,
    },
    {
      label: 'Injured People',
      current: currentAssessment?.injuredPeople,
      submitted: report.injured_people,
      score: false,
    },
    {
      label: 'Infrastructure Damage',
      current: currentAssessment?.infrastructureDamage,
      submitted: report.infrastructure_damage,
      score: true,
    },
    {
      label: 'Hazard Intensity',
      current: currentAssessment?.hazardIntensity,
      submitted: report.hazard_intensity,
      score: true,
    },
  ];

  const requestDecision = (
    nextDecision: GroundReportDecision
  ) => {

    setError('');

    if (nextDecision === 'approved' && !canApprove) {
      setError('This report cannot currently be approved.');
      return;
    }

    if (nextDecision === 'rejected' && !canReject) {
      return;
    }

    if (
      nextDecision === 'rejected' &&
      !notes.trim()
    ) {
      setError('A rejection reason is required.');
      return;
    }

    if (notes.trim().length > 2000) {
      setError(
        'Verification notes cannot exceed 2000 characters.'
      );
      return;
    }

    setDecision(nextDecision);

  };

  const confirmDecision = async () => {

    if (
      !decision ||
      !isPending ||
      operationLock.current ||
      refreshRequired
    ) {
      return;
    }

    if (decision === 'approved' && !canApprove) {
      setError('This report cannot currently be approved.');
      setDecision(null);
      return;
    }

    if (
      decision === 'rejected' &&
      !notes.trim()
    ) {
      setError('A rejection reason is required.');
      setDecision(null);
      return;
    }

    operationLock.current = true;

    setProcessing(true);
    setError('');

    let result: GroundReportVerificationResponse;

    try {

      result = await verifyGroundReport(
        report.id,
        decision,
        notes.trim() || undefined
      );

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to confirm report verification.'
      );

      setRefreshRequired(true);
      setDecision(null);

      return;

    } finally {

      operationLock.current = false;
      setProcessing(false);

    }

    onSuccess(result);

  };

  const closeReview = () => {

    if (operationLock.current) {
      return;
    }

    if (refreshRequired) {
      onRefreshRequired();
      return;
    }

    onClose();

  };

  return (

    <div className="fixed inset-0 z-[1000] bg-slate-950/50 flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ground-review-title"
        className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl"
      >

        {/* Header */}

        <div className="p-5 border-b border-[#DCE6F2] flex items-center justify-between">

          <div className="flex items-center gap-3">

            <div className="p-3 rounded-lg bg-blue-50 text-blue-700">
              <ClipboardCheck className="w-6 h-6" />
            </div>

            <div>

              <h2
                id="ground-review-title"
                className="text-lg font-bold text-[#0B1F3A]"
              >
                Ground Report Review
              </h2>

              <p className="text-xs text-[#4A6282] mt-1">
                Review and verify field assessments.
              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close report review"
            disabled={processing}
            onClick={closeReview}
            className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>

        </div>

        <div className="p-5 space-y-5">

          {/* Report information */}

          <div className="flex flex-wrap items-start justify-between gap-3">

            <div>

              <h3 className="text-lg font-semibold text-[#0B1F3A]">
                {villageName}
              </h3>

              <p className="text-sm text-[#4A6282] mt-1">
                {disasterName}
              </p>

              <p className="text-xs text-[#4A6282] mt-2">
                Registered population:{' '}
                {formatValue(currentVillage?.population)}
              </p>

            </div>

            <span className={`px-3 py-1 border rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[report.status]}`}>
              {report.status}
            </span>

          </div>

          {/* Assessment comparison */}

          <div className="border border-[#DCE6F2] rounded-lg overflow-x-auto">

            <table className="w-full min-w-[450px] text-sm text-left">

              <thead className="bg-slate-50 text-[#4A6282]">

                <tr>
                  <th className="p-3">Parameter</th>
                  <th className="p-3">Stored Assessment</th>
                  <th className="p-3">Submitted Report</th>
                </tr>

              </thead>

              <tbody>

                {assessmentRows.map((row) => (

                  <tr
                    key={row.label}
                    className="border-t border-[#DCE6F2]"
                  >

                    <td className="p-3 font-medium">
                      {row.label}
                    </td>

                    <td className="p-3 text-[#4A6282]">
                      {formatValue(row.current, row.score)}
                    </td>

                    <td className="p-3 font-semibold text-[#0B1F3A]">
                      {formatValue(row.submitted, row.score)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          <p className="text-xs text-[#4A6282]">

            Stored assessment values are from the current
            dashboard snapshot. They are not independently
            reverified in this dialog.

          </p>

          {!currentAssessment && (

            <div className="p-3 bg-slate-50 rounded-lg text-sm text-[#4A6282]">
              No existing approved assessment reference
              is available for this village.
            </div>

          )}

          {/* Description */}

          <div>

            <h3 className="text-sm font-semibold">
              Field Observations
            </h3>

            <p className="mt-2 text-sm text-[#4A6282] whitespace-pre-wrap break-words">
              {report.description ||
                'No description provided.'}
            </p>

          </div>

          {/* Audit information */}

          <div className="p-4 bg-slate-50 rounded-lg text-xs text-[#4A6282] space-y-2 break-all">

            <h3 className="font-semibold text-[#0B1F3A]">
              Report Audit Information
            </h3>

            <p>Report ID: {report.id}</p>

            <p>Submitted by: {report.submitted_by}</p>

            <p>
              Submitted at: {formatDate(report.submitted_at)}
            </p>

            {report.verified_by && (
              <p>Verified by: {report.verified_by}</p>
            )}

            {report.verified_at && (
              <p>
                Verified at: {formatDate(report.verified_at)}
              </p>
            )}

          </div>

          {/* Existing verification notes */}

          {!isPending && (

            <div className="p-4 bg-slate-50 rounded-lg">

              <h3 className="text-sm font-semibold">
                Verification Notes
              </h3>

              <p className="mt-2 text-sm whitespace-pre-wrap break-words">
                {report.verification_notes ||
                  'No verification notes provided.'}
              </p>

            </div>

          )}

          {/* Pending report controls */}

          {isPending && (

            <>

              <div>

                <label
                  htmlFor="verification-notes"
                  className="block text-sm font-semibold mb-2"
                >
                  Verification Notes
                </label>

                <textarea
                  id="verification-notes"
                  rows={4}
                  maxLength={2000}
                  value={notes}
                  disabled={
                    processing ||
                    refreshRequired ||
                    decision !== null
                  }
                  onChange={(event) => {
                    setNotes(event.target.value);
                    setError('');
                  }}
                  placeholder="Enter verification observations or a mandatory rejection reason..."
                  className="w-full border border-[#DCE6F2] rounded-lg p-3 text-sm disabled:opacity-60"
                />

                <p className="mt-1 text-xs text-[#4A6282] text-right">
                  {notes.length}/2000
                </p>

              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">

                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />

                <div className="text-sm text-amber-800 space-y-2">

                  <p>
                    <strong>Approval:</strong> Updates
                    the village assessment and recalculates
                    its severity.
                  </p>

                  <p>
                    <strong>Rejection:</strong> Preserves
                    the existing village assessment.
                    A rejection reason is required.
                  </p>

                  <p>
                    Verification does not automatically
                    allocate relief resources.
                  </p>

                </div>

              </div>

              {!disasterActive && (

                <div className="p-3 bg-red-50 rounded-lg text-sm text-red-700">
                  Approval is unavailable because the
                  disaster is not active.
                </div>

              )}

              {!currentVillage && (

                <div className="p-3 bg-red-50 rounded-lg text-sm text-red-700">
                  Current village information is unavailable.
                  Refresh before approving.
                </div>

              )}

              {populationExceeded && (

                <div className="p-3 bg-red-50 rounded-lg text-sm text-red-700">
                  Reported affected population exceeds
                  the registered village population.
                  Approval is unavailable.
                </div>

              )}

            </>

          )}

          {/* Error handling */}

          {error && (

            <div
              role="alert"
              className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700"
            >

              {error}

              {refreshRequired && (

                <p className="mt-2">
                  The verification result could not be
                  confirmed. Refresh the report register
                  before attempting another operation.
                </p>

              )}

            </div>

          )}

          {/* Decision confirmation */}

          {decision && !refreshRequired && (

            <div className="p-4 border border-[#DCE6F2] bg-slate-50 rounded-lg space-y-3">

              <h3 className="font-semibold text-[#0B1F3A]">
                Confirm {
                  decision === 'approved'
                    ? 'Approval'
                    : 'Rejection'
                }
              </h3>

              <p className="text-sm text-[#4A6282]">

                {decision === 'approved'
                  ? 'This report will become the approved village assessment if all backend verification checks pass.'
                  : 'This report will be rejected without changing the approved village assessment.'}

              </p>

              <p className="text-xs text-[#4A6282]">
                A verified report cannot be verified again.
              </p>

              <div className="flex flex-wrap justify-end gap-2">

                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setDecision(null)}
                  className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
                >
                  Go Back
                </button>

                <button
                  type="button"
                  disabled={processing}
                  onClick={confirmDecision}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 ${
                    decision === 'approved'
                      ? 'bg-emerald-700'
                      : 'bg-red-600'
                  }`}
                >

                  {processing && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}

                  {processing
                    ? 'Verifying...'
                    : decision === 'approved'
                      ? 'Confirm Approval'
                      : 'Confirm Rejection'}

                </button>

              </div>

            </div>

          )}

        </div>

        {/* Footer */}

        <div className="p-5 border-t border-[#DCE6F2] flex flex-wrap justify-end gap-3">

          <button
            type="button"
            disabled={processing}
            onClick={closeReview}
            className="px-4 py-2 border border-[#DCE6F2] rounded-lg text-sm font-semibold disabled:opacity-50"
          >

            {refreshRequired
              ? 'Close & Refresh'
              : 'Close'}

          </button>

          {isPending && !decision && !refreshRequired && (

            <>

              <button
                type="button"
                disabled={!canReject}
                onClick={() => requestDecision('rejected')}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Reject Report
              </button>

              <button
                type="button"
                disabled={!canApprove}
                onClick={() => requestDecision('approved')}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Report
              </button>

            </>

          )}

        </div>

      </div>

    </div>

  );

};