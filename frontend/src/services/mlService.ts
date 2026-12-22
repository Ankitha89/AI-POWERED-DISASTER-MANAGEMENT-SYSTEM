import type {
    MLDisasterType,
    MLModelStatus,
    MLModelMetadata,
    MLModelPerformance,
    MLTrainingOptions,
    MLPredictionInput,
    MLPredictionResponse,
  } from '../types/ml';
  
  
  // ==================================================
  // 1. Configuration
  // ==================================================
  
  const SUPPORTED_DISASTERS: MLDisasterType[] = [
    'Cyclone',
    'Earthquake',
    'Fire',
    'Flood',
    'Landslide',
  ];
  
  const EXPECTED_FEATURES = [
    'disaster_type',
    'country',
    'affected_population_log',
    'month_sin',
    'month_cos',
  ];
  
  const MAX_POPULATION = 150_000_000;
  
  
  // ==================================================
  // 2. Common validation helpers
  // ==================================================
  
  function requireValid(
    condition: unknown,
    message: string
  ): asserts condition {
  
    if (!condition) {
      throw new Error(message);
    }
  }
  
  
  function isObject(
    value: unknown
  ): value is Record<string, unknown> {
  
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    );
  }
  
  
  function isText(value: unknown): value is string {
  
    return (
      typeof value === 'string' &&
      value.trim().length > 0
    );
  }
  
  
  function isNumber(value: unknown): value is number {
  
    return (
      typeof value === 'number' &&
      Number.isFinite(value)
    );
  }
  
  
  function isNonNegative(value: unknown): value is number {
  
    return isNumber(value) && value >= 0;
  }
  
  
  function isCount(value: unknown): value is number {
  
    return (
      isNonNegative(value) &&
      Number.isSafeInteger(value)
    );
  }
  
  
  function isPositiveCount(value: unknown): value is number {
  
    return isCount(value) && value > 0;
  }
  
  
  function isTextArray(value: unknown): value is string[] {
  
    return (
      Array.isArray(value) &&
      value.every(isText)
    );
  }
  
  
  function isDisasterType(
    value: unknown
  ): value is MLDisasterType {
  
    return (
      typeof value === 'string' &&
      SUPPORTED_DISASTERS.includes(
        value as MLDisasterType
      )
    );
  }
  
  
  // ==================================================
  // 3. Validate experimental safety flags
  // ==================================================
  
  function validateSafety(
    data: Record<string, unknown>
  ): void {
  
    requireValid(
      data.experimental === true,
      'Invalid experimental model configuration.'
    );
  
    requireValid(
      data.operational_use_approved === false,
      'Operational ML use is not permitted.'
    );
  }
  
  
  function validateAllocationSafety(
    data: Record<string, unknown>
  ): void {
  
    requireValid(
      data.automatic_resource_allocation === false,
      'Automatic ML resource allocation is prohibited.'
    );
  }
  
  
  // ==================================================
  // 4. Extract standard API response
  // ==================================================
  
  function extractData(
    response: unknown
  ): Record<string, unknown> {
  
    requireValid(
      isObject(response) &&
      response.status === 'success' &&
      isObject(response.data),
      'Invalid ML API response.'
    );
  
    validateSafety(response.data);
  
    return response.data;
  }
  
  
  // ==================================================
  // 5. Validate regression metrics
  // ==================================================
  
  function validateMetrics(value: unknown): void {
  
    requireValid(
      isObject(value),
      'Invalid model performance metrics.'
    );
  
    requireValid(
      isNonNegative(value.MAE) &&
      isNonNegative(value.RMSE) &&
      isNonNegative(value.RMSLE) &&
      isNumber(value.R2) &&
      value.R2 <= 1,
      'Invalid regression metric values.'
    );
  }
  
  
  // ==================================================
  // 6. Validate model identity
  // ==================================================
  
  function validateModelIdentity(
    data: Record<string, unknown>
  ): void {
  
    requireValid(
      data.algorithm === 'Random Forest Regressor' &&
      data.configuration === 'random_forest_log' &&
      data.dataset_source === 'EM-DAT' &&
      data.reporting_level === 'Country-event',
      'Unexpected historical ML model.'
    );
  }
  
  
  // ==================================================
  // 7. Validate model status
  // ==================================================
  
  export function validateMLStatus(
    response: unknown
  ): MLModelStatus {
  
    const data = extractData(response);
  
    validateModelIdentity(data);
    validateAllocationSafety(data);
  
    requireValid(
      data.available === true &&
      data.integrity_verified_at_load === true &&
      data.test_evaluated === true,
      'ML model is unavailable or unverified.'
    );
  
    requireValid(
      isText(data.model_name) &&
      isPositiveCount(data.training_records) &&
      data.supported_disasters ===
        SUPPORTED_DISASTERS.length &&
      isPositiveCount(data.training_countries) &&
      isNumber(data.test_R2) &&
      data.test_R2 <= 1,
      'Invalid ML model status.'
    );
  
    return data as unknown as MLModelStatus;
  }
  
  
  // ==================================================
  // 8. Validate model metadata
  // ==================================================
  
  export function validateMLMetadata(
    response: unknown
  ): MLModelMetadata {
  
    const data = extractData(response);
  
    validateModelIdentity(data);
    validateAllocationSafety(data);
  
    requireValid(
      data.target === 'injured' &&
      data.target_transform === 'log1p' &&
      data.selection_frozen === true &&
      data.test_evaluated === true &&
      data.positive_injury_records_only === true,
      'Invalid ML model metadata.'
    );
  
    requireValid(
      Array.isArray(data.features) &&
      data.features.length === EXPECTED_FEATURES.length &&
      EXPECTED_FEATURES.every(
        (feature, index) =>
          (data.features as unknown[])[index] === feature
      ),
      'Unexpected ML feature configuration.'
    );
  
    requireValid(
      isText(data.model_name) &&
      isPositiveCount(data.training_records) &&
      isPositiveCount(data.validation_records) &&
      isPositiveCount(data.test_records) &&
      isText(data.training_period) &&
      isText(data.validation_period) &&
      isText(data.test_period) &&
      isTextArray(data.limitations) &&
      data.limitations.length > 0,
      'Incomplete ML model metadata.'
    );
  
    return data as unknown as MLModelMetadata;
  }
  
  
  // ==================================================
  // 9. Validate model performance
  // ==================================================
  
  function validateEvaluation(value: unknown): void {
  
    requireValid(
      isObject(value),
      'Invalid model evaluation.'
    );
  
    requireValid(
      isText(value.period) &&
      isPositiveCount(value.records) &&
      isNumber(value.MAE_improvement_percent) &&
      value.MAE_improvement_percent <= 100,
      'Invalid model evaluation values.'
    );
  
    validateMetrics(value.model_metrics);
    validateMetrics(value.baseline_metrics);
  }
  
  
  export function validateMLPerformance(
    response: unknown
  ): MLModelPerformance {
  
    const data = extractData(response);
  
    requireValid(
      isText(data.model_name) &&
      data.algorithm === 'Random Forest Regressor' &&
      data.selection_metric === 'validation_MAE' &&
      isText(data.performance_warning),
      'Invalid model performance information.'
    );
  
    validateEvaluation(data.validation);
    validateEvaluation(data.test);
  
    const definitions = data.metric_definitions;
  
    requireValid(
      isObject(definitions) &&
      ['MAE', 'RMSE', 'RMSLE', 'R2'].every(
        metric => isText(definitions[metric])
      ),
      'Missing metric definitions.'
    );
  
    return data as unknown as MLModelPerformance;
  }
  
  
  // ==================================================
  // 10. Validate training options
  // ==================================================
  
  export function validateMLOptions(
    response: unknown
  ): MLTrainingOptions {
  
    const data = extractData(response);
  
    requireValid(
      Array.isArray(data.disaster_types) &&
      data.disaster_types.length ===
        SUPPORTED_DISASTERS.length &&
      data.disaster_types.every(isDisasterType) &&
      new Set(data.disaster_types).size ===
        SUPPORTED_DISASTERS.length,
      'Invalid historical disaster categories.'
    );
  
    requireValid(
      isTextArray(data.countries) &&
      data.countries.length > 0 &&
      new Set(data.countries).size ===
        data.countries.length &&
      data.country_count === data.countries.length &&
      isPositiveCount(data.training_records),
      'Invalid training country information.'
    );
  
    requireValid(
      isPositiveCount(data.minimum_affected_population) &&
      isPositiveCount(data.maximum_affected_population) &&
      data.minimum_affected_population <=
        data.maximum_affected_population,
      'Invalid historical population range.'
    );
  
    const statistics = data.disaster_statistics;
  
    requireValid(
      isObject(statistics),
      'Missing disaster training statistics.'
    );
  
    let totalDisasterRecords = 0;
  
    for (const disaster of SUPPORTED_DISASTERS) {
  
      const item = statistics[disaster];
  
      requireValid(
        isObject(item),
        'Missing disaster category statistics.'
      );
  
      requireValid(
        isPositiveCount(item.training_records) &&
        isPositiveCount(item.minimum_affected_population) &&
        isPositiveCount(item.maximum_affected_population) &&
        isNumber(item.median_affected_population) &&
        item.minimum_affected_population <=
          item.median_affected_population &&
        item.median_affected_population <=
          item.maximum_affected_population &&
        isNumber(item.median_reported_injuries) &&
        item.median_reported_injuries > 0 &&
        isPositiveCount(item.maximum_reported_injuries) &&
        item.median_reported_injuries <=
          item.maximum_reported_injuries,
        'Invalid disaster training statistics.'
      );
  
      totalDisasterRecords += item.training_records;
    }
  
    requireValid(
      totalDisasterRecords === data.training_records,
      'Inconsistent disaster training record counts.'
    );
  
    const countryRecords = data.country_disaster_records;
  
    requireValid(
      isObject(countryRecords) &&
      Object.keys(countryRecords).length ===
        data.countries.length,
      'Invalid country-disaster training records.'
    );
  
    let totalCountryRecords = 0;
  
    const categoryTotals = new Map<MLDisasterType, number>();
  
    for (const country of data.countries) {
  
      const records = countryRecords[country];
  
      requireValid(
        isObject(records) &&
        Object.keys(records).length > 0,
        'Missing country training records.'
      );
  
      for (const [disaster, count] of Object.entries(records)) {
  
        requireValid(
          isDisasterType(disaster) &&
          isPositiveCount(count),
          'Invalid country-disaster record count.'
        );
  
        totalCountryRecords += count;
  
        categoryTotals.set(
          disaster,
          (categoryTotals.get(disaster) ?? 0) + count
        );
      }
    }
  
    requireValid(
      totalCountryRecords === data.training_records,
      'Inconsistent country training record counts.'
    );
  
    for (const disaster of SUPPORTED_DISASTERS) {
  
      const item = statistics[disaster] as
        Record<string, unknown>;
  
      requireValid(
        categoryTotals.get(disaster) ===
          item.training_records,
        'Inconsistent disaster category totals.'
      );
    }
  
    requireValid(
      Array.isArray(data.months) &&
      data.months.length === 12,
      'Invalid month options.'
    );
  
    const monthValues = new Set<number>();
  
    for (const month of data.months) {
  
      requireValid(
        isObject(month) &&
        isPositiveCount(month.value) &&
        month.value <= 12 &&
        isText(month.label),
        'Invalid month option.'
      );
  
      monthValues.add(month.value);
    }
  
    requireValid(
      monthValues.size === 12,
      'Duplicate month options.'
    );
  
    const constraints = data.input_constraints;
  
    requireValid(
      isObject(constraints) &&
      constraints.minimum_affected_population === 1 &&
      constraints.maximum_affected_population ===
        MAX_POPULATION &&
      constraints.minimum_month === 1 &&
      constraints.maximum_month === 12 &&
      constraints.population_must_be_integer === true &&
      constraints.country_must_be_in_training_data === true &&
      isText(data.input_definition),
      'Unexpected ML input constraints.'
    );
  
    return data as unknown as MLTrainingOptions;
  }
  
  
  // ==================================================
  // 11. Validate prediction input
  // ==================================================
  
  export function validateMLPredictionInput(
    input: unknown,
    options: MLTrainingOptions
  ): MLPredictionInput {
  
    requireValid(
      isObject(input),
      'Invalid prediction input.'
    );
  
    requireValid(
      Object.keys(input).length === 4,
      'Unexpected prediction input fields.'
    );
  
    const disaster = input.disaster_type;
  
    requireValid(
      isDisasterType(disaster) &&
      options.disaster_types.includes(disaster),
      'Select a supported disaster type.'
    );
  
    requireValid(
      isText(input.country),
      'Select a country.'
    );
  
    const country = input.country.trim();
  
    requireValid(
      options.countries.includes(country),
      'Country is not represented in training data.'
    );
  
    requireValid(
      isPositiveCount(input.affected_population) &&
      input.affected_population <= MAX_POPULATION,
      'Affected population must be an integer between 1 and 150000000.'
    );
  
    requireValid(
      isPositiveCount(input.month) &&
      input.month <= 12,
      'Select a valid month.'
    );
  
    return {
      disaster_type: disaster,
      country,
      affected_population: input.affected_population,
      month: input.month,
    };
  }
  
  
  // ==================================================
  // 12. Validate prediction response
  // ==================================================
  
  export function validateMLPrediction(
    response: unknown,
    expectedInput: MLPredictionInput,
    options: MLTrainingOptions
  ): MLPredictionResponse {
  
    requireValid(
      isObject(response) &&
      response.status === 'success' &&
      response.analysis_type ===
        'experimental_historical_injury_estimation',
      'Invalid historical prediction response.'
    );
  
    validateSafety(response);
    validateAllocationSafety(response);
  
    requireValid(
      response.severity_assessment_modified === false &&
      response.database_updated === false,
      'Unexpected operational modification.'
    );
  
    const input = response.input;
  
    requireValid(
      isObject(input) &&
      input.disaster_type === expectedInput.disaster_type &&
      input.country === expectedInput.country &&
      input.affected_population ===
        expectedInput.affected_population &&
      input.month === expectedInput.month,
      'Prediction response does not match submitted input.'
    );
  
    const prediction = response.prediction;
  
    requireValid(
      isObject(prediction) &&
      isNonNegative(prediction.estimated_injuries) &&
      isCount(prediction.estimated_injuries_rounded) &&
      Math.abs(
        prediction.estimated_injuries -
        prediction.estimated_injuries_rounded
      ) <= 0.500001 &&
      prediction.prediction_interval === null &&
      prediction.confidence_score === null,
      'Invalid injury estimation result.'
    );
  
    const coverage = response.data_coverage;
  
    requireValid(
      isObject(coverage),
      'Missing historical data coverage.'
    );
  
    requireValid(
      isCount(coverage.country_training_records) &&
      isCount(coverage.country_disaster_training_records) &&
      isPositiveCount(coverage.disaster_training_records) &&
      isPositiveCount(coverage.minimum_affected_population) &&
      isPositiveCount(coverage.maximum_affected_population) &&
      typeof coverage.within_disaster_population_range ===
        'boolean' &&
      isNumber(coverage.historical_disaster_median_injuries) &&
      coverage.historical_disaster_median_injuries > 0 &&
      isPositiveCount(
        coverage.historical_disaster_maximum_injuries
      ) &&
      coverage.coverage_is_prediction_confidence === false &&
      isTextArray(coverage.warnings),
      'Invalid historical coverage information.'
    );
  
    const statistics =
      options.disaster_statistics[expectedInput.disaster_type];
  
    const countryRecords =
      options.country_disaster_records[expectedInput.country];
  
    const matchingRecords =
      countryRecords[expectedInput.disaster_type] ?? 0;
  
    const totalCountryRecords = Object.values(
      countryRecords
    ).reduce((total, count) => total + (count ?? 0), 0);
  
    const withinRange =
      expectedInput.affected_population >=
        statistics.minimum_affected_population &&
      expectedInput.affected_population <=
        statistics.maximum_affected_population;
  
    const expectedCoverage =
      matchingRecords === 0 || !withinRange
        ? 'very_limited'
        : matchingRecords < 10 ||
            statistics.training_records < 50
          ? 'limited'
          : 'within_reference_coverage';
  
    requireValid(
      coverage.country_training_records ===
        totalCountryRecords &&
      coverage.country_disaster_training_records ===
        matchingRecords &&
      coverage.disaster_training_records ===
        statistics.training_records &&
      coverage.minimum_affected_population ===
        statistics.minimum_affected_population &&
      coverage.maximum_affected_population ===
        statistics.maximum_affected_population &&
      coverage.historical_disaster_median_injuries ===
        statistics.median_reported_injuries &&
      coverage.historical_disaster_maximum_injuries ===
        statistics.maximum_reported_injuries &&
      coverage.within_disaster_population_range ===
        withinRange &&
      coverage.coverage_level === expectedCoverage,
      'Prediction coverage does not match training reference data.'
    );
  
    const model = response.model;
  
    requireValid(
      isObject(model),
      'Missing prediction model information.'
    );
  
    validateModelIdentity(model);
  
    requireValid(
      isText(model.name) &&
      model.training_records === options.training_records &&
      isText(model.training_period) &&
      isText(model.test_period) &&
      isPositiveCount(model.test_records),
      'Invalid prediction model information.'
    );
  
    validateMetrics(model.test_metrics);
  
    requireValid(
      isTextArray(response.warnings) &&
      response.warnings.length > 0,
      'Missing experimental model warnings.'
    );
  
    return response as unknown as MLPredictionResponse;
  }
  
  
  // ==================================================
  // 13. Authenticated ML service
  // ==================================================
  
  export const mlService = {
  
    async getStatus(
      signal?: AbortSignal
    ): Promise<MLModelStatus> {
  
      const { liveApi } = await import('./liveApi');
  
      return validateMLStatus(
        await liveApi.ml.getStatus(signal)
      );
    },
  
  
    async getMetadata(
      signal?: AbortSignal
    ): Promise<MLModelMetadata> {
  
      const { liveApi } = await import('./liveApi');
  
      return validateMLMetadata(
        await liveApi.ml.getMetadata(signal)
      );
    },
  
  
    async getPerformance(
      signal?: AbortSignal
    ): Promise<MLModelPerformance> {
  
      const { liveApi } = await import('./liveApi');
  
      return validateMLPerformance(
        await liveApi.ml.getPerformance(signal)
      );
    },
  
  
    async getOptions(
      signal?: AbortSignal
    ): Promise<MLTrainingOptions> {
  
      const { liveApi } = await import('./liveApi');
  
      return validateMLOptions(
        await liveApi.ml.getOptions(signal)
      );
    },
  
  
    async predict(
      input: MLPredictionInput,
      options: MLTrainingOptions,
      signal?: AbortSignal
    ): Promise<MLPredictionResponse> {
  
      const validatedInput =
        validateMLPredictionInput(input, options);
  
      const { liveApi } = await import('./liveApi');
  
      const response = await liveApi.ml.predict(
        validatedInput,
        signal
      );
  
      return validateMLPrediction(
        response,
        validatedInput,
        options
      );
    },
  
  };