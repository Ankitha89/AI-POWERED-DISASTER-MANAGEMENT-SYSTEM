import React, { useRef, useState } from 'react';

import {
  MapPin,
  Plus,
  X,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

import type {
  LiveDisasterData,
} from '../../services/dataMapper';

import type {
  SupabaseVillage,
} from '../../types/supabase';

import {
  createAffectedVillage,
} from '../../services/villageService';


interface VillageRegistrationFormProps {

  disasters: LiveDisasterData['disasters'];

  onClose: () => void;

  onSuccess: (village: SupabaseVillage) => void;

}


export const VillageRegistrationForm:
  React.FC<VillageRegistrationFormProps> = ({
    disasters,
    onClose,
    onSuccess,
  }) => {


  const [disasterId, setDisasterId] = useState('');

  const [villageName, setVillageName] = useState('');

  const [district, setDistrict] = useState('');

  const [population, setPopulation] = useState('');

  const [latitude, setLatitude] = useState('');

  const [longitude, setLongitude] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] =
    useState<string | null>(null);


  const submitLock = useRef(false);


  const activeDisasters = disasters.filter(
    disaster => disaster.status === 'active'
  );


  function optionalNumber(
    value: string
  ): number | null {

    return value.trim() === ''
      ? null
      : Number(value);

  }


  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (submitLock.current) return;

    setError(null);


    if (
      !activeDisasters.some(
        disaster => disaster.id === disasterId
      )
    ) {

      setError('Please select an active disaster.');

      return;

    }


    submitLock.current = true;

    setSubmitting(true);


    let registeredVillage: SupabaseVillage;


    try {

      registeredVillage = await createAffectedVillage({

        disaster_id: disasterId,

        village_name: villageName,

        district,

        population: optionalNumber(population),

        latitude: optionalNumber(latitude),

        longitude: optionalNumber(longitude),

      });

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to register village.'
      );

      return;

    } finally {

      submitLock.current = false;

      setSubmitting(false);

    }


    onSuccess(registeredVillage);

  }


  return (

    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="village-registration-title"
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >


        {/* Form heading */}

        <div className="flex items-center justify-between p-5 border-b border-[#DCE6F2]">

          <div className="flex items-center gap-3">

            <div className="bg-blue-50 rounded-lg p-3">

              <MapPin className="w-6 h-6 text-blue-600" />

            </div>

            <div>

              <h2
                id="village-registration-title"
                className="font-bold text-lg text-[#0B1F3A]"
              >
                Register Affected Village
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Add basic village information
              </p>

            </div>

          </div>


          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close registration form"
            className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >

            <X className="w-5 h-5 text-slate-500" />

          </button>

        </div>


        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-5"
        >


          {/* No active disaster warning */}

          {activeDisasters.length === 0 && (

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">

              <p className="text-sm font-semibold text-amber-800">
                No active disasters available
              </p>

              <p className="text-xs text-amber-700 mt-1">
                Register an active disaster before adding villages.
              </p>

            </div>

          )}


          {/* Disaster selection */}

          <div>

            <label
              htmlFor="village-disaster"
              className="block text-sm font-medium text-[#0B1F3A] mb-2"
            >
              Associated Disaster *
            </label>

            <select
              id="village-disaster"
              required
              disabled={submitting}
              value={disasterId}
              onChange={e => setDisasterId(e.target.value)}
              className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm"
            >

              <option value="">
                Select an active disaster
              </option>

              {activeDisasters.map(disaster => (

                <option
                  key={disaster.id}
                  value={disaster.id}
                >
                  {disaster.title}
                </option>

              ))}

            </select>

          </div>


          {/* Village name */}

          <div>

            <label
              htmlFor="village-name"
              className="block text-sm font-medium text-[#0B1F3A] mb-2"
            >
              Village Name *
            </label>

            <input
              id="village-name"
              type="text"
              required
              maxLength={150}
              disabled={submitting}
              value={villageName}
              onChange={e => setVillageName(e.target.value)}
              placeholder="Enter village name"
              className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm"
            />

          </div>


          {/* District and population */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>

              <label
                htmlFor="village-district"
                className="block text-sm font-medium text-[#0B1F3A] mb-2"
              >
                District
              </label>

              <input
                id="village-district"
                type="text"
                maxLength={150}
                disabled={submitting}
                value={district}
                onChange={e => setDistrict(e.target.value)}
                placeholder="Enter district"
                className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm"
              />

            </div>


            <div>

              <label
                htmlFor="village-population"
                className="block text-sm font-medium text-[#0B1F3A] mb-2"
              >
                Total Population
              </label>

              <input
                id="village-population"
                type="number"
                min="0"
                max="2147483647"
                step="1"
                disabled={submitting}
                value={population}
                onChange={e => setPopulation(e.target.value)}
                placeholder="Enter population"
                className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm"
              />

              <p className="text-xs text-slate-500 mt-1">
                Leave empty if unknown.
              </p>

            </div>

          </div>


          {/* Geographical coordinates */}

          <section className="bg-slate-50 rounded-lg p-4">

            <h3 className="text-sm font-semibold text-[#0B1F3A] mb-3">
              Geographical Coordinates
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <div>

                <label
                  htmlFor="village-latitude"
                  className="block text-xs font-medium text-slate-600 mb-2"
                >
                  Latitude
                </label>

                <input
                  id="village-latitude"
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  disabled={submitting}
                  value={latitude}
                  onChange={e => setLatitude(e.target.value)}
                  placeholder="Enter latitude"
                  className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm"
                />

              </div>


              <div>

                <label
                  htmlFor="village-longitude"
                  className="block text-xs font-medium text-slate-600 mb-2"
                >
                  Longitude
                </label>

                <input
                  id="village-longitude"
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  disabled={submitting}
                  value={longitude}
                  onChange={e => setLongitude(e.target.value)}
                  placeholder="Enter longitude"
                  className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2.5 text-sm"
                />

              </div>

            </div>

            <p className="text-xs text-slate-500 mt-3">
              Enter both coordinates or leave both empty.
              Coordinates are used for GIS visualization
              and environmental monitoring.
            </p>

          </section>


          {/* Protected assessment information */}

          <section className="bg-blue-50 border border-blue-100 rounded-lg p-4">

            <div className="flex items-center gap-2">

              <ShieldCheck className="w-5 h-5 text-blue-700" />

              <h3 className="text-sm font-semibold text-blue-800">
                Protected Assessment Fields
              </h3>

            </div>

            <p className="text-xs text-blue-700 leading-relaxed mt-2">

              Affected population, injured people,
              infrastructure damage, hazard intensity
              and severity will remain unavailable until
              a ground report is submitted and approved
              by the Government.

            </p>

          </section>


          {/* Error message */}

          {error && (

            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-2"
            >

              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />

              <p className="text-sm text-red-700">
                {error}
              </p>

            </div>

          )}


          {/* Form actions */}

          <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-[#DCE6F2]">

            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-5 py-2.5 border border-[#DCE6F2] rounded-lg text-sm font-semibold text-slate-600 disabled:opacity-50"
            >
              Cancel
            </button>


            <button
              type="submit"
              disabled={
                submitting ||
                activeDisasters.length === 0
              }
              className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
            >

              {submitting ? (

                <>

                  <RefreshCw className="w-4 h-4 animate-spin" />

                  Registering Village...

                </>

              ) : (

                <>

                  <Plus className="w-4 h-4" />

                  Register Village

                </>

              )}

            </button>

          </div>

        </form>

      </section>

    </div>

  );

};