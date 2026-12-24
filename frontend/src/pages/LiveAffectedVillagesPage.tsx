import { PageLoadingSkeleton } from '../components/common/PageLoadingSkeleton';
import { DataSyncStatus } from '../components/common/DataSyncStatus';
import { VerifiedVillageMap } from '../components/villages/VerifiedVillageMap';
import React, { useState } from 'react';

import {
  MapPin,
  Plus,
  Pencil,
  Users,
  HeartPulse,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';

import { useApp } from '../context/AppContext';

import {
  VillageRegistrationForm,
} from '../components/villages/VillageRegistrationForm';

import {
  VillageEditForm,
} from '../components/villages/VillageEditForm';

import { StatCard } from '../components/common/StatCard';

import {
  useVillageVerification,
} from '../hooks/useVillageVerification';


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


function sumKnown(
  values: (number | null)[]
): number | null {

  if (values.some(value => value === null)) {
    return null;
  }

  return values.reduce<number>(
    (total, value) => total + (value ?? 0),
    0
  );

}


function getSeverityStyle(
  severity: string | null
): string {

  switch (severity?.toLowerCase()) {

    case 'critical':
      return 'bg-red-50 text-red-700';

    case 'high':
      return 'bg-orange-50 text-orange-700';

    case 'moderate':
      return 'bg-yellow-50 text-yellow-700';

    case 'low':
      return 'bg-green-50 text-green-700';

    default:
      return 'bg-slate-100 text-slate-600';

  }

}


function getSeverityBar(
  severity: string
): string {

  switch (severity) {

    case 'Critical':
      return 'bg-red-600';

    case 'High':
      return 'bg-orange-500';

    case 'Moderate':
      return 'bg-yellow-500';

    case 'Low':
      return 'bg-green-600';

    default:
      return 'bg-slate-400';

  }

}


export const LiveAffectedVillagesPage: React.FC = () => {

  const {
    liveDashboardData,
    liveDashboardLoading,
    liveDashboardError,
    refreshLiveDashboard,
  } = useApp();


  const [showRegistration, setShowRegistration] =
    useState(false);

  const [registrationSuccess, setRegistrationSuccess] =
    useState<string | null>(null);

  const [editingVillageId, setEditingVillageId] =
    useState<string | null>(null);

  const [search, setSearch] = useState('');

  const [disasterFilter, setDisasterFilter] =
    useState('All');

  const [severityFilter, setSeverityFilter] =
    useState('All');

  const [reportFilter, setReportFilter] =
    useState('All');


  const {
    entries,
    loading: verificationLoading,
    errors: verificationErrors,
  } = useVillageVerification(
    liveDashboardData,
    liveDashboardLoading
  );


  // Dashboard loading

  if (liveDashboardLoading && !liveDashboardData) {
    return (
      <PageLoadingSkeleton
        message="Loading affected village records..."
      />
    );
  }


  // Dashboard error

  if (liveDashboardError || !liveDashboardData) {

    return (

      <div className="bg-white border border-red-200 rounded-xl p-6">

        <AlertTriangle className="w-6 h-6 text-red-600" />

        <h2 className="font-bold text-red-700 mt-3">
          Village Records Unavailable
        </h2>

        <p className="text-sm text-slate-600 mt-2">
          {liveDashboardError ??
            'Unable to retrieve village records.'}
        </p>

        <button
          type="button"
          onClick={() => void refreshLiveDashboard()}
          className="bg-[#0B1F3A] text-white px-4 py-2 rounded-lg mt-4 text-sm"
        >
          Retry
        </button>

      </div>

    );

  }


  const villages = liveDashboardData.villages;

  const disasters = liveDashboardData.disasters;

  const editingVillage = villages.find(
    village => village.id === editingVillageId
  );

  const editingEntry = editingVillage
    ? entries.get(editingVillage.id)
    : undefined;


  // Backend-verified summary

  const verifiedVillages = villages.filter(
    village =>
      entries.get(village.id)?.status === 'verified'
  );


  const blockedVillages = villages.filter(
    village =>
      entries.get(village.id)?.status === 'blocked'
  );


  const unavailableCount =
    villages.length -
    verifiedVillages.length -
    blockedVillages.length;


  const pendingUpdates = verifiedVillages.filter(
    village =>
      entries.get(village.id)
        ?.verified?.pending_update === true
  ).length;


  const highPriorityVillages =
    verifiedVillages.filter(village => {

      const severity =
        entries.get(village.id)?.verified?.severity;

      return (
        severity === 'Critical' ||
        severity === 'High'
      );

    }).length;


  const totalAffected = sumKnown(
    villages.map(village => village.affectedCount)
  );


  const totalInjured = sumKnown(
    villages.map(village => village.injuredPeople)
  );


  // Search and filters

  const filteredVillages = villages.filter(village => {

    const query = search.trim().toLowerCase();

    const entry = entries.get(village.id);

    const verifiedSeverity =
      entry?.verified?.severity ?? null;


    const matchesSearch =
      !query ||
      village.name.toLowerCase().includes(query) ||
      (village.district ?? '')
        .toLowerCase().includes(query);


    const matchesDisaster =
      disasterFilter === 'All' ||
      village.disasterId === disasterFilter;


    const matchesSeverity =
      severityFilter === 'All' ||
      (
        severityFilter === 'Unavailable'
          ? verifiedSeverity === null
          : verifiedSeverity === severityFilter
      );


    const matchesReport =
      reportFilter === 'All' ||

      (
        reportFilter === 'Verified' &&
        entry?.status === 'verified'
      ) ||

      (
        reportFilter === 'Blocked' &&
        entry?.status === 'blocked'
      ) ||

      (
        reportFilter === 'Pending Update' &&
        entry?.verified?.pending_update === true
      ) ||

      (
        reportFilter === 'Unavailable' &&
        (
          !entry ||
          entry.status === 'unavailable'
        )
      );


    return (
      matchesSearch &&
      matchesDisaster &&
      matchesSeverity &&
      matchesReport
    );

  });


  const resetFilters = () => {

    setSearch('');
    setDisasterFilter('All');
    setSeverityFilter('All');
    setReportFilter('All');

  };


  return (

    <div className="space-y-6">


      {showRegistration && (
        <VillageRegistrationForm
          disasters={disasters}
          onClose={() => setShowRegistration(false)}
          onSuccess={village => {

            setShowRegistration(false);

            resetFilters();

            setRegistrationSuccess(
              `${village.village_name} registered successfully. Awaiting ground report verification.`
            );

            void refreshLiveDashboard();

          }}
        />
      )}

      {editingVillage && (
        <VillageEditForm
          key={editingVillage.id}
          village={editingVillage}
          disasterName={
            disasters.find(
              item => item.id === editingVillage.disasterId
            )?.title ?? 'Unavailable'
          }
          verifiedAssessment={
            editingEntry?.status === 'verified'
              ? editingEntry.verified
              : null
          }
          onClose={() => setEditingVillageId(null)}
          onSuccess={village => {

            setEditingVillageId(null);

            setRegistrationSuccess(
              `${village.village_name} updated successfully. Protected assessment fields were not edited.`
            );

            void refreshLiveDashboard();

          }}
        />
      )}

      {/* Page heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-xl font-bold text-[#0B1F3A] font-display">
            Affected Villages &amp; Severity Assessment
          </h1>

          <p className="mt-1 text-sm text-[#4A6282]">
            Community impact monitoring and
            Government-verified severity assessments.
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-3">

        <button
          type="button"
          disabled={liveDashboardLoading || !!liveDashboardError}
          onClick={() => {
            setRegistrationSuccess(null);
            setShowRegistration(true);
          }}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Register Village
        </button>

        <button
          type="button"
          onClick={() => void refreshLiveDashboard()}
          className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white rounded-lg px-4 py-2 text-sm font-semibold"
        >

          <RefreshCw className="w-4 h-4" />

          Refresh Data

        </button>

        </div>

      </div>

      <DataSyncStatus />

      {registrationSuccess && (
        <div
          role="status"
          className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between gap-3"
        >

          <div className="flex items-center gap-2">

            <ShieldCheck className="w-5 h-5 text-green-700 shrink-0" />

            <p className="text-sm text-green-700">
              {registrationSuccess}
            </p>

          </div>

          <button
            type="button"
            onClick={() => setRegistrationSuccess(null)}
            className="text-xs font-semibold text-green-700"
          >
            Dismiss
          </button>

        </div>
      )}


      {/* Summary cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          label="Registered Villages"
          value={villages.length}
          detail="All registered village records"
          icon={MapPin}
          tone="navy"
        />

        <StatCard
          label="Affected Population"
          value={formatNumber(totalAffected)}
          detail="Recorded affected residents"
          icon={Users}
          tone="sky"
        />

        <StatCard
          label="Injured People"
          value={formatNumber(totalInjured)}
          detail="Recorded injury counts"
          icon={HeartPulse}
          tone="crimson"
        />

        <StatCard
          label="High & Critical Villages"
          value={
            verificationLoading || unavailableCount > 0
              ? 'Unavailable'
              : highPriorityVillages
          }
          detail="Backend-verified severity"
          icon={AlertTriangle}
          tone="crimson"
        />

      </div>


      {/* Verification loading */}

      {verificationLoading && (

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">

          <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />

          <p className="text-sm text-blue-700">
            Retrieving backend ground report verification...
          </p>

        </div>

      )}


      {/* Verification errors */}

      {verificationErrors.length > 0 && (

        <section className="bg-red-50 border border-red-200 rounded-xl p-4">

          <div className="flex items-center gap-2">

            <AlertTriangle className="w-5 h-5 text-red-600" />

            <h2 className="font-semibold text-red-700">
              Verification Service Warning
            </h2>

          </div>

          {verificationErrors.map((error, index) => (

            <p
              key={index}
              className="text-sm text-red-700 mt-2"
            >
              {error}
            </p>

          ))}

          <button
            type="button"
            onClick={() => void refreshLiveDashboard()}
            className="mt-3 px-3 py-2 rounded-lg bg-red-700 text-white text-xs"
          >
            Retry Verification
          </button>

        </section>

      )}


      {/* Ground report summary */}

      <section className="bg-white border border-[#DCE6F2] rounded-xl p-5">

        <h2 className="font-bold text-[#0B1F3A]">
          Ground Report Verification
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-4">

          <div className="bg-green-50 rounded-lg p-4">

            <div className="flex items-center gap-2 text-green-700">

              <ShieldCheck className="w-5 h-5" />

              <span className="text-sm font-medium">
                Verified Villages
              </span>

            </div>

            <p className="text-2xl font-bold text-green-800 mt-2">
              {verificationLoading
                ? '...'
                : verifiedVillages.length}
            </p>

          </div>


          <div className="bg-amber-50 rounded-lg p-4">

            <div className="flex items-center gap-2 text-amber-700">

              <ShieldAlert className="w-5 h-5" />

              <span className="text-sm font-medium">
                Verification Blocked
              </span>

            </div>

            <p className="text-2xl font-bold text-amber-800 mt-2">
              {verificationLoading
                ? '...'
                : blockedVillages.length}
            </p>

          </div>


          <div className="bg-orange-50 rounded-lg p-4">

            <div className="flex items-center gap-2 text-orange-700">

              <AlertTriangle className="w-5 h-5" />

              <span className="text-sm font-medium">
                Pending Updates
              </span>

            </div>

            <p className="text-2xl font-bold text-orange-800 mt-2">
              {verificationLoading
                ? '...'
                : pendingUpdates}
            </p>

          </div>


          <div className="bg-slate-100 rounded-lg p-4">

            <div className="flex items-center gap-2 text-slate-700">

              <ShieldAlert className="w-5 h-5" />

              <span className="text-sm font-medium">
                Verification Unavailable
              </span>

            </div>

            <p className="text-2xl font-bold text-slate-800 mt-2">
              {verificationLoading
                ? '...'
                : unavailableCount}
            </p>

          </div>

        </div>

        <p className="text-xs text-slate-500 mt-3">
          Verification results are retrieved from the backend.
          Pending updates are a subset of verified villages.
          Resource allocation readiness is checked separately.
        </p>

      </section>


      {/* Search and filters */}

      <section className="bg-white border border-[#DCE6F2] rounded-xl p-5">

        <h2 className="font-bold text-[#0B1F3A] mb-4">
          Village Search &amp; Filters
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">

          <div>

            <label className="block text-xs font-medium text-slate-600 mb-1">
              Search Village
            </label>

            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Village or district..."
              className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2 text-sm"
            />

          </div>


          <div>

            <label className="block text-xs font-medium text-slate-600 mb-1">
              Disaster
            </label>

            <select
              value={disasterFilter}
              onChange={e => setDisasterFilter(e.target.value)}
              className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2 text-sm"
            >

              <option value="All">
                All Disasters
              </option>

              {disasters.map(disaster => (

                <option
                  key={disaster.id}
                  value={disaster.id}
                >
                  {disaster.title}
                </option>

              ))}

            </select>

          </div>


          <div>

            <label className="block text-xs font-medium text-slate-600 mb-1">
              Verified Severity
            </label>

            <select
              value={severityFilter}
              disabled={verificationLoading}
              onChange={e => setSeverityFilter(e.target.value)}
              className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2 text-sm"
            >

              <option value="All">All Severities</option>

              <option value="Critical">Critical</option>

              <option value="High">High</option>

              <option value="Moderate">Moderate</option>

              <option value="Low">Low</option>

              <option value="Unavailable">Unavailable</option>

            </select>

          </div>


          <div>

            <label className="block text-xs font-medium text-slate-600 mb-1">
              Ground Report Verification
            </label>

            <select
              value={reportFilter}
              disabled={verificationLoading}
              onChange={e => setReportFilter(e.target.value)}
              className="w-full border border-[#DCE6F2] rounded-lg px-3 py-2 text-sm"
            >

              <option value="All">All Records</option>

              <option value="Verified">Verified</option>

              <option value="Blocked">Verification Blocked</option>

              <option value="Pending Update">Pending Update</option>

              <option value="Unavailable">Unavailable</option>

            </select>

          </div>

        </div>


        <div className="flex flex-wrap items-center justify-between gap-3 mt-4">

          <p className="text-xs text-slate-600">
            Showing {filteredVillages.length} of {villages.length} villages
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 border border-[#DCE6F2] rounded-lg text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            Reset Filters
          </button>

        </div>

      </section>


      {/* Village register */}

      <section className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">

        <div className="p-5 border-b border-[#E6EEF8]">

          <h2 className="font-bold text-[#0B1F3A]">
            Affected Village Register
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Recorded village data and backend-verified
            severity assessments.
          </p>

        </div>


        {filteredVillages.length === 0 ? (

          <div className="p-8 text-center text-sm text-slate-500">

            {verificationLoading
              ? 'Verification results are loading.'
              : villages.length === 0
                ? 'No affected villages have been registered.'
                : 'No villages match the selected filters.'}

          </div>

        ) : (

          <div className="relative w-full min-w-0 overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="Affected villages assessment table">
<p className="px-4 py-2 text-xs text-[#5B7290]">
            Scroll horizontally to view all assessment columns.
          </p>

            <table className="w-full min-w-[1100px] text-left border-separate border-spacing-0">

              <thead className="bg-[#F8FBFF] text-xs text-[#5B7290]">

                <tr>

                  <th className="p-3 min-w-[150px]">Village &amp; District</th>

                  <th className="p-3 min-w-[140px]">Disaster</th>

                  <th className="p-3 text-right">Population</th>

                  <th className="p-3 text-right">Affected</th>

                  <th className="p-3 text-right">Injured</th>

                  <th className="p-3">Infrastructure Damage</th>

                  <th className="p-3">Hazard Intensity</th>

                  <th className="p-3">Verified Severity</th>

                  <th className="p-3">Severity Score</th>

                  <th className="p-3">Ground Report Status</th>

                  <th className="sticky right-0 z-20 bg-[#F8FBFF] border-l border-[#DCE6F2] p-3 min-w-[100px] text-center">Actions</th>

                </tr>

              </thead>


              <tbody className="text-xs [&>tr>td]:border-b [&>tr>td]:border-[#E6EEF8]">

                {filteredVillages.map(village => {

                  const disaster = disasters.find(
                    item => item.id === village.disasterId
                  );

                  const entry = entries.get(village.id);

                  const verified =
                    entry?.status === 'verified'
                      ? entry.verified
                      : null;


                  return (

                    <tr
                      key={village.id}
                      className="hover:bg-[#F8FBFF]"
                    >

                      <td className="p-3 min-w-[150px]">

                        <p className="font-semibold text-[#0B1F3A] break-words">
                          {village.name}
                        </p>

                        <p className="text-slate-500 mt-1">
                          {village.district ?? 'Unavailable'}
                        </p>

                      </td>


                      <td className="p-3">
                        {disaster?.title ?? 'Unavailable'}
                      </td>


                      <td className="p-3 text-right">
                        {formatNumber(village.population)}
                      </td>


                      <td className="p-3 text-right font-semibold">
                        {formatNumber(village.affectedCount)}
                      </td>


                      <td className="p-3 text-right">
                        {formatNumber(village.injuredPeople)}
                      </td>


                      <td className="p-3">
                        {formatScore(village.infrastructureDamage)}
                      </td>


                      <td className="p-3">
                        {formatScore(village.hazardIntensity)}
                      </td>


                      <td className="p-3">

                        <span className={`inline-block rounded-md px-3 py-1 font-semibold ${
                          getSeverityStyle(
                            verified?.severity ?? null
                          )
                        }`}>

                          {verificationLoading
                            ? 'Checking...'
                            : verified?.severity ?? 'Unavailable'}

                        </span>

                      </td>


                      <td className="p-3 min-w-[110px]">

                        {verified ? (

                          <div>

                            <p className="font-bold text-[#0B1F3A]">

                              {formatScore(
                                verified.severity_score
                              )}

                            </p>

                            <div className="h-2 bg-slate-200 rounded-full mt-2 overflow-hidden">

                              <div
                                className={`h-full rounded-full ${
                                  getSeverityBar(
                                    verified.severity
                                  )
                                }`}
                                style={{
                                  width: `${
                                    verified.severity_score * 10
                                  }%`,
                                }}
                              />

                            </div>

                          </div>

                        ) : (

                          <span className="text-slate-500">

                            {verificationLoading
                              ? 'Checking...'
                              : 'Unavailable'}

                          </span>

                        )}

                      </td>


                      <td className="p-3 min-w-[180px]">

                        {verificationLoading ? (

                          <span className="text-blue-600">
                            Checking verification...
                          </span>

                        ) : verified ? (

                          <div className="space-y-2">

                            <div className="flex items-center gap-1 text-green-700 font-semibold">

                              <ShieldCheck className="w-4 h-4 shrink-0" />

                              Verified Ground Report

                            </div>

                            <p className="text-slate-500">

                              Verified: {
                                new Date(
                                  verified.verified_at
                                ).toLocaleString('en-IN')
                              }

                            </p>

                            {verified.pending_update && (

                              <div className="bg-amber-50 text-amber-700 rounded-md p-2">

                                Newer ground report awaiting approval.
                                Showing last approved assessment.

                              </div>

                            )}

                          </div>

                        ) : entry?.status === 'blocked' ? (

                          <div>

                            <div className="flex items-center gap-1 text-amber-700 font-semibold">

                              <ShieldAlert className="w-4 h-4 shrink-0" />

                              Verification Blocked

                            </div>

                            <p className="text-slate-500 mt-1">
                              {entry.message}
                            </p>

                          </div>

                        ) : (

                          <div>

                            <p className="font-semibold text-slate-600">
                              Verification Unavailable
                            </p>

                            <p className="text-slate-500 mt-1">

                              {entry?.message ??
                                'Verification result unavailable.'}

                            </p>

                          </div>

                        )}

                      </td>

                      <td className="sticky right-0 z-10 bg-white border-l border-[#DCE6F2] p-3 text-center">

                        <button
                          type="button"
                          disabled={
                            verificationLoading ||
                            !village.disasterId
                          }
                          onClick={() => {

                            setRegistrationSuccess(null);

                            setEditingVillageId(village.id);

                          }}
                          aria-label={`Edit ${village.name}`}
                          className="inline-flex items-center gap-2 border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold whitespace-nowrap disabled:opacity-50"
                        >

                          <Pencil className="w-4 h-4" />

                          Edit

                        </button>

                      </td>

                    </tr>

                  );

                })}

              </tbody>

            </table>

          </div>

        )}

      </section>


      
      {/* Verified village GIS visualization */}

      <VerifiedVillageMap
        villages={filteredVillages}
        disasters={disasters}
        entries={entries}
        verificationLoading={verificationLoading}
      />

      {/* Assessment safety information */}

      <section className="bg-blue-50 border border-blue-100 rounded-xl p-5">

        <div className="flex items-center gap-2">

          <ShieldCheck className="w-5 h-5 text-blue-700" />

          <h2 className="font-semibold text-[#0B1F3A]">
            Ground Assessment Protection
          </h2>

        </div>

        <p className="text-sm text-[#526985] mt-2 leading-relaxed">

          Affected population, injuries, infrastructure damage,
          hazard intensity and severity cannot be directly
          modified through this page.

          These values must be updated through ground report
          submission and Government verification.

          Severity scores are retrieved from the backend.
          Missing or inconsistent verification results are
          displayed as unavailable.

          Ground report verification does not independently
          confirm resource allocation readiness.

        </p>

      </section>

    </div>

  );

};