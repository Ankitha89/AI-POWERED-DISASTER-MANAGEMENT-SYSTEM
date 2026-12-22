import React, { useRef, useState } from 'react';

import {
  Save,
  AlertTriangle,
  CheckCircle,
  Loader2,
} from 'lucide-react';

import { Modal } from '../common/Modal';

import {
  createDisaster,
} from '../../services/disasterService';

import type {
  RegistrationDisasterType,
} from '../../services/disasterService';

import type {
  DatabaseSeverity,
} from '../../types/supabase';


interface LogDisasterFormProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}


export const LogDisasterForm: React.FC<
  LogDisasterFormProps
> = ({
  open,
  onClose,
  onCreated,
}) => {

  // Form states

  const [name, setName] = useState('');

  const [disasterType, setDisasterType] =
    useState<RegistrationDisasterType>('Flood');

  const [location, setLocation] = useState('');

  const [severity, setSeverity] =
    useState<DatabaseSeverity | ''>('');

  const [description, setDescription] =
    useState('');


  // Request states

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [refreshWarning, setRefreshWarning] =
    useState('');

  const submitLock = useRef(false);


  // Reset form

  const resetForm = () => {

    setName('');
    setDisasterType('Flood');
    setLocation('');
    setSeverity('');
    setDescription('');
    setError('');
    setSuccess('');
    setRefreshWarning('');

  };


  // Close modal safely

  const handleClose = () => {

    if (submitLock.current) return;

    resetForm();

    onClose();

  };


  // Submit actual disaster record

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    if (submitLock.current || success) return;

    setError('');
    setRefreshWarning('');

    if (!severity) {

      setError('Please select recorded severity.');

      return;

    }

    submitLock.current = true;

    setSaving(true);

    try {

      const createdDisaster = await createDisaster({

        name,
        disaster_type: disasterType,
        location,
        severity,
        description,

      });

      setSuccess(
        `${createdDisaster.name} registered successfully.`
      );

      // Refresh actual database records

      try {

        await onCreated();

      } catch {

        setRefreshWarning(
          'Disaster saved successfully, but data refresh ' +
          'failed. Close this form and click Refresh Data.'
        );

      }

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to register disaster.'
      );

    } finally {

      submitLock.current = false;

      setSaving(false);

    }

  };


  const inputClass =
    'w-full px-3 py-2.5 text-sm ' +
    'border border-[#DCE6F2] rounded-lg ' +
    'bg-white text-[#0B1F3A] ' +
    'focus:outline-none focus:ring-2 ' +
    'focus:ring-blue-500/20 ' +
    'focus:border-blue-500 ' +
    'disabled:opacity-60';

  const labelClass =
    'block text-xs font-semibold ' +
    'text-[#334E68] mb-1.5';


  return (

    <Modal
      open={open}
      onClose={handleClose}
      title="Log New Disaster Event"
      subtitle="Register a disaster in the central database."
    >

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >

        {/* Error message */}

        {error && (

          <div
            role="alert"
            className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700"
          >

            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />

            <span>{error}</span>

          </div>

        )}


        {/* Success message */}

        {success && (

          <div
            role="status"
            className="flex items-start gap-2 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700"
          >

            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />

            <span>{success}</span>

          </div>

        )}


        {/* Refresh warning */}

        {refreshWarning && (

          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800"
          >

            {refreshWarning}

          </div>

        )}


        <fieldset
          disabled={saving || Boolean(success)}
          className="space-y-4"
        >

          {/* Disaster name */}

          <div>

            <label
              htmlFor="disaster-name"
              className={labelClass}
            >

              Event Title *

            </label>

            <input
              id="disaster-name"
              type="text"
              required
              maxLength={150}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter disaster event name"
              className={inputClass}
            />

          </div>


          {/* Disaster type and severity */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

            <div>

              <label
                htmlFor="disaster-type"
                className={labelClass}
              >

                Disaster Type *

              </label>

              <select
                id="disaster-type"
                required
                value={disasterType}
                onChange={e =>
                  setDisasterType(
                    e.target.value as RegistrationDisasterType
                  )
                }
                className={inputClass}
              >

                <option value="Flood">Flood</option>

                <option value="Cyclone">Cyclone</option>

                <option value="Landslide">Landslide</option>

                <option value="Earthquake">Earthquake</option>

                <option value="Heatwave">Heatwave</option>

              </select>

            </div>


            <div>

              <label
                htmlFor="disaster-severity"
                className={labelClass}
              >

                Recorded Severity *

              </label>

              <select
                id="disaster-severity"
                required
                value={severity}
                onChange={e =>
                  setSeverity(
                    e.target.value as DatabaseSeverity | ''
                  )
                }
                className={inputClass}
              >

                <option value="" disabled>

                  Select severity

                </option>

                <option value="low">Low</option>

                <option value="medium">Moderate</option>

                <option value="high">High</option>

                <option value="critical">Critical</option>

              </select>

            </div>

          </div>


          {/* Location */}

          <div>

            <label
              htmlFor="disaster-location"
              className={labelClass}
            >

              Location *

            </label>

            <input
              id="disaster-location"
              type="text"
              required
              maxLength={200}
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Enter affected region"
              className={inputClass}
            />

          </div>


          {/* Description */}

          <div>

            <label
              htmlFor="disaster-description"
              className={labelClass}
            >

              Description

            </label>

            <textarea
              id="disaster-description"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={e =>
                setDescription(e.target.value)
              }
              placeholder="Describe the disaster situation..."
              className={inputClass}
            />

            <p className="text-xs text-slate-500 text-right mt-1">

              {description.length}/2000

            </p>

          </div>


          {/* Initial status */}

          <div className="flex items-center justify-between bg-slate-50 border border-[#DCE6F2] rounded-lg p-3">

            <span className="text-sm text-[#526985]">

              Initial Event Status

            </span>

            <span className="text-xs font-semibold bg-green-100 text-green-700 px-3 py-1 rounded-md">

              Active

            </span>

          </div>


          {/* Important information */}

          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-[#526985] leading-relaxed">

            Recorded event severity is an initial
            administrative assessment.

            Affected population, injuries and verified
            village severity will be obtained through
            ground reports.

            Registration does not initiate resource allocation.

          </div>


          {/* Monitoring support */}

          {disasterType !== 'Flood' && (

            <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 text-xs text-amber-800">

              This disaster type can be registered.
              Automatic monitoring currently supports
              floods only.

            </div>

          )}

        </fieldset>


        {/* Form buttons */}

        <div className="flex justify-end gap-3 pt-3 border-t border-[#E6EEF8]">

          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            className="px-4 py-2.5 text-sm font-semibold text-[#526985] border border-[#DCE6F2] rounded-lg disabled:opacity-50"
          >

            {success ? 'Close' : 'Cancel'}

          </button>

          {!success && (

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B1F3A] rounded-lg disabled:opacity-50"
            >

              {saving ? (

                <Loader2 className="w-4 h-4 animate-spin" />

              ) : (

                <Save className="w-4 h-4" />

              )}

              {saving
                ? 'Saving Disaster...'
                : 'Save Disaster Event'}

            </button>

          )}

        </div>

      </form>

    </Modal>

  );

};