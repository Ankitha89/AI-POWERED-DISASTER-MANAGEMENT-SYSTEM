import React from 'react';

import {
  CloudRain,
  Waves,
  AlertTriangle,
  Clock,
  MapPin,
} from 'lucide-react';

import type {
  VillageMonitoringResult,
} from '../../types/monitoring';


interface EnvironmentalMonitoringResultsProps {
  results: VillageMonitoringResult[];
}


function formatReading(
  value: number | null,
  unit: string
): string {

  if (value === null) {
    return 'Unavailable';
  }

  return `${value.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })} ${unit}`;

}


function getRiskStyle(risk: string | null): string {

  switch (risk?.toLowerCase()) {

    case 'low':
      return 'bg-green-50 text-green-700';

    case 'moderate':
    case 'medium':
      return 'bg-yellow-50 text-yellow-700';

    case 'high':
      return 'bg-orange-50 text-orange-700';

    case 'critical':
    case 'very high':
      return 'bg-red-50 text-red-700';

    default:
      return 'bg-slate-100 text-slate-600';

  }

}


export const EnvironmentalMonitoringResults:
  React.FC<EnvironmentalMonitoringResultsProps> =
  ({ results }) => {

  return (

    <section className="space-y-4">

      <div>

        <h3 className="text-lg font-bold text-[#0B1F3A]">

          Village-wise Environmental Monitoring

        </h3>

        <p className="text-xs text-[#71839B] mt-1">

          Rainfall forecasts and modelled river discharge data
          retrieved from Open-Meteo.

        </p>

      </div>


      {results.length === 0 && (

        <div className="bg-slate-50 rounded-xl p-5 text-sm text-slate-600">

          No environmental monitoring results
          are available for this cycle.

        </div>

      )}


      {results.map(village => (

        <article
          key={village.village_id}
          className="border border-[#DCE6F2] rounded-xl p-5 space-y-4"
        >

          {/* Village information */}

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <MapPin className="w-5 h-5 text-blue-600" />

              <h4 className="font-bold text-[#0B1F3A]">

                {village.location}

              </h4>

            </div>

            <span className="bg-blue-50 text-blue-700 rounded-lg px-3 py-1 text-xs font-semibold">

              {village.monitoring_type} Monitoring

            </span>

          </div>


          {/* Monitoring timestamp */}

          <div className="flex items-center gap-2 text-xs text-slate-500">

            <Clock className="w-4 h-4" />

            {new Date(
              village.monitoring_time
            ).toLocaleString()}

          </div>


          {/* Rainfall and risk */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

            <div className="bg-blue-50 rounded-xl p-4">

              <div className="flex items-center gap-2 text-blue-700">

                <CloudRain className="w-5 h-5" />

                <span className="text-xs font-semibold">

                  24-Hour Rainfall Forecast

                </span>

              </div>

              <p className="text-2xl font-bold text-[#0B1F3A] mt-3">

                {formatReading(
                  village.rainfall_24h,
                  'mm'
                )}

              </p>

            </div>


            <div className={`rounded-xl p-4 ${
              getRiskStyle(village.rainfall_risk)
            }`}>

              <p className="text-xs font-semibold">

                Rainfall-Based Risk

              </p>

              <p className="text-2xl font-bold mt-3">

                {village.rainfall_risk ?? 'Unavailable'}

              </p>

            </div>

          </div>


          {/* River discharge */}

          <div className="space-y-3">

            <div className="flex items-center gap-2">

              <Waves className="w-5 h-5 text-blue-600" />

              <h5 className="font-semibold text-[#0B1F3A]">

                River Discharge History & Forecast

              </h5>

            </div>


            {village.river_discharge.length === 0 ? (

              <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-600">

                River discharge data unavailable.

              </div>

            ) : (

              <div className="overflow-x-auto border border-slate-200 rounded-lg">

                <table className="w-full text-sm">

                  <thead className="bg-slate-50 text-slate-600">

                    <tr>

                      <th className="text-left px-4 py-3">

                        Date

                      </th>

                      <th className="text-right px-4 py-3">

                        Discharge (m³/s)

                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {village.river_discharge.map(
                      (reading, index) => (

                        <tr
                          key={`${reading.date}-${index}`}
                          className="border-t border-slate-100"
                        >

                          <td className="px-4 py-3">

                            {reading.date}

                          </td>

                          <td className="px-4 py-3 text-right font-semibold">

                            {formatReading(
                              reading.discharge_m3s,
                              'm³/s'
                            )}

                          </td>

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

            )}

          </div>


          {/* Environmental monitoring warnings */}

          {village.monitoring_errors.length > 0 && (

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">

              <div className="flex items-center gap-2 text-amber-800">

                <AlertTriangle className="w-5 h-5" />

                <span className="font-semibold text-sm">

                  Monitoring Warnings

                </span>

              </div>

              <ul className="list-disc pl-6 mt-2 space-y-1 text-sm text-amber-700">

                {village.monitoring_errors.map(
                  (error, index) => (

                    <li key={index}>{error}</li>

                  )
                )}

              </ul>

            </div>

          )}

        </article>

      ))}


      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-600 leading-relaxed">

        Environmental monitoring data are preliminary
        monitoring indicators. Rainfall-based risk
        does not represent verified disaster severity.
        River discharge alone does not confirm flooding.
        Ground assessment and government verification
        are required before resource allocation.

      </div>

    </section>

  );

};