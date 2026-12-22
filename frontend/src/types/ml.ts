// Supported historical disaster categories

export type MLDisasterType =
  | 'Cyclone'
  | 'Earthquake'
  | 'Fire'
  | 'Flood'
  | 'Landslide';


// Historical training data coverage

export type MLCoverageLevel =
  | 'very_limited'
  | 'limited'
  | 'within_reference_coverage';


// Common API response

export interface MLApiResponse<T> {
  status: 'success';
  data: T;
}


// Experimental model restrictions

export interface MLSafetyFlags {
  experimental: true;
  operational_use_approved: false;
}


// Model availability

export interface MLModelStatus extends MLSafetyFlags {
  available: true;
  integrity_verified_at_load: true;
  model_name: string;
  configuration: string;
  algorithm: string;
  dataset_source: string;
  reporting_level: string;
  training_records: number;
  supported_disasters: number;
  training_countries: number;
  test_evaluated: true;
  automatic_resource_allocation: false;
  test_R2: number;
}


// Model metadata

export interface MLModelMetadata extends MLSafetyFlags {
  model_name: string;
  algorithm: string;
  configuration: string;
  target: string;
  target_transform: string;
  features: string[];
  dataset_source: string;
  reporting_level: string;

  training_records: number;
  validation_records: number;
  test_records: number;

  training_period: string;
  validation_period: string;
  test_period: string;

  positive_injury_records_only: true;
  selection_frozen: true;
  test_evaluated: true;
  automatic_resource_allocation: false;

  limitations: string[];
}


// Regression evaluation metrics

export interface MLMetrics {
  MAE: number;
  RMSE: number;
  RMSLE: number;
  R2: number;
}


// Evaluation dataset performance

export interface MLEvaluationPerformance {
  period: string;
  records: number;
  model_metrics: MLMetrics;
  baseline_metrics: MLMetrics;
  MAE_improvement_percent: number;
}


// Complete model performance

export interface MLModelPerformance extends MLSafetyFlags {
  model_name: string;
  algorithm: string;
  selection_metric: string;

  validation: MLEvaluationPerformance;
  test: MLEvaluationPerformance;

  metric_definitions: Record<string, string>;
  performance_warning: string;
}


// Disaster-specific training statistics

export interface MLDisasterStatistics {
  training_records: number;
  minimum_affected_population: number;
  maximum_affected_population: number;
  median_affected_population: number;
  median_reported_injuries: number;
  maximum_reported_injuries: number;
}


// Month selection

export interface MLMonthOption {
  value: number;
  label: string;
}


// Prediction input

export interface MLPredictionInput {
  disaster_type: MLDisasterType;
  country: string;
  affected_population: number;
  month: number;
}


// Available training reference data

export interface MLTrainingOptions extends MLSafetyFlags {
  disaster_types: MLDisasterType[];
  countries: string[];
  country_count: number;
  training_records: number;

  minimum_affected_population: number;
  maximum_affected_population: number;

  disaster_statistics: Record<
    MLDisasterType,
    MLDisasterStatistics
  >;

  country_disaster_records: Record<
    string,
    Partial<Record<MLDisasterType, number>>
  >;

  months: MLMonthOption[];

  input_constraints: Record<string, unknown>;
  input_definition: string;
}


// Historical injury estimation

export interface MLEstimatedInjuries {
  estimated_injuries: number;
  estimated_injuries_rounded: number;
  prediction_interval: null;
  confidence_score: null;
}


// API response aliases

export type MLStatusResponse =
  MLApiResponse<MLModelStatus>;

export type MLMetadataResponse =
  MLApiResponse<MLModelMetadata>;

export type MLPerformanceResponse =
  MLApiResponse<MLModelPerformance>;

export type MLOptionsResponse =
  MLApiResponse<MLTrainingOptions>;

// Historical data coverage details

export interface MLDataCoverage {
    coverage_level: MLCoverageLevel;
  
    country_training_records: number;
    country_disaster_training_records: number;
    disaster_training_records: number;
  
    minimum_affected_population: number;
    maximum_affected_population: number;
  
    within_disaster_population_range: boolean;
  
    historical_disaster_median_injuries: number;
    historical_disaster_maximum_injuries: number;
  
    coverage_is_prediction_confidence: false;
  
    warnings: string[];
  }
  
  
  // Model information returned with prediction
  
  export interface MLPredictionModel {
    name: string;
    algorithm: string;
    configuration: string;
    dataset_source: string;
    reporting_level: string;
  
    training_records: number;
    training_period: string;
  
    test_period: string;
    test_records: number;
    test_metrics: MLMetrics;
  }
  
  
  // Complete historical prediction response
  
  export interface MLPredictionResponse
    extends MLSafetyFlags {
  
    status: 'success';
  
    analysis_type:
      'experimental_historical_injury_estimation';
  
    input: MLPredictionInput;
  
    prediction: MLEstimatedInjuries;
  
    data_coverage: MLDataCoverage;
  
    model: MLPredictionModel;
  
    warnings: string[];
  
    automatic_resource_allocation: false;
    severity_assessment_modified: false;
    database_updated: false;
  }