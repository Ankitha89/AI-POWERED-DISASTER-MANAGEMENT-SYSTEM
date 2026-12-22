import React from 'react';

import {
  ShieldCheck,
  ShieldAlert,
  Users,
  HeartPulse,
  Building2,
  Activity,
  MapPin,
  Clock,
  AlertTriangle,
} from 'lucide-react';

import type {
  VillageMonitoringResult,
} from '../../types/monitoring';


interface GroundAssessmentResultsProps {
  results: VillageMonitoringResult[];
}


function formatNumber(value: number | null): string {

  return value === null
    ? 'Unavailable'
    : value.toLocaleString('en-IN');

}


function formatScore(value: number | null): string {

  return value === null
    ? 'Unavailable'
    : `${value.toFixed(2)} / 10`;

}


function getSeverityStyle(severity: string | null): string {

  switch (severity?.toLowerCase()) {

    case 'critical':
      return 'bg-red-50 text-red-700 border-red-200';

    case 'high':
      return 'bg-orange-50 text-orange-700 border-orange-200';

    case 'moderate':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200';

    case 'low':
      return 'bg-green-50 text-green-700 border-green-200';

    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';

  }

}


export const GroundAssessmentResults:
  React.FC<GroundAssessmentResultsProps> =
  ({ results }) => {

  return (

    <section className="space-y-4">

      <div>

        <h3 className="text-lg font-bold text-[#0B1F3A]">

          Verified Ground Assessments

        </h3>

        <p className="text-xs text-[#71839B] mt-1">

          Government-approved ground reports and
          calculated disaster severity.

        </p>

      </div>


      {results.length === 0 && (

        <div className="bg-slate-50 rounded-xl p-5 text-sm text-slate-600">

          No ground assessment results are available
          for this monitoring cycle.

        </div>

      )}


      {results.map(village => (

        <article
          key={village.village_id}
          className="border border-[#DCE6F2] rounded-xl p-5 space-y-4"
        >

          {/* Village heading */}

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <MapPin className="w-5 h-5 text-blue-600" />

              <h4 className="font-bold text-[#0B1F3A]">

                {village.location}

              </h4>

            </div>

            <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${
              village.ground_report_verified
                ? 'bg-green-50 text-green-700'
                : 'bg-amber-50 text-amber-700'
            }`}>

              {village.verification_status}

            </span>

          </div>


          {/* Verified assessment */}

          {village.ground_report_verified ? (

            <>

              <div className="flex items-center gap-2 text-sm text-green-700">

                <ShieldCheck className="w-5 h-5" />

                Government-verified ground report

              </div>


              {/* Pending update warning */}

              {village.pending_update && (

                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">

                  <AlertTriangle className="w-5 h-5 shrink-0" />

                  <span>

                    A newer ground report is awaiting
                    verification. The information below
                    represents the previously approved
                    assessment.

                  </span>

                </div>

              )}


              {/* Ground assessment parameters */}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

                <div className="bg-blue-50 rounded-xl p-4">

                  <Users className="w-5 h-5 text-blue-600" />

                  <p className="text-xs text-blue-700 mt-2">

                    Affected Population

                  </p>

                  <p className="text-2xl font-bold text-[#0B1F3A] mt-2">

                    {formatNumber(
                      village.population_affected
                    )}

                  </p>

                </div>


                <div className="bg-red-50 rounded-xl p-4">

                  <HeartPulse className="w-5 h-5 text-red-600" />

                  <p className="text-xs text-red-700 mt-2">

                    Injured People

                  </p>

                  <p className="text-2xl font-bold text-[#0B1F3A] mt-2">

                    {formatNumber(
                      village.injured_people
                    )}

                  </p>

                </div>


                <div className="bg-orange-50 rounded-xl p-4">

                  <Building2 className="w-5 h-5 text-orange-600" />

                  <p className="text-xs text-orange-700 mt-2">

                    Infrastructure Damage

                  </p>

                  <p className="text-xl font-bold text-[#0B1F3A] mt-2">

                    {formatScore(
                      village.infrastructure_damage
                    )}

                  </p>

                </div>


                <div className="bg-purple-50 rounded-xl p-4">

                  <Activity className="w-5 h-5 text-purple-600" />

                  <p className="text-xs text-purple-700 mt-2">

                    Hazard Intensity

                  </p>

                  <p className="text-xl font-bold text-[#0B1F3A] mt-2">

                    {formatScore(
                      village.hazard_intensity
                    )}

                  </p>

                </div>

              </div>


              {/* Severity assessment */}

              <div className={`border rounded-xl p-5 ${
                getSeverityStyle(village.severity)
              }`}>

                <p className="text-xs font-semibold">

                  Verified Disaster Severity

                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 mt-2">

                  <p className="text-2xl font-bold">

                    {village.severity ?? 'Unavailable'}

                  </p>

                  <p className="text-xl font-bold">

                    {formatScore(village.severity_score)}

                  </p>

                </div>


                {village.severity_score !== null && (

                  <div className="w-full bg-white/70 rounded-full h-3 mt-4 overflow-hidden">

                    <div
                      className="h-full bg-current rounded-full"
                      style={{
                        width: `${village.severity_score * 10}%`,
                      }}
                    />

                  </div>

                )}

                <p className="text-xs mt-3">

                  Calculated using the approved affected
                  population, injuries, infrastructure
                  damage and hazard intensity.

                </p>

              </div>


              {/* Verification timestamp */}

              {village.verified_at && (

                <div className="flex items-center gap-2 text-xs text-slate-500">

                  <Clock className="w-4 h-4" />

                  Verified on: {
                    new Date(
                      village.verified_at
                    ).toLocaleString()
                  }

                </div>

              )}


              {/* Approved report reference */}

              <div className="bg-slate-50 rounded-lg p-3">

                <p className="text-xs font-semibold text-slate-600">

                  Approved Ground Report Reference

                </p>

                <p className="text-xs text-slate-500 break-all mt-1">

                  {village.approved_report_id}

                </p>

              </div>

            </>

          ) : (

            /* Unverified ground assessment */

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">

              <div className="flex items-center gap-2 text-amber-800">

                <ShieldAlert className="w-5 h-5" />

                <p className="font-semibold">

                  Ground Assessment Not Verified

                </p>

              </div>

              <p className="text-sm text-amber-700 mt-2">

                {village.verification_reason ??
                  'An approved ground report is required.'}

              </p>

              <p className="text-xs text-amber-700 mt-3">

                Verified severity and ground assessment
                values are unavailable. This location
                cannot be treated as allocation-ready
                based on this monitoring result.

              </p>

            </div>

          )}

        </article>

      ))}


      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 leading-relaxed">

        Verified disaster severity is based on approved
        ground assessments, not rainfall risk alone.
        Monitoring does not automatically calculate,
        allocate or distribute resources.

      </div>

    </section>

  );

};