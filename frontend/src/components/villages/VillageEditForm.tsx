import React, { useRef, useState } from 'react';

import {
  Pencil,
  X,
  Lock,
  Save,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

import type { LiveDisasterData } from '../../services/dataMapper';
import type { SupabaseVillage } from '../../types/supabase';
import type { VerifiedVillage } from '../../types/villageVerification';

import {
  updateAffectedVillage,
  getLatestVillage,
} from '../../services/villageService';

interface VillageEditFormProps {
  village: LiveDisasterData['villages'][number];
  disasterName: string;
  verifiedAssessment: VerifiedVillage | null;
  onClose: () => void;
  onSuccess: (village: SupabaseVillage) => void;
}

interface VillageDraft {
  district: string;
  population: string;
  latitude: string;
  longitude: string;
}

interface ReviewData {
  latest: SupabaseVillage;
  saved: VillageDraft;
  proposed: VillageDraft;
}

const fields: {
  key: keyof VillageDraft;
  label: string;
}[] = [
  { key: 'district', label: 'District' },
  { key: 'population', label: 'Total population' },
  { key: 'latitude', label: 'Latitude' },
  { key: 'longitude', label: 'Longitude' },
];

function optionalNumber(value: string): number | null {
  return value.trim() === '' ? null : Number(value);
}

function formatNumber(value: number | null): string {
  return value === null
    ? 'Unavailable'
    : value.toLocaleString();
}

export const VillageEditForm: React.FC<VillageEditFormProps> = ({
  village,
  disasterName,
  verifiedAssessment,
  onClose,
  onSuccess,
}) => {

  const [draft, setDraft] = useState<VillageDraft>({
    district: village.district ?? '',
    population: village.population?.toString() ?? '',
    latitude: village.coordinates?.lat.toString() ?? '',
    longitude: village.coordinates?.lng.toString() ?? '',
  });

  const baseline = useRef<VillageDraft>({ ...draft });

  const expectedVersion = useRef(village.rowVersion);

  const operationLock = useRef(false);

  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [conflict, setConflict] = useState(false);

  const [review, setReview] = useState<ReviewData | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [assessmentNeedsRefresh, setAssessmentNeedsRefresh] =
    useState(false);

  const [affectedPopulation, setAffectedPopulation] =
    useState(village.affectedCount);

  const busy = submitting || refreshing;
  const editingDisabled = busy || conflict;

  function changeField(
    field: keyof VillageDraft,
    value: string
  ) {
    setDraft(previous => ({
      ...previous,
      [field]: value,
    }));

    setNotice(null);
  }

  // Retrieve current database values without losing the draft.

  async function refreshAndReview() {

    if (operationLock.current) return;

    operationLock.current = true;

    setRefreshing(true);
    setError(null);
    setReview(null);

    try {

      const latest = await getLatestVillage(village.id);

      if (
        latest.id !== village.id ||
        latest.disaster_id !== village.disasterId ||
        latest.village_name !== village.name
      ) {
        throw new Error(
          'Village identity has changed. Close and reopen this form.'
        );
      }

      const saved: VillageDraft = {
        district: latest.district ?? '',
        population: latest.population?.toString() ?? '',
        latitude: latest.latitude?.toString() ?? '',
        longitude: latest.longitude?.toString() ?? '',
      };

      // Preserve officer changes and adopt untouched newer values.

      const proposed: VillageDraft = { ...saved };

      for (const field of ['district', 'population'] as const) {

        if (draft[field] !== baseline.current[field]) {
          proposed[field] = draft[field];
        }

      }

      // Latitude and longitude are treated as one coordinate pair.

      const coordinatesEdited =
        draft.latitude !== baseline.current.latitude ||
        draft.longitude !== baseline.current.longitude;

      if (coordinatesEdited) {
        proposed.latitude = draft.latitude;
        proposed.longitude = draft.longitude;
      }

      setReview({
        latest,
        saved,
        proposed,
      });

      setAssessmentNeedsRefresh(true);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to retrieve the latest village details.'
      );

    } finally {

      operationLock.current = false;
      setRefreshing(false);

    }
  }

  // Accept reviewed values without automatically saving.

  function acceptReview(useLatestOnly = false) {

    if (!review || operationLock.current) return;

    setDraft(
      useLatestOnly
        ? { ...review.saved }
        : { ...review.proposed }
    );

    baseline.current = { ...review.saved };

    expectedVersion.current = review.latest.row_version;

    setAffectedPopulation(
      review.latest.affected_population
    );

    setReview(null);
    setConflict(false);
    setError(null);

    setNotice(
      'Latest village data loaded. Review the form and click Save Changes when ready.'
    );
  }

  // Submit using the expected database version.

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (operationLock.current || conflict) return;

    operationLock.current = true;

    setSubmitting(true);
    setError(null);
    setNotice(null);

    let updatedVillage: SupabaseVillage;

    try {

      updatedVillage = await updateAffectedVillage(
        village.id,
        {
          village_name: village.name,
          district: draft.district,
          population: optionalNumber(draft.population),
          latitude: optionalNumber(draft.latitude),
          longitude: optionalNumber(draft.longitude),
        },
        expectedVersion.current
      );

    } catch (err) {

      const message =
        err instanceof Error
          ? err.message
          : 'Unable to update village details.';

      if (message.includes('VILLAGE_VERSION_CONFLICT')) {

        setConflict(true);
        setReview(null);
        setAssessmentNeedsRefresh(true);

        setError(
          'This village was updated by another operation while you were editing. Your changes have been preserved.'
        );

      } else {

        setError(message);

      }

      return;

    } finally {

      operationLock.current = false;
      setSubmitting(false);

    }

    onSuccess(updatedVillage);
  }

  const inputClass =
    'w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm disabled:bg-gray-100';

  return (

    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-edit-title"
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >

        {/* Header */}

        <div className="flex items-center justify-between border-b p-5">

          <div className="flex items-center gap-3">

            <Pencil className="w-5 h-5 text-blue-700" />

            <h2
              id="village-edit-title"
              className="text-lg font-bold text-[#0B1F3A]"
            >
              Edit Village Details
            </h2>

          </div>

          <button
            type="button"
            aria-label="Close village editor"
            onClick={onClose}
            disabled={busy}
          >
            <X className="w-5 h-5" />
          </button>

        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col min-h-0"
        >

          <div className="overflow-y-auto p-5 space-y-5">

            {/* Protected identity */}

            <div className="bg-[#F4F8FC] rounded-lg p-4 space-y-2">

              <div className="flex items-center gap-2 text-sm font-semibold">
                <Lock className="w-4 h-4" />
                Protected Village Identity
              </div>

              <p className="text-sm">
                Disaster: {disasterName}
              </p>

              <p className="text-sm">
                Village: {village.name}
              </p>

              <p className="text-xs text-gray-500">
                Record version: {expectedVersion.current}
              </p>

            </div>

            {/* Concurrent editing conflict */}

            {conflict && (

              <div
                role="alert"
                className="border border-amber-300 bg-amber-50 rounded-lg p-4 space-y-3"
              >

                <div className="flex items-center gap-2 font-semibold text-amber-800">

                  <AlertTriangle className="w-5 h-5" />

                  Concurrent Update Detected

                </div>

                <p className="text-sm text-amber-800">
                  A newer village record is available. Refresh
                  and review the changes before saving again.
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={refreshAndReview}
                  className="flex items-center gap-2 bg-amber-700 text-white rounded-lg px-4 py-2 text-sm disabled:opacity-50"
                >

                  <RefreshCw
                    className={`w-4 h-4 ${
                      refreshing ? 'animate-spin' : ''
                    }`}
                  />

                  {refreshing
                    ? 'Retrieving latest data...'
                    : 'Refresh & Review'}

                </button>

              </div>

            )}

            {/* Review comparison */}

            {review && (

              <div className="border border-blue-200 bg-blue-50 rounded-lg p-4 space-y-4">

                <h3 className="font-semibold text-blue-900">
                  Review Updated Village Data
                </h3>

                <p className="text-xs text-blue-800">
                  Latest database version: {review.latest.row_version}.
                  Nothing has been saved yet.
                </p>

                <div className="overflow-x-auto">

                  <table className="w-full text-xs text-left">

                    <thead>

                      <tr className="border-b border-blue-200">

                        <th className="p-2">Field</th>
                        <th className="p-2">Original</th>
                        <th className="p-2">Latest saved</th>
                        <th className="p-2">Proposed</th>

                      </tr>

                    </thead>

                    <tbody>

                      {fields.map(({ key, label }) => (

                        <tr
                          key={key}
                          className="border-b border-blue-100"
                        >

                          <td className="p-2 font-medium">
                            {label}
                          </td>

                          <td className="p-2">
                            {baseline.current[key] || 'Not set'}
                          </td>

                          <td className="p-2">
                            {review.saved[key] || 'Not set'}
                          </td>

                          <td
                            className={`p-2 font-semibold ${
                              review.proposed[key] !== review.saved[key]
                                ? 'text-amber-700'
                                : 'text-green-700'
                            }`}
                          >
                            {review.proposed[key] || 'Not set'}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

                <p className="text-xs text-gray-700">
                  Your edited fields are preserved. Fields you
                  did not edit adopt the latest database values.
                  Review any differences before saving.
                </p>

                <p className="text-xs text-gray-700">
                  Latest recorded affected population:
                  {' '}
                  {formatNumber(review.latest.affected_population)}
                </p>

                <div className="flex flex-wrap gap-2">

                  <button
                    type="button"
                    onClick={() => acceptReview(false)}
                    disabled={busy}
                    className="bg-blue-700 text-white rounded-lg px-4 py-2 text-sm"
                  >
                    Use Reviewed Values
                  </button>

                  <button
                    type="button"
                    onClick={() => acceptReview(true)}
                    disabled={busy}
                    className="border border-blue-300 bg-white text-blue-800 rounded-lg px-4 py-2 text-sm"
                  >
                    Discard My Edits & Use Latest
                  </button>

                </div>

              </div>

            )}

            {/* Editable fields */}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <label className="space-y-1">

                <span className="text-sm font-semibold">
                  District
                </span>

                <input
                  type="text"
                  maxLength={150}
                  value={draft.district}
                  disabled={editingDisabled}
                  onChange={e =>
                    changeField('district', e.target.value)
                  }
                  className={inputClass}
                />

              </label>

              <label className="space-y-1">

                <span className="text-sm font-semibold">
                  Total Population
                </span>

                <input
                  type="number"
                  min={affectedPopulation ?? 0}
                  max={2147483647}
                  step={1}
                  value={draft.population}
                  disabled={editingDisabled}
                  onChange={e =>
                    changeField('population', e.target.value)
                  }
                  className={inputClass}
                />

              </label>

              <label className="space-y-1">

                <span className="text-sm font-semibold">
                  Latitude
                </span>

                <input
                  type="number"
                  min={-90}
                  max={90}
                  step="any"
                  value={draft.latitude}
                  disabled={editingDisabled}
                  onChange={e =>
                    changeField('latitude', e.target.value)
                  }
                  className={inputClass}
                />

              </label>

              <label className="space-y-1">

                <span className="text-sm font-semibold">
                  Longitude
                </span>

                <input
                  type="number"
                  min={-180}
                  max={180}
                  step="any"
                  value={draft.longitude}
                  disabled={editingDisabled}
                  onChange={e =>
                    changeField('longitude', e.target.value)
                  }
                  className={inputClass}
                />

              </label>

            </div>

            {/* Protected assessment */}

            <div className="border border-[#DCE6F2] bg-[#F8FBFF] rounded-lg p-4 space-y-3">

              <div className="flex items-center gap-2 font-semibold text-[#0B1F3A]">

                <ShieldCheck className="w-5 h-5 text-green-700" />

                Protected Ground Assessment

              </div>

              {assessmentNeedsRefresh ? (

                <p className="text-sm text-amber-700">
                  The previous assessment may be outdated.
                  The assessment will be refreshed when you
                  return to the village records.
                </p>

              ) : verifiedAssessment ? (

                <div className="grid grid-cols-2 gap-3 text-sm">

                  <p>
                    Affected: {formatNumber(village.affectedCount)}
                  </p>

                  <p>
                    Injured: {formatNumber(village.injuredPeople)}
                  </p>

                  <p>
                    Damage: {formatNumber(village.infrastructureDamage)}
                  </p>

                  <p>
                    Hazard: {formatNumber(village.hazardIntensity)}
                  </p>

                  <p>
                    Severity: {verifiedAssessment.severity}
                  </p>

                  <p>
                    Score: {verifiedAssessment.severity_score}
                  </p>

                  {verifiedAssessment.pending_update && (
                    <p className="col-span-2 text-amber-700">
                      A newer ground report is awaiting verification.
                    </p>
                  )}

                </div>

              ) : (

                <p className="text-sm text-gray-500">
                  No verified assessment is available.
                </p>

              )}

              <p className="text-xs text-gray-500">
                Assessment fields can only be updated through
                approved ground reports.
              </p>

            </div>

            {error && (

              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg"
              >
                {error}
              </div>

            )}

            {notice && (

              <div
                role="status"
                className="bg-green-50 border border-green-200 text-green-800 text-sm p-3 rounded-lg"
              >
                {notice}
              </div>

            )}

          </div>

          {/* Footer */}

          <div className="border-t p-4 flex justify-end gap-3">

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2 border rounded-lg text-sm"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={busy || conflict}
              className="flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white rounded-lg text-sm disabled:opacity-50"
            >

              <Save className="w-4 h-4" />

              {submitting ? 'Saving...' : 'Save Changes'}

            </button>

          </div>

        </form>

      </section>

    </div>

  );
};