import assert from 'node:assert/strict';

import {
  validateMLStatus,
  validateMLMetadata,
  validateMLPerformance,
  validateMLOptions,
  validateMLPredictionInput,
  validateMLPrediction,
} from '../src/services/mlService';

import type {
  MLPredictionInput,
  MLDisasterType,
} from '../src/types/ml';


// ==================================================
// 1. Test runner
// ==================================================

let passed = 0;

function test(name: string, action: () => void) {
  action();
  passed++;
  console.log(`PASS: ${name}`);
}


// ==================================================
// 2. Test fixtures
// ==================================================

const safety = {
  experimental: true,
  operational_use_approved: false,
};

const identity = {
  algorithm: 'Random Forest Regressor',
  configuration: 'random_forest_log',
  dataset_source: 'EM-DAT',
  reporting_level: 'Country-event',
};

const metrics = {
  MAE: 2371.7976,
  RMSE: 32980.4339,
  RMSLE: 1.7061,
  R2: 0.0155,
};

const status = {
  status: 'success',
  data: {
    ...safety,
    ...identity,
    available: true,
    integrity_verified_at_load: true,
    model_name: 'Historical Disaster Injury Impact Estimation',
    training_records: 1108,
    supported_disasters: 5,
    training_countries: 131,
    test_evaluated: true,
    automatic_resource_allocation: false,
    test_R2: 0.0155,
  },
};

const metadata = {
  status: 'success',
  data: {
    ...safety,
    ...identity,
    model_name: status.data.model_name,
    target: 'injured',
    target_transform: 'log1p',
    features: [
      'disaster_type',
      'country',
      'affected_population_log',
      'month_sin',
      'month_cos',
    ],
    training_records: 1108,
    validation_records: 251,
    test_records: 303,
    training_period: '2000-2019',
    validation_period: '2020-2022',
    test_period: '2023-2025',
    positive_injury_records_only: true,
    selection_frozen: true,
    test_evaluated: true,
    automatic_resource_allocation: false,
    limitations: [
      'Country-level historical records',
      'Not validated for individual villages',
    ],
  },
};

const performance = {
  status: 'success',
  data: {
    ...safety,
    model_name: status.data.model_name,
    algorithm: identity.algorithm,
    selection_metric: 'validation_MAE',

    validation: {
      period: '2020-2022',
      records: 251,
      model_metrics: {
        MAE: 186.1095,
        RMSE: 902.0973,
        RMSLE: 1.5830,
        R2: 0.4441,
      },
      baseline_metrics: {
        MAE: 234.8048,
        RMSE: 1226.8574,
        RMSLE: 1.8776,
        R2: -0.0282,
      },
      MAE_improvement_percent: 20.7386,
    },

    test: {
      period: '2023-2025',
      records: 303,
      model_metrics: metrics,
      baseline_metrics: {
        MAE: 2466.5578,
        RMSE: 33327.9781,
        RMSLE: 1.9693,
        R2: -0.0054,
      },
      MAE_improvement_percent: 3.8418,
    },

    metric_definitions: {
      MAE: 'Mean Absolute Error',
      RMSE: 'Root Mean Squared Error',
      RMSLE: 'Root Mean Squared Logarithmic Error',
      R2: 'Coefficient of Determination',
    },

    performance_warning:
      'Independent test performance indicates weak generalization.',
  },
};


// ==================================================
// 3. Synthetic training reference fixture
// ==================================================

const disasters: MLDisasterType[] = [
  'Cyclone',
  'Earthquake',
  'Fire',
  'Flood',
  'Landslide',
];

function makeStatistics(records: number) {
  return {
    training_records: records,
    minimum_affected_population: 10,
    maximum_affected_population: 1000000,
    median_affected_population: 10000,
    median_reported_injuries: 30,
    maximum_reported_injuries: 1000,
  };
}

const optionsResponse = {
  status: 'success',
  data: {
    ...safety,
    disaster_types: disasters,
    countries: ['India', 'Nepal'],
    country_count: 2,
    training_records: 100,
    minimum_affected_population: 10,
    maximum_affected_population: 1000000,

    disaster_statistics: {
      Cyclone: makeStatistics(10),
      Earthquake: makeStatistics(10),
      Fire: makeStatistics(10),
      Flood: makeStatistics(60),
      Landslide: makeStatistics(10),
    },

    country_disaster_records: {
      India: {
        Cyclone: 5,
        Earthquake: 5,
        Fire: 5,
        Flood: 6,
        Landslide: 5,
      },
      Nepal: {
        Cyclone: 5,
        Earthquake: 5,
        Fire: 5,
        Flood: 54,
        Landslide: 5,
      },
    },

    months: [
      'January', 'February', 'March',
      'April', 'May', 'June',
      'July', 'August', 'September',
      'October', 'November', 'December',
    ].map((label, index) => ({
      value: index + 1,
      label,
    })),

    input_constraints: {
      minimum_affected_population: 1,
      maximum_affected_population: 150000000,
      minimum_month: 1,
      maximum_month: 12,
      population_must_be_integer: true,
      country_must_be_in_training_data: true,
    },

    input_definition:
      'EM-DAT No. Affected, not verified village population.',
  },
};

const options = validateMLOptions(optionsResponse);

const input: MLPredictionInput = {
  disaster_type: 'Flood',
  country: 'India',
  affected_population: 100000,
  month: 7,
};

const prediction = {
  status: 'success',

  analysis_type:
    'experimental_historical_injury_estimation',

  ...safety,

  input,

  prediction: {
    estimated_injuries: 34.65,
    estimated_injuries_rounded: 35,
    prediction_interval: null,
    confidence_score: null,
  },

  data_coverage: {
    coverage_level: 'limited',
    country_training_records: 26,
    country_disaster_training_records: 6,
    disaster_training_records: 60,
    minimum_affected_population: 10,
    maximum_affected_population: 1000000,
    within_disaster_population_range: true,
    historical_disaster_median_injuries: 30,
    historical_disaster_maximum_injuries: 1000,
    coverage_is_prediction_confidence: false,
    warnings: ['Limited matching training records'],
  },

  model: {
    ...identity,
    name: status.data.model_name,
    training_records: 100,
    training_period: '2000-2019',
    test_period: '2023-2025',
    test_records: 303,
    test_metrics: metrics,
  },

  warnings: [
    'Experimental historical analysis only',
    'Not approved for resource allocation',
  ],

  automatic_resource_allocation: false,
  severity_assessment_modified: false,
  database_updated: false,
};


// ==================================================
// 4. Model status tests
// ==================================================

test('Valid model status accepted', () => {
  assert.equal(validateMLStatus(status).available, true);
});

test('Unavailable model rejected', () => {
  assert.throws(() => validateMLStatus({
    ...status,
    data: { ...status.data, available: false },
  }));
});

test('Unverified model rejected', () => {
  assert.throws(() => validateMLStatus({
    ...status,
    data: {
      ...status.data,
      integrity_verified_at_load: false,
    },
  }));
});

test('Operational ML approval rejected', () => {
  assert.throws(() => validateMLStatus({
    ...status,
    data: {
      ...status.data,
      operational_use_approved: true,
    },
  }));
});

test('Invalid R2 rejected', () => {
  assert.throws(() => validateMLStatus({
    ...status,
    data: { ...status.data, test_R2: 1.5 },
  }));
});


// ==================================================
// 5. Metadata tests
// ==================================================

test('Valid model metadata accepted', () => {
  assert.equal(
    validateMLMetadata(metadata).target,
    'injured'
  );
});

test('Incorrect model target rejected', () => {
  assert.throws(() => validateMLMetadata({
    ...metadata,
    data: { ...metadata.data, target: 'severity' },
  }));
});

test('Incorrect feature configuration rejected', () => {
  assert.throws(() => validateMLMetadata({
    ...metadata,
    data: { ...metadata.data, features: ['country'] },
  }));
});

test('Unfrozen model selection rejected', () => {
  assert.throws(() => validateMLMetadata({
    ...metadata,
    data: { ...metadata.data, selection_frozen: false },
  }));
});


// ==================================================
// 6. Performance tests
// ==================================================

test('Valid performance accepted', () => {
  assert.equal(
    validateMLPerformance(performance)
      .test.model_metrics.R2,
    0.0155
  );
});

test('Negative baseline R2 accepted', () => {
  assert.ok(
    validateMLPerformance(performance)
      .test.baseline_metrics.R2 < 0
  );
});

test('Negative MAE rejected', () => {
  const invalid = structuredClone(performance);
  invalid.data.test.model_metrics.MAE = -1;

  assert.throws(() => validateMLPerformance(invalid));
});

test('Non-finite metrics rejected', () => {
  const invalid = structuredClone(performance);
  invalid.data.test.model_metrics.RMSE = Infinity;

  assert.throws(() => validateMLPerformance(invalid));
});


// ==================================================
// 7. Training options tests
// ==================================================

test('Valid training options accepted', () => {
  assert.equal(options.country_count, 2);
});

test('Duplicate countries rejected', () => {
  const invalid = structuredClone(optionsResponse);
  invalid.data.countries = ['India', 'India'];

  assert.throws(() => validateMLOptions(invalid));
});

test('Inconsistent training totals rejected', () => {
  const invalid = structuredClone(optionsResponse);
  invalid.data.training_records = 999;

  assert.throws(() => validateMLOptions(invalid));
});

test('Inconsistent country records rejected', () => {
  const invalid = structuredClone(optionsResponse);
  invalid.data.country_disaster_records.India.Flood = 20;

  assert.throws(() => validateMLOptions(invalid));
});

test('Duplicate months rejected', () => {
  const invalid = structuredClone(optionsResponse);
  invalid.data.months[0].value = 2;

  assert.throws(() => validateMLOptions(invalid));
});

test('Incorrect input constraints rejected', () => {
  const invalid = structuredClone(optionsResponse);
  invalid.data.input_constraints.maximum_affected_population = 999;

  assert.throws(() => validateMLOptions(invalid));
});


// ==================================================
// 8. Prediction input tests
// ==================================================

test('Valid prediction input accepted', () => {
  assert.deepEqual(
    validateMLPredictionInput(input, options),
    input
  );
});

test('Unsupported disaster rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    disaster_type: 'Heatwave',
  }, options));
});

test('Unsupported country rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    country: 'Unknown country',
  }, options));
});

test('Zero affected population rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    affected_population: 0,
  }, options));
});

test('Decimal population rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    affected_population: 10.5,
  }, options));
});

test('Excessive population rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    affected_population: 150000001,
  }, options));
});

test('Boolean population rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    affected_population: true,
  }, options));
});

test('Invalid month rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    month: 13,
  }, options));
});

test('Unexpected input field rejected', () => {
  assert.throws(() => validateMLPredictionInput({
    ...input,
    village_id: 'test-village',
  }, options));
});


// ==================================================
// 9. Prediction response tests
// ==================================================

test('Valid prediction accepted', () => {
  const result = validateMLPrediction(
    prediction, input, options
  );

  assert.equal(result.prediction.estimated_injuries, 34.65);
});

test('Negative injury estimate rejected', () => {
  const invalid = structuredClone(prediction);
  invalid.prediction.estimated_injuries = -10;

  assert.throws(() =>
    validateMLPrediction(invalid, input, options)
  );
});

test('Mismatched prediction input rejected', () => {
  const invalid = structuredClone(prediction);
  invalid.input.month = 8;

  assert.throws(() =>
    validateMLPrediction(invalid, input, options)
  );
});

test('Invented confidence score rejected', () => {
  const invalid = {
    ...prediction,
    prediction: {
      ...prediction.prediction,
      confidence_score: 95,
    },
  };

  assert.throws(() =>
    validateMLPrediction(invalid, input, options)
  );
});

test('Invented prediction interval rejected', () => {
  const invalid = {
    ...prediction,
    prediction: {
      ...prediction.prediction,
      prediction_interval: [20, 50],
    },
  };

  assert.throws(() =>
    validateMLPrediction(invalid, input, options)
  );
});

test('Incorrect coverage classification rejected', () => {
  const invalid = structuredClone(prediction);
  invalid.data_coverage.coverage_level =
    'within_reference_coverage';

  assert.throws(() =>
    validateMLPrediction(invalid, input, options)
  );
});

test('Incorrect coverage record count rejected', () => {
  const invalid = structuredClone(prediction);
  invalid.data_coverage.country_disaster_training_records = 50;

  assert.throws(() =>
    validateMLPrediction(invalid, input, options)
  );
});

test('Automatic allocation rejected', () => {
  assert.throws(() => validateMLPrediction({
    ...prediction,
    automatic_resource_allocation: true,
  }, input, options));
});

test('Severity modification rejected', () => {
  assert.throws(() => validateMLPrediction({
    ...prediction,
    severity_assessment_modified: true,
  }, input, options));
});

test('Database modification rejected', () => {
  assert.throws(() => validateMLPrediction({
    ...prediction,
    database_updated: true,
  }, input, options));
});

test('Missing model warnings rejected', () => {
  assert.throws(() => validateMLPrediction({
    ...prediction,
    warnings: [],
  }, input, options));
});

test('Null API response rejected', () => {
  assert.throws(() => validateMLStatus(null));
});

console.log('\n========================================');
console.log(`ALL ${passed} ML SERVICE TESTS PASSED`);
console.log('========================================');