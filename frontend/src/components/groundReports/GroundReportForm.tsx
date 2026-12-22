import React, { useState, useRef } from 'react';

import {
  X,
  ClipboardPlus,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

import {
  submitGroundReport,
} from '../../services/groundReportService';

import type {
  GroundReport,
} from '../../types/groundReports';

interface ReportVillage {
  id: string;
  disasterId: string | null;
  name: string;
  district: string | null;
  population: number | null;
}

interface GroundReportFormProps {
  disasterId: string;
  disasterName: string;
  villages: ReportVillage[];
  onClose: () => void;
  onSuccess: (report: GroundReport) => void;
  onRefreshRequired: () => void;
}

export const GroundReportForm: React.FC<
  GroundReportFormProps
> = ({
  disasterId,
  disasterName,
  villages,
  onClose,
  onSuccess,
  onRefreshRequired,
}) => {

  const [villageId, setVillageId] = useState('');

  const [affected, setAffected] = useState('');
  const [injured, setInjured] = useState('');
  const [damage, setDamage] = useState('');
  const [hazard, setHazard] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [refreshRequired, setRefreshRequired] =
    useState(false);

  const operationLock = useRef(false);

  const availableVillages = villages.filter(
    (village) => village.disasterId === disasterId
  );

  const selectedVillage = availableVillages.find(
    (village) => village.id === villageId
  );

  const inputClass =
    'w-full border border-[#DCE6F2] rounded-lg p-3 text-sm bg-white disabled:opacity-60';

  const labelClass =
    'block text-sm font-semibold text-[#0B1F3A] mb-2';

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    if (
      operationLock.current ||
      refreshRequired
    ) {
      return;
    }

    setError('');

    if (!selectedVillage) {
      setError('Please select a registered village.');
      return;
    }

    if (
      [affected, injured, damage, hazard].some(
        (value) => value.trim() === ''
      )
    ) {
      setError('All assessment fields are required.');
      return;
    }

    const affectedValue = Number(affected);
    const injuredValue = Number(injured);
    const damageValue = Number(damage);
    const hazardValue = Number(hazard);

    if (
      !Number.isInteger(affectedValue) ||
      affectedValue < 0 ||
      affectedValue > 2147483647
    ) {
      setError('Enter a valid affected population.');
      return;
    }

    if (
      selectedVillage.population !== null &&
      affectedValue > selectedVillage.population
    ) {
      setError(
        'Affected population cannot exceed village population.'
      );
      return;
    }

    if (
      !Number.isInteger(injuredValue) ||
      injuredValue < 0 ||
      injuredValue > affectedValue
    ) {
      setError(
        'Injured people must be between zero and affected population.'
      );
      return;
    }

    if (
      !Number.isFinite(damageValue) ||
      damageValue < 0 ||
      damageValue > 10
    ) {
      setError(
        'Infrastructure damage must be between 0 and 10.'
      );
      return;
    }

    if (
      !Number.isFinite(hazardValue) ||
      hazardValue < 0 ||
      hazardValue > 10
    ) {
      setError(
        'Hazard intensity must be between 0 and 10.'
      );
      return;
    }

    operationLock.current = true;
    setSubmitting(true);

    let report: GroundReport;

    try {

      report = await submitGroundReport(
        disasterId,
        {
          village_id: villageId,
          affected_population: affectedValue,
          injured_people: injuredValue,
          infrastructure_damage: damageValue,
          hazard_intensity: hazardValue,
          description: description.trim() || undefined,
        },
        selectedVillage.population
      );

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to confirm report submission.'
      );

      setRefreshRequired(true);
      return;

    } finally {

      operationLock.current = false;
      setSubmitting(false);

    }

    onSuccess(report);
  };

  return (

    <div className="fixed inset-0 z-[1000] bg-slate-950/50 flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ground-report-form-title"
        className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl"
      >

        {/* Header */}

        <div className="p-5 border-b border-[#DCE6F2] flex items-center justify-between">

          <div className="flex items-center gap-3">

            <div className="p-3 rounded-lg bg-blue-50 text-blue-700">
              <ClipboardPlus className="w-6 h-6" />
            </div>

            <div>

              <h2
                id="ground-report-form-title"
                className="text-lg font-bold text-[#0B1F3A]"
              >
                Submit Ground Report
              </h2>

              <p className="text-xs text-[#4A6282] mt-1">
                Record a new field assessment.
              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close submission form"
            disabled={submitting}
            onClick={
              refreshRequired
                ? onRefreshRequired
                : onClose
            }
            className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>

        </div>

        <form onSubmit={handleSubmit}>

          <div className="p-5 space-y-5">

            {/* Disaster */}

            <div>

              <label className={labelClass}>
                Selected Disaster
              </label>

              <div className="p-3 rounded-lg bg-slate-50 border border-[#DCE6F2] text-sm font-medium">
                {disasterName}
              </div>

            </div>

            {/* Village */}

            <div>

              <label
                htmlFor="ground-village"
                className={labelClass}
              >
                Affected Village *
              </label>

              <select
                id="ground-village"
                required
                value={villageId}
                disabled={submitting || refreshRequired}
                onChange={(event) => {

                  setVillageId(event.target.value);

                  setAffected('');
                  setInjured('');
                  setDamage('');
                  setHazard('');
                  setDescription('');
                  setError('');

                }}
                className={inputClass}
              >

                <option value="">
                  Select a registered village
                </option>

                {availableVillages.map((village) => (

                  <option
                    key={village.id}
                    value={village.id}
                  >
                    {village.name}
                    {village.district
                      ? ` — ${village.district}`
                      : ''}
                  </option>

                ))}

              </select>

              {availableVillages.length === 0 && (

                <p className="mt-2 text-xs text-amber-700">
                  Register an affected village before
                  submitting a ground report.
                </p>

              )}

            </div>

            {selectedVillage && (

              <div className="p-3 rounded-lg bg-blue-50 text-sm text-blue-800">

                Registered Village Population:{' '}

                <strong>
                  {selectedVillage.population === null
                    ? 'Not available'
                    : selectedVillage.population.toLocaleString('en-IN')}
                </strong>

              </div>

            )}

            {/* Assessment fields */}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <div>

                <label
                  htmlFor="ground-affected"
                  className={labelClass}
                >
                  Affected Population *
                </label>

                <input
                  id="ground-affected"
                  type="number"
                  min="0"
                  max={
                    selectedVillage?.population ??
                    2147483647
                  }
                  step="1"
                  required
                  value={affected}
                  disabled={submitting || refreshRequired}
                  onChange={(event) =>
                    setAffected(event.target.value)
                  }
                  placeholder="Enter affected population"
                  className={inputClass}
                />

              </div>

              <div>

                <label
                  htmlFor="ground-injured"
                  className={labelClass}
                >
                  Injured People *
                </label>

                <input
                  id="ground-injured"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={injured}
                  disabled={submitting || refreshRequired}
                  onChange={(event) =>
                    setInjured(event.target.value)
                  }
                  placeholder="Enter injured people"
                  className={inputClass}
                />

              </div>

              <div>

                <label
                  htmlFor="ground-damage"
                  className={labelClass}
                >
                  Infrastructure Damage (0–10) *
                </label>

                <input
                  id="ground-damage"
                  type="number"
                  min="0"
                  max="10"
                  step="any"
                  required
                  value={damage}
                  disabled={submitting || refreshRequired}
                  onChange={(event) =>
                    setDamage(event.target.value)
                  }
                  placeholder="Enter damage score"
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-[#4A6282]">
                  0 = No damage, 10 = Extreme damage
                </p>

              </div>

              <div>

                <label
                  htmlFor="ground-hazard"
                  className={labelClass}
                >
                  Hazard Intensity (0–10) *
                </label>

                <input
                  id="ground-hazard"
                  type="number"
                  min="0"
                  max="10"
                  step="any"
                  required
                  value={hazard}
                  disabled={submitting || refreshRequired}
                  onChange={(event) =>
                    setHazard(event.target.value)
                  }
                  placeholder="Enter hazard intensity"
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-[#4A6282]">
                  0 = No hazard, 10 = Extreme hazard
                </p>

              </div>

            </div>

            {/* Description */}

            <div>

              <label
                htmlFor="ground-description"
                className={labelClass}
              >
                Field Observations / Description
              </label>

              <textarea
                id="ground-description"
                rows={4}
                maxLength={2000}
                value={description}
                disabled={submitting || refreshRequired}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Describe the current disaster situation, observed damage and other relevant information..."
                className={inputClass}
              />

              <p className="mt-1 text-xs text-right text-[#4A6282]">
                {description.length}/2000
              </p>

            </div>

            {/* Verification warning */}

            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200">

              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />

              <div className="text-xs text-amber-800 leading-relaxed">

                <strong>Government verification required.</strong>

                <p className="mt-1">
                  This report will be stored as pending.
                  Existing village assessments and severity
                  will remain unchanged until approval.
                </p>

              </div>

            </div>

            {error && (

              <div
                role="alert"
                className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >

                {error}

                {refreshRequired && (

                  <p className="mt-2">
                    Submission could not be confirmed.
                    Refresh the report register and check
                    whether the report was saved before
                    submitting again.
                  </p>

                )}

              </div>

            )}

          </div>

          {/* Footer */}

          <div className="p-5 border-t border-[#DCE6F2] flex flex-wrap justify-end gap-3">

            <button
              type="button"
              disabled={submitting}
              onClick={
                refreshRequired
                  ? onRefreshRequired
                  : onClose
              }
              className="px-4 py-2 border border-[#DCE6F2] rounded-lg text-sm font-semibold disabled:opacity-50"
            >
              {refreshRequired
                ? 'Close & Refresh'
                : 'Cancel'}
            </button>

            <button
              type="submit"
              disabled={
                submitting ||
                refreshRequired ||
                !selectedVillage
              }
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >

              {submitting && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}

              {submitting
                ? 'Submitting...'
                : 'Submit Ground Report'}

            </button>

          </div>

        </form>

      </div>

    </div>

  );
};