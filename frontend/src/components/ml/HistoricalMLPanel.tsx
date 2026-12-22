import React, {
    useEffect,
    useRef,
    useState,
  } from 'react';
  
  import {
    BrainCircuit,
    AlertTriangle,
    CheckCircle2,
    RefreshCw,
    Loader2,
    Database,
    Info,
    RotateCcw,
  } from 'lucide-react';
  
  import { mlService } from '../../services/mlService';
  
  import { MLPredictionResults } from './MLPredictionResults';
  import { MLModelPerformance } from './MLModelPerformance';
  
  import type {
    MLDisasterType,
    MLModelStatus,
    MLModelMetadata,
    MLModelPerformance as PerformanceData,
    MLTrainingOptions,
    MLPredictionResponse,
  } from '../../types/ml';
  
  
  // ==================================================
  // 1. Component properties and state types
  // ==================================================
  
  interface HistoricalMLPanelProps {
    ownerId: string;
  }
  
  interface MLReferenceData {
    status: MLModelStatus;
    metadata: MLModelMetadata;
    performance: PerformanceData;
    options: MLTrainingOptions;
  }
  
  interface MLFormState {
    disasterType: MLDisasterType | '';
    country: string;
    affectedPopulation: string;
    month: string;
  }
  
  const initialForm: MLFormState = {
    disasterType: '',
    country: '',
    affectedPopulation: '',
    month: '',
  };
  
  const inputClassName =
    'w-full rounded-xl border border-[#DCE6F2] ' +
    'bg-white px-4 py-3 text-sm text-[#0B1F3A] ' +
    'outline-none focus:border-blue-500 ' +
    'focus:ring-2 focus:ring-blue-100 ' +
    'disabled:bg-slate-100 disabled:cursor-not-allowed';
  
  const formatNumber = (value: number) =>
    value.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    });
  
  
  // ==================================================
  // 2. Validate consistency across ML endpoints
  // ==================================================
  
  function validateReferenceConsistency(
    data: MLReferenceData
  ): void {
  
    const {
      status,
      metadata,
      performance,
      options,
    } = data;
  
    if (
      status.model_name !== metadata.model_name ||
      status.model_name !== performance.model_name ||
      status.algorithm !== metadata.algorithm ||
      status.algorithm !== performance.algorithm ||
      status.configuration !== metadata.configuration ||
      status.training_records !== metadata.training_records ||
      status.training_records !== options.training_records ||
      status.training_countries !== options.country_count ||
      status.supported_disasters !== options.disaster_types.length ||
      metadata.validation_records !== performance.validation.records ||
      metadata.test_records !== performance.test.records ||
      metadata.validation_period !== performance.validation.period ||
      metadata.test_period !== performance.test.period ||
      Math.abs(
        status.test_R2 -
        performance.test.model_metrics.R2
      ) > 0.000001
    ) {
      throw new Error(
        'ML reference responses are inconsistent. Refresh model information.'
      );
    }
  
  }
  
  
  // ==================================================
  // 3. Main historical analysis component
  // ==================================================
  
  export const HistoricalMLPanel: React.FC<
    HistoricalMLPanelProps
  > = ({ ownerId }) => {
  
    // ------------------------------------------------
    // Component state
    // ------------------------------------------------
  
    const [referenceData, setReferenceData] =
      useState<MLReferenceData | null>(null);
  
    const [referenceOwner, setReferenceOwner] =
      useState<string | null>(null);
  
    const [loading, setLoading] =
      useState(true);
  
    const [loadError, setLoadError] =
      useState<string | null>(null);
  
    const [refreshVersion, setRefreshVersion] =
      useState(0);
  
    const [form, setForm] =
      useState<MLFormState>({ ...initialForm });
  
    const [predicting, setPredicting] =
      useState(false);
  
    const [predictionError, setPredictionError] =
      useState<string | null>(null);
  
    const [result, setResult] =
      useState<MLPredictionResponse | null>(null);
  
    const predictionController =
      useRef<AbortController | null>(null);
  
    const predictionLock = useRef(false);
  
  
    // ------------------------------------------------
    // Load model reference information
    // ------------------------------------------------
  
    useEffect(() => {
  
      const controller = new AbortController();
  
      predictionController.current?.abort();
      predictionController.current = null;
      predictionLock.current = false;
  
      setReferenceData(null);
      setReferenceOwner(null);
      setResult(null);
      setPredictionError(null);
      setPredicting(false);
      setForm({ ...initialForm });
      setLoading(true);
      setLoadError(null);
  
      async function loadReferenceData() {
  
        try {
  
          const [
            status,
            metadata,
            performance,
            options,
          ] = await Promise.all([
  
            mlService.getStatus(controller.signal),
  
            mlService.getMetadata(controller.signal),
  
            mlService.getPerformance(controller.signal),
  
            mlService.getOptions(controller.signal),
  
          ]);
  
          if (controller.signal.aborted) {
            return;
          }
  
          const data: MLReferenceData = {
            status,
            metadata,
            performance,
            options,
          };
  
          validateReferenceConsistency(data);
  
          setReferenceData(data);
          setReferenceOwner(ownerId);
  
        } catch (error) {
  
          if (controller.signal.aborted) {
            return;
          }
  
          setReferenceData(null);
          setReferenceOwner(null);
  
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load ML model information.'
          );
  
          controller.abort();
          setLoading(false);
  
        } finally {
  
          if (!controller.signal.aborted) {
            setLoading(false);
          }
  
        }
  
      }
  
      void loadReferenceData();
  
      return () => {
  
        controller.abort();
  
        predictionController.current?.abort();
        predictionController.current = null;
        predictionLock.current = false;
  
      };
  
    }, [ownerId, refreshVersion]);
  
  
    // ------------------------------------------------
    // Prevent previous-user data from being displayed
    // ------------------------------------------------
  
    const activeReference =
      referenceOwner === ownerId
        ? referenceData
        : null;
  
    const options = activeReference?.options;
  
    const selectedStatistics =
      options && form.disasterType
        ? options.disaster_statistics[form.disasterType]
        : null;
  
    const matchingRecords =
      options && form.country && form.disasterType
        ? options.country_disaster_records[form.country]
            ?.[form.disasterType] ?? 0
        : null;
  
  
    // ------------------------------------------------
    // Form field updates
    // ------------------------------------------------
  
    function updateField<K extends keyof MLFormState>(
      field: K,
      value: MLFormState[K]
    ) {
  
      if (predictionLock.current) {
        return;
      }
  
      setForm(previous => ({
        ...previous,
        [field]: value,
      }));
  
      setResult(null);
      setPredictionError(null);
  
    }
  
  
    // ------------------------------------------------
    // Reset historical analysis
    // ------------------------------------------------
  
    function resetForm() {
  
      predictionController.current?.abort();
      predictionController.current = null;
      predictionLock.current = false;
  
      setForm({ ...initialForm });
      setResult(null);
      setPredictionError(null);
      setPredicting(false);
  
    }
  
  
    // ------------------------------------------------
    // Refresh model reference data
    // ------------------------------------------------
  
    function refreshModelInformation() {
  
      resetForm();
  
      setReferenceData(null);
      setReferenceOwner(null);
      setLoading(true);
      setLoadError(null);
  
      setRefreshVersion(previous => previous + 1);
  
    }
  
  
    // ------------------------------------------------
    // Execute historical injury estimation
    // ------------------------------------------------
  
    async function handlePrediction(
      event: React.FormEvent<HTMLFormElement>
    ) {
  
      event.preventDefault();
  
      if (
        !activeReference ||
        !options ||
        predictionLock.current
      ) {
        return;
      }
  
      setPredictionError(null);
      setResult(null);
  
      const populationText =
        form.affectedPopulation.trim();
  
      if (
        !form.disasterType ||
        !form.country ||
        !form.month ||
        !/^[0-9]+$/.test(populationText)
      ) {
  
        setPredictionError(
          'Complete all fields and enter a valid whole-number population.'
        );
  
        return;
  
      }
  
      const population = Number(populationText);
      const month = Number(form.month);
  
      if (
        !Number.isSafeInteger(population) ||
        population < 1 ||
        population > 150000000
      ) {
  
        setPredictionError(
          'Affected population must be between 1 and 150,000,000.'
        );
  
        return;
  
      }
  
      const controller = new AbortController();
  
      predictionController.current = controller;
      predictionLock.current = true;
  
      setPredicting(true);
  
      try {
  
        const response = await mlService.predict({
  
          disaster_type: form.disasterType,
  
          country: form.country,
  
          affected_population: population,
  
          month,
  
        }, options, controller.signal);
  
        if (controller.signal.aborted) {
          return;
        }
  
        const expected = activeReference;
  
        if (
          response.model.name !== expected.metadata.model_name ||
          response.model.algorithm !== expected.metadata.algorithm ||
          response.model.configuration !== expected.metadata.configuration ||
          response.model.training_period !== expected.metadata.training_period ||
          response.model.test_period !== expected.metadata.test_period ||
          response.model.test_records !== expected.metadata.test_records
        ) {
  
          throw new Error(
            'Prediction model information does not match the loaded model.'
          );
  
        }
  
        const metrics = [
          'MAE',
          'RMSE',
          'RMSLE',
          'R2',
        ] as const;
  
        for (const metric of metrics) {
  
          if (
            Math.abs(
              response.model.test_metrics[metric] -
              expected.performance.test.model_metrics[metric]
            ) > 0.000001
          ) {
  
            throw new Error(
              'Prediction evaluation metrics are inconsistent.'
            );
  
          }
  
        }
  
        setResult(response);
  
      } catch (error) {
  
        if (!controller.signal.aborted) {
  
          setPredictionError(
            error instanceof Error
              ? error.message
              : 'Historical analysis failed.'
          );
  
        }
  
      } finally {
  
        if (
          predictionController.current === controller
        ) {
  
          predictionController.current = null;
          predictionLock.current = false;
  
          setPredicting(false);
  
        }
  
      }
  
    }
  
  
    // ------------------------------------------------
    // Main component interface
    // ------------------------------------------------
  
    return (
  
      <section
        aria-label="Historical disaster injury estimation"
        className="rounded-2xl border
        border-[#DCE6F2] bg-white p-5 space-y-5"
      >
  
        {/* Main header */}
  
        <div className="flex flex-wrap
          items-start justify-between gap-4">
  
          <div className="flex items-start gap-3">
  
            <div className="rounded-xl bg-blue-50 p-3">
  
              <BrainCircuit className="w-6 h-6
                text-blue-700" />
  
            </div>
  
            <div>
  
              <h2 className="text-lg font-bold
                text-[#0B1F3A]">
  
                Historical Disaster Injury Estimation
  
              </h2>
  
              <p className="mt-1 text-xs
                text-[#71839B]">
  
                Machine learning research module
                based on historical EM-DAT records
  
              </p>
  
            </div>
  
          </div>
  
          <span className="rounded-lg bg-amber-50
            px-3 py-1.5 text-xs font-semibold
            text-amber-700">
  
            Experimental
  
          </span>
  
        </div>
  
  
        {/* Permanent experimental notice */}
  
        <div className="rounded-xl border
          border-amber-200 bg-amber-50 p-4">
  
          <div className="flex items-start gap-3">
  
            <AlertTriangle className="w-5 h-5
              shrink-0 text-amber-700" />
  
            <div>
  
              <p className="text-sm font-bold
                text-amber-800">
  
                Historical Research Analysis Only
  
              </p>
  
              <p className="mt-1 text-xs
                leading-relaxed text-amber-800">
  
                This model estimates historical
                injury counts using country-event
                records with positive reported injuries.
                Independent test performance indicates
                weak generalization.
  
              </p>
  
              <p className="mt-2 text-xs
                font-semibold text-amber-800">
  
                Results must not be used for live
                severity assessment, medical planning
                or automatic resource allocation.
  
              </p>
  
            </div>
  
          </div>
  
        </div>
  
  
        {/* Loading state */}
  
        {loading && (
  
          <div
            role="status"
            className="flex items-center gap-3
            rounded-xl bg-[#F4F8FC] p-5"
          >
  
            <Loader2 className="w-5 h-5
              animate-spin text-blue-700" />
  
            <span className="text-sm text-[#5B7290]">
  
              Loading historical ML model information...
  
            </span>
  
          </div>
  
        )}
  
  
        {/* Model loading failure */}
  
        {!loading && loadError && (
  
          <div
            role="alert"
            className="rounded-xl border
            border-red-200 bg-red-50 p-4"
          >
  
            <p className="text-sm font-bold
              text-red-800">
  
              ML Module Unavailable
  
            </p>
  
            <p className="mt-2 text-xs text-red-700">
  
              {loadError}
  
            </p>
  
            <button
              type="button"
              onClick={refreshModelInformation}
              className="mt-4 inline-flex items-center
              gap-2 rounded-lg border border-red-200
              bg-white px-4 py-2 text-xs font-semibold
              text-red-700 hover:bg-red-100"
            >
  
              <RefreshCw className="w-4 h-4" />
  
              Retry
  
            </button>
  
          </div>
  
        )}
  
  
        {/* Model information and analysis form */}
  
        {!loading && activeReference && options && (
  
          <>
  
            {/* Model status */}
  
            <div className="rounded-xl border
              border-[#DCE6F2] bg-[#F4F8FC] p-4">
  
              <div className="flex flex-wrap
                items-center justify-between gap-3">
  
                <div className="flex items-center gap-2">
  
                  <CheckCircle2 className="w-4 h-4
                    text-emerald-600" />
  
                  <span className="text-sm font-semibold
                    text-emerald-700">
  
                    Model Available
  
                  </span>
  
                </div>
  
                <button
                  type="button"
                  onClick={refreshModelInformation}
                  disabled={predicting}
                  className="inline-flex items-center
                  gap-2 text-xs font-semibold
                  text-blue-700 hover:text-blue-900
                  disabled:opacity-50"
                >
  
                  <RefreshCw className="w-4 h-4" />
  
                  Refresh Model
  
                </button>
  
              </div>
  
              <p className="mt-2 text-xs
                text-[#71839B]">
  
                {activeReference.status.algorithm}
                {' · '}
                {activeReference.status.dataset_source}
                {' · '}
                Integrity verified at model loading
  
              </p>
  
              <div className="mt-4 grid grid-cols-1
                sm:grid-cols-3 gap-3">
  
                {[
  
                  {
                    label: 'Training Records',
                    value:
                      activeReference.status.training_records,
                  },
  
                  {
                    label: 'Training Countries',
                    value:
                      activeReference.status.training_countries,
                  },
  
                  {
                    label: 'Disaster Categories',
                    value:
                      activeReference.status.supported_disasters,
                  },
  
                ].map(item => (
  
                  <div
                    key={item.label}
                    className="rounded-xl border
                    border-[#DCE6F2] bg-white p-3"
                  >
  
                    <p className="text-xs
                      text-[#71839B]">
  
                      {item.label}
  
                    </p>
  
                    <p className="mt-1 text-xl font-bold
                      text-[#0B1F3A]">
  
                      {formatNumber(item.value)}
  
                    </p>
  
                  </div>
  
                ))}
  
              </div>
  
            </div>
  
  
            {/* Prediction form */}
  
            <form
              onSubmit={handlePrediction}
              className="space-y-5"
            >
  
              <h3 className="text-sm font-bold
                text-[#0B1F3A]">
  
                Historical Disaster Inputs
  
              </h3>
  
              <fieldset
                disabled={predicting}
                className="grid grid-cols-1
                md:grid-cols-2 gap-4"
              >
  
                {/* Disaster category */}
  
                <label className="block">
  
                  <span className="mb-2 block
                    text-xs font-semibold text-[#5B7290]">
  
                    Disaster Type
  
                  </span>
  
                  <select
                    required
                    value={form.disasterType}
                    onChange={event =>
                      updateField(
                        'disasterType',
                        event.target.value as MLDisasterType | ''
                      )
                    }
                    className={inputClassName}
                  >
  
                    <option value="">
                      Select disaster type
                    </option>
  
                    {options.disaster_types.map(disaster => (
  
                      <option
                        key={disaster}
                        value={disaster}
                      >
  
                        {disaster}
  
                      </option>
  
                    ))}
  
                  </select>
  
                </label>
  
  
                {/* Country */}
  
                <label className="block">
  
                  <span className="mb-2 block
                    text-xs font-semibold text-[#5B7290]">
  
                    Country
  
                  </span>
  
                  <select
                    required
                    value={form.country}
                    onChange={event =>
                      updateField(
                        'country',
                        event.target.value
                      )
                    }
                    className={inputClassName}
                  >
  
                    <option value="">
                      Select country
                    </option>
  
                    {options.countries.map(country => (
  
                      <option
                        key={country}
                        value={country}
                      >
  
                        {country}
  
                      </option>
  
                    ))}
  
                  </select>
  
                </label>
  
  
                {/* Historical affected population */}
  
                <label className="block">
  
                  <span className="mb-2 block
                    text-xs font-semibold text-[#5B7290]">
  
                    Historically Reported Affected Population
  
                  </span>
  
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={9}
                    pattern="[0-9]+"
                    placeholder="Enter affected population"
                    value={form.affectedPopulation}
                    onChange={event =>
                      updateField(
                        'affectedPopulation',
                        event.target.value
                      )
                    }
                    className={inputClassName}
                  />
  
                  <span className="mt-1 block
                    text-xs text-[#71839B]">
  
                    Whole number from 1 to 150,000,000
  
                  </span>
  
                </label>
  
  
                {/* Disaster month */}
  
                <label className="block">
  
                  <span className="mb-2 block
                    text-xs font-semibold text-[#5B7290]">
  
                    Disaster Month
  
                  </span>
  
                  <select
                    required
                    value={form.month}
                    onChange={event =>
                      updateField(
                        'month',
                        event.target.value
                      )
                    }
                    className={inputClassName}
                  >
  
                    <option value="">
                      Select month
                    </option>
  
                    {options.months.map(month => (
  
                      <option
                        key={month.value}
                        value={month.value}
                      >
  
                        {month.label}
  
                      </option>
  
                    ))}
  
                  </select>
  
                </label>
  
              </fieldset>
  
  
              {/* Input definition */}
  
              <div className="flex items-start gap-3
                rounded-xl bg-blue-50 p-4">
  
                <Info className="w-4 h-4 shrink-0
                  text-blue-700" />
  
                <p className="text-xs leading-relaxed
                  text-blue-800">
  
                  {options.input_definition}
  
                </p>
  
              </div>
  
  
              {/* Selected historical reference */}
  
              {selectedStatistics && (
  
                <div className="rounded-xl border
                  border-[#DCE6F2] p-4">
  
                  <div className="flex items-center
                    gap-2 mb-3">
  
                    <Database className="w-4 h-4
                      text-blue-700" />
  
                    <h4 className="text-sm font-semibold
                      text-[#0B1F3A]">
  
                      Selected Historical Reference
  
                    </h4>
  
                  </div>
  
                  <div className="grid grid-cols-1
                    sm:grid-cols-2 gap-3 text-xs">
  
                    <div>
  
                      <p className="text-[#71839B]">
  
                        Disaster Training Records
  
                      </p>
  
                      <p className="mt-1 font-bold
                        text-[#0B1F3A]">
  
                        {formatNumber(
                          selectedStatistics.training_records
                        )}
  
                      </p>
  
                    </div>
  
                    <div>
  
                      <p className="text-[#71839B]">
  
                        Historical Population Range
  
                      </p>
  
                      <p className="mt-1 font-bold
                        text-[#0B1F3A]">
  
                        {formatNumber(
                          selectedStatistics.minimum_affected_population
                        )}
  
                        {' – '}
  
                        {formatNumber(
                          selectedStatistics.maximum_affected_population
                        )}
  
                      </p>
  
                    </div>
  
                    {matchingRecords !== null && (
  
                      <div>
  
                        <p className="text-[#71839B]">
  
                          Matching Country-Disaster Records
  
                        </p>
  
                        <p className="mt-1 font-bold
                          text-[#0B1F3A]">
  
                          {formatNumber(matchingRecords)}
  
                        </p>
  
                      </div>
  
                    )}
  
                  </div>
  
                  {matchingRecords !== null &&
                    matchingRecords < 10 && (
  
                      <p className="mt-3 text-xs
                        font-medium text-amber-700">
  
                        Limited matching historical records.
                        Interpret estimates with caution.
  
                      </p>
  
                  )}
  
                  <p className="mt-3 text-xs
                    text-[#71839B]">
  
                    Training record counts are not
                    prediction confidence scores.
  
                  </p>
  
                </div>
  
              )}
  
  
              {/* Prediction error */}
  
              {predictionError && (
  
                <div
                  role="alert"
                  className="rounded-xl border
                  border-red-200 bg-red-50 p-4
                  text-xs text-red-700"
                >
  
                  {predictionError}
  
                </div>
  
              )}
  
  
              {/* Form controls */}
  
              <div className="flex flex-wrap
                items-center gap-3">
  
                <button
                  type="submit"
                  disabled={predicting}
                  className="inline-flex flex-1
                  items-center justify-center gap-2
                  rounded-xl bg-[#0B1F3A]
                  px-5 py-3 text-sm font-semibold
                  text-white hover:bg-[#17365D]
                  disabled:opacity-60"
                >
  
                  {predicting ? (
  
                    <Loader2 className="w-4 h-4
                      animate-spin" />
  
                  ) : (
  
                    <BrainCircuit className="w-4 h-4" />
  
                  )}
  
                  {predicting
                    ? 'Running Historical Analysis...'
                    : 'Run Historical Analysis'}
  
                </button>
  
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center
                  justify-center gap-2 rounded-xl
                  border border-[#DCE6F2] px-5 py-3
                  text-sm font-semibold text-[#5B7290]
                  hover:bg-slate-50"
                >
  
                  <RotateCcw className="w-4 h-4" />
  
                  {predicting ? 'Cancel' : 'Reset'}
  
                </button>
  
              </div>
  
            </form>
  
  
            {/* Validated prediction result */}
  
            {result && (
  
              <MLPredictionResults result={result} />
  
            )}
  
  
            {/* Collapsible model performance */}
  
            <MLModelPerformance
              metadata={activeReference.metadata}
              performance={activeReference.performance}
            />
  
          </>
  
        )}
  
      </section>
  
    );
  
  };