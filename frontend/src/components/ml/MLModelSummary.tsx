import React, {
    useEffect,
    useState,
  } from 'react';
  
  import {
    BrainCircuit,
    CheckCircle2,
    AlertTriangle,
    RefreshCw,
    Loader2,
    ArrowRight,
  } from 'lucide-react';
  
  import { mlService } from '../../services/mlService';
  
  import type {
    MLModelStatus,
  } from '../../types/ml';
  
  
  // ==================================================
  // 1. Component properties
  // ==================================================
  
  interface MLModelSummaryProps {
    ownerId: string;
    onOpenAnalysis: () => void;
  }
  
  
  // ==================================================
  // 2. Formatting helper
  // ==================================================
  
  const formatNumber = (value: number) =>
    value.toLocaleString('en-IN');
  
  
  // ==================================================
  // 3. Dashboard ML summary
  // ==================================================
  
  export const MLModelSummary: React.FC<
    MLModelSummaryProps
  > = ({
    ownerId,
    onOpenAnalysis,
  }) => {
  
    const [status, setStatus] =
      useState<MLModelStatus | null>(null);
  
    const [statusOwner, setStatusOwner] =
      useState<string | null>(null);
  
    const [loading, setLoading] =
      useState(true);
  
    const [error, setError] =
      useState<string | null>(null);
  
    const [refreshVersion, setRefreshVersion] =
      useState(0);
  
  
    // ------------------------------------------------
    // Retrieve authenticated model status
    // ------------------------------------------------
  
    useEffect(() => {
  
      const controller = new AbortController();
  
      setStatus(null);
      setStatusOwner(null);
      setLoading(true);
      setError(null);
  
      async function loadStatus() {
  
        try {
  
          const response =
            await mlService.getStatus(
              controller.signal
            );
  
          if (controller.signal.aborted) {
            return;
          }
  
          setStatus(response);
          setStatusOwner(ownerId);
  
        } catch (requestError) {
  
          if (controller.signal.aborted) {
            return;
          }
  
          setStatus(null);
          setStatusOwner(null);
  
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to retrieve ML model status.'
          );
  
        } finally {
  
          if (!controller.signal.aborted) {
            setLoading(false);
          }
  
        }
  
      }
  
      void loadStatus();
  
      return () => {
  
        controller.abort();
  
      };
  
    }, [ownerId, refreshVersion]);
  
  
    // ------------------------------------------------
    // Prevent previous-user data display
    // ------------------------------------------------
  
    const activeStatus =
      statusOwner === ownerId
        ? status
        : null;
  
  
    // ------------------------------------------------
    // Refresh model status
    // ------------------------------------------------
  
    function refreshStatus() {
  
      setStatus(null);
      setStatusOwner(null);
      setError(null);
      setLoading(true);
  
      setRefreshVersion(previous => previous + 1);
  
    }
  
  
    // ------------------------------------------------
    // Model summary statistics
    // ------------------------------------------------
  
    const summaryItems = activeStatus
      ? [
  
          {
            label: 'Algorithm',
            value: activeStatus.algorithm,
          },
  
          {
            label: 'Training Records',
            value: formatNumber(
              activeStatus.training_records
            ),
          },
  
          {
            label: 'Training Countries',
            value: formatNumber(
              activeStatus.training_countries
            ),
          },
  
          {
            label: 'Disaster Categories',
            value: formatNumber(
              activeStatus.supported_disasters
            ),
          },
  
        ]
      : [];
  
  
    // ------------------------------------------------
    // Dashboard interface
    // ------------------------------------------------
  
    return (
  
      <section
        aria-label="Machine learning research summary"
        className="rounded-xl border
        border-[#DCE6F2] bg-white p-5 space-y-4"
      >
  
        {/* Header */}
  
        <div className="flex flex-wrap
          items-start justify-between gap-3">
  
          <div className="flex items-start gap-3">
  
            <div className="rounded-xl
              bg-blue-50 p-3">
  
              <BrainCircuit className="w-6 h-6
                text-blue-700" />
  
            </div>
  
            <div>
  
              <h2 className="text-base font-bold
                text-[#0B1F3A]">
  
                Machine Learning Research Module
  
              </h2>
  
              <p className="mt-1 text-xs
                text-[#71839B]">
  
                Historical Disaster Injury
                Impact Estimation
  
              </p>
  
            </div>
  
          </div>
  
          <span className="rounded-lg bg-amber-50
            px-3 py-1.5 text-xs font-semibold
            text-amber-700">
  
            Experimental
  
          </span>
  
        </div>
  
  
        {/* Loading state */}
  
        {loading && (
  
          <div
            role="status"
            className="flex items-center gap-3
            rounded-xl bg-[#F4F8FC] p-4"
          >
  
            <Loader2 className="w-4 h-4
              animate-spin text-blue-700" />
  
            <span className="text-xs
              text-[#5B7290]">
  
              Checking ML model availability...
  
            </span>
  
          </div>
  
        )}
  
  
        {/* Error state */}
  
        {!loading && error && (
  
          <div
            role="alert"
            className="rounded-xl border
            border-red-200 bg-red-50 p-4"
          >
  
            <p className="text-sm font-semibold
              text-red-700">
  
              ML Status Unavailable
  
            </p>
  
            <p className="mt-2 text-xs
              text-red-700">
  
              {error}
  
            </p>
  
            <button
              type="button"
              onClick={refreshStatus}
              className="mt-3 inline-flex
              items-center gap-2 rounded-lg
              border border-red-200 bg-white
              px-3 py-2 text-xs font-semibold
              text-red-700"
            >
  
              <RefreshCw className="w-4 h-4" />
  
              Retry
  
            </button>
  
          </div>
  
        )}
  
  
        {/* Validated model status */}
  
        {!loading && activeStatus && (
  
          <>
  
            <div className="flex flex-wrap
              items-center justify-between gap-3">
  
              <div className="flex items-center
                gap-2">
  
                <CheckCircle2 className="w-4 h-4
                  text-emerald-600" />
  
                <span className="text-xs
                  font-semibold text-emerald-700">
  
                  Model Available
  
                </span>
  
              </div>
  
              <button
                type="button"
                onClick={refreshStatus}
                className="inline-flex items-center
                gap-2 text-xs font-semibold
                text-blue-700 hover:text-blue-900"
              >
  
                <RefreshCw className="w-4 h-4" />
  
                Refresh Status
  
              </button>
  
            </div>
  
  
            {/* Summary cards */}
  
            <div className="grid grid-cols-2
              xl:grid-cols-4 gap-3">
  
              {summaryItems.map(item => (
  
                <div
                  key={item.label}
                  className="rounded-xl border
                  border-[#DCE6F2]
                  bg-[#F4F8FC] p-3"
                >
  
                  <p className="text-xs
                    text-[#71839B]">
  
                    {item.label}
  
                  </p>
  
                  <p className="mt-2 text-sm
                    font-bold text-[#0B1F3A]">
  
                    {item.value}
  
                  </p>
  
                </div>
  
              ))}
  
            </div>
  
  
            {/* Model information */}
  
            <div className="flex flex-wrap
              gap-x-4 gap-y-2 text-xs
              text-[#71839B]">
  
              <span>
  
                Dataset: {activeStatus.dataset_source}
  
              </span>
  
              <span>
  
                Level: {activeStatus.reporting_level}
  
              </span>
  
              <span>
  
                Independent test R²:{' '}
  
                {activeStatus.test_R2.toFixed(4)}
  
              </span>
  
            </div>
  
          </>
  
        )}
  
  
        {/* Permanent experimental notice */}
  
        <div className="rounded-xl border
          border-amber-200 bg-amber-50 p-3">
  
          <div className="flex items-start gap-3">
  
            <AlertTriangle className="w-4 h-4
              shrink-0 text-amber-700" />
  
            <div>
  
              <p className="text-xs font-bold
                text-amber-800">
  
                Research Use Only
  
              </p>
  
              <p className="mt-1 text-xs
                leading-relaxed text-amber-800">
  
                Independent test performance
                indicates weak generalization.
                Historical ML estimates are not
                approved for operational severity
                assessment, medical planning or
                resource allocation.
  
              </p>
  
            </div>
  
          </div>
  
        </div>
  
  
        {/* Navigate to existing monitoring page */}
  
        <button
          type="button"
          onClick={onOpenAnalysis}
          className="inline-flex items-center
          justify-center gap-2 rounded-lg
          bg-[#0B1F3A] px-4 py-3
          text-xs font-semibold text-white
          hover:bg-[#17365D]"
        >
  
          Open Historical ML Analysis
  
          <ArrowRight className="w-4 h-4" />
  
        </button>
  
      </section>
  
    );
  
  };