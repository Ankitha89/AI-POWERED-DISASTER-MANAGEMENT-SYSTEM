import assert from 'node:assert/strict';

import {
  validateMonitoringResponse,
} from '../src/services/monitoringService';

import type {
  DisasterMonitoringResponse,
} from '../src/types/monitoring';


const disasterId =
  '900d5fb1-3169-4734-9828-b0aed680c621';


// Create a simulated valid API response

function createResponse(): DisasterMonitoringResponse {

  return {

    status: 'Monitoring Completed',

    disaster_id: disasterId,

    disaster_name: 'TEST - Ballari Flood',

    monitoring_mode: 'Database-driven Hybrid',

    monitoring_time: new Date().toISOString(),

    monitored_locations: 1,

    monitoring_results: [

      {

        village_id: 'test-village-id',

        disaster_type: 'Flood',

        location: 'TEST Village A',

        monitoring_time: new Date().toISOString(),

        rainfall_24h: 0,

        rainfall_risk: 'Low',

        river_discharge: [
          {
            date: '2026-12-11',
            discharge_m3s: 12.5,
          },
        ],

        population_affected: 850,

        injured_people: 70,

        infrastructure_damage: 8.5,

        hazard_intensity: 9,

        monitoring_type: 'Hybrid',

        monitoring_errors: [],

        report_status: 'Verified Ground Report',

        verification_status: 'Verified Ground Report',

        ground_report_verified: true,

        pending_update: false,

        approved_report_id: 'test-report-id',

        verified_by: 'test-government-id',

        verified_at: new Date().toISOString(),

        severity: 'Critical',

        severity_score: 8.12,

        verification_reason: null,

        eligible_for_automatic_allocation: false,

      },

    ],

    skipped_locations: [],

    failed_locations: [],

    complete_ground_reports: 1,

    verified_ground_reports: 1,

    pending_ground_reports: [],

    pending_update_count: 0,

    all_ground_reports_verified: true,

    village_verification_statuses: [],

    inventory_data: null,

    inventory_error: null,

    automatic_allocation_enabled: false,

    allocation_result: null,

  };

}


// Test 1: Valid monitoring response

{
  const response = createResponse();

  const result = validateMonitoringResponse(
    response,
    disasterId
  );

  assert.equal(result.monitored_locations, 1);

  console.log('PASS 1: Valid monitoring response');
}


// Test 2: Actual zero rainfall

{
  const response = createResponse();

  const result = validateMonitoringResponse(
    response,
    disasterId
  );

  assert.equal(
    result.monitoring_results[0].rainfall_24h,
    0
  );

  console.log('PASS 2: Zero rainfall preserved');
}


// Test 3: Unavailable weather data

{
  const response = createResponse();

  response.status =
    'Monitoring Completed With Warnings';

  response.monitoring_results[0].rainfall_24h = null;

  response.monitoring_results[0].rainfall_risk = null;

  response.monitoring_results[0].river_discharge = [];

  response.monitoring_results[0].monitoring_errors = [
    'Weather data unavailable',
  ];

  const result = validateMonitoringResponse(
    response,
    disasterId
  );

  assert.equal(
    result.monitoring_results[0].rainfall_24h,
    null
  );

  console.log('PASS 3: Unavailable weather accepted');
}


// Test 4: Unverified ground report

{
  const response = createResponse();

  const village = response.monitoring_results[0];

  Object.assign(village, {

    monitoring_type: 'Automatic',

    ground_report_verified: false,

    verification_status: 'Awaiting Ground Report',

    report_status: 'Awaiting Ground Report',

    population_affected: null,

    injured_people: null,

    infrastructure_damage: null,

    hazard_intensity: null,

    severity: null,

    severity_score: null,

    approved_report_id: null,

    verified_by: null,

    verified_at: null,

  });

  response.status =
    'Monitoring Completed With Warnings';

  response.complete_ground_reports = 0;

  response.verified_ground_reports = 0;

  response.all_ground_reports_verified = false;

  const result = validateMonitoringResponse(
    response,
    disasterId
  );

  assert.equal(
    result.monitoring_results[0].severity,
    null
  );

  console.log('PASS 4: Unverified assessment handled');
}


// Test 5: Reject incorrect disaster ID

{
  assert.throws(() => {

    validateMonitoringResponse(
      createResponse(),
      'incorrect-disaster-id'
    );

  });

  console.log('PASS 5: Incorrect disaster ID rejected');
}


// Test 6: Reject negative rainfall

{
  const response = createResponse();

  response.monitoring_results[0].rainfall_24h = -10;

  assert.throws(() => {

    validateMonitoringResponse(response, disasterId);

  });

  console.log('PASS 6: Negative rainfall rejected');
}


// Test 7: Reject missing verification details

{
  const response = createResponse();

  response.monitoring_results[0].approved_report_id =
    null;

  assert.throws(() => {

    validateMonitoringResponse(response, disasterId);

  });

  console.log('PASS 7: Invalid verification rejected');
}


// Test 8: Reject incorrect monitoring count

{
  const response = createResponse();

  response.monitored_locations = 5;

  assert.throws(() => {

    validateMonitoringResponse(response, disasterId);

  });

  console.log('PASS 8: Incorrect location count rejected');
}


// Test 9: Reject automatic allocation

{
  const response = {

    ...createResponse(),

    automatic_allocation_enabled: true,

  };

  assert.throws(() => {

    validateMonitoringResponse(response, disasterId);

  });

  console.log('PASS 9: Automatic allocation rejected');
}


// Test 10: No valid monitoring locations

{
  const response = createResponse();

  response.status = 'No Valid Monitoring Locations';

  response.monitored_locations = 0;

  response.monitoring_results = [];

  const result = validateMonitoringResponse(
    response,
    disasterId
  );

  assert.equal(result.monitored_locations, 0);

  console.log('PASS 10: Empty monitoring results accepted');
}


// Test 11: Reject unverified severity

{
  const response = createResponse();

  response.monitoring_results[0].ground_report_verified =
    false;

  assert.throws(() => {

    validateMonitoringResponse(response, disasterId);

  });

  console.log('PASS 11: Unverified severity rejected');
}


// Test 12: Reject impossible injury count

{
  const response = createResponse();

  response.monitoring_results[0].injured_people = 1000;

  assert.throws(() => {

    validateMonitoringResponse(response, disasterId);

  });

  console.log('PASS 12: Invalid injury count rejected');
}


console.log(
  '\nALL MONITORING RESPONSE VALIDATION TESTS PASSED'
);