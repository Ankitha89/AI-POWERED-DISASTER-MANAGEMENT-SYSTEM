import assert from 'node:assert/strict';

import {
  validateVillageVerificationResponse,
} from '../src/services/villageVerificationService';


const DISASTER_ID =
  '900d5fb1-3169-4734-9828-b0aed680c621';


function createValidResponse() {

  return {
    status: 'success',

    data: {

      disaster_id: DISASTER_ID,

      disaster_name: 'TEST - Ballari Flood',

      disaster_status: 'active',

      total_villages: 2,

      verified_count: 2,

      blocked_count: 0,

      pending_update_count: 0,

      all_ground_reports_verified: true,

      verification_only: true,

      allocation_readiness_checked: false,

      verified_villages: [

        {
          village_id: 'village-a',
          village_name: 'TEST Village A',
          approved_report_id: 'report-a',
          verification_status: 'approved',
          verified_by: 'government-user',
          verified_at: '2026-12-10T10:00:00Z',
          pending_update: false,
          severity: 'Critical',
          severity_score: 8.12,
        },

        {
          village_id: 'village-b',
          village_name: 'TEST Village B',
          approved_report_id: 'report-b',
          verification_status: 'approved',
          verified_by: 'government-user',
          verified_at: '2026-12-10T10:00:00Z',
          pending_update: false,
          severity: 'Moderate',
          severity_score: 3.95,
        },

      ],

      blocked_villages: [] as {
        village_id: string;
        village_name: string;
        reason: string;
      }[],

    },

  };

}


let passed = 0;


function test(
  name: string,
  callback: () => void
) {

  callback();

  passed += 1;

  console.log(`PASSED: ${name}`);

}


// TEST 1: Valid verified villages

test('Valid verified villages accepted', () => {

  const result =
    validateVillageVerificationResponse(
      createValidResponse(),
      DISASTER_ID
    );

  assert.equal(result.verified_count, 2);

  assert.equal(
    result.verified_villages[0].severity_score,
    8.12
  );

});


// TEST 2: Partially verified disaster

test('Partially verified villages accepted', () => {

  const response = createValidResponse();

  response.data.total_villages = 3;

  response.data.blocked_count = 1;

  response.data.all_ground_reports_verified = false;

  response.data.blocked_villages.push({
    village_id: 'village-c',
    village_name: 'TEST Village C',
    reason: 'No approved ground report',
  });

  const result =
    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  assert.equal(result.verified_count, 2);

  assert.equal(result.blocked_count, 1);

});


// TEST 3: Empty disaster

test('Empty disaster accepted', () => {

  const response = createValidResponse();

  response.data.total_villages = 0;

  response.data.verified_count = 0;

  response.data.verified_villages = [];

  response.data.all_ground_reports_verified = false;

  const result =
    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  assert.equal(result.total_villages, 0);

});


// TEST 4: Pending ground report update

test('Pending ground report update accepted', () => {

  const response = createValidResponse();

  response.data.verified_villages[0]
    .pending_update = true;

  response.data.pending_update_count = 1;

  const result =
    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  assert.equal(result.pending_update_count, 1);

});


// TEST 5: Incorrect disaster ID

test('Incorrect disaster ID rejected', () => {

  assert.throws(() => {

    validateVillageVerificationResponse(
      createValidResponse(),
      'incorrect-disaster-id'
    );

  });

});


// TEST 6: Negative severity score

test('Negative severity score rejected', () => {

  const response = createValidResponse();

  response.data.verified_villages[0]
    .severity_score = -1;

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 7: Severity score above 10

test('Severity score above 10 rejected', () => {

  const response = createValidResponse();

  response.data.verified_villages[0]
    .severity_score = 11;

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 8: Invalid severity classification

test('Invalid severity classification rejected', () => {

  const response = createValidResponse();

  response.data.verified_villages[0]
    .severity = 'Extreme';

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 9: Missing approved report reference

test('Missing approved report ID rejected', () => {

  const response = createValidResponse();

  response.data.verified_villages[0]
    .approved_report_id = '';

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 10: Invalid verification timestamp

test('Invalid verification timestamp rejected', () => {

  const response = createValidResponse();

  response.data.verified_villages[0]
    .verified_at = 'invalid-date';

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 11: Duplicate village

test('Duplicate village rejected', () => {

  const response = createValidResponse();

  response.data.verified_villages[1]
    .village_id = 'village-a';

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 12: Incorrect village counts

test('Inconsistent village counts rejected', () => {

  const response = createValidResponse();

  response.data.total_villages = 5;

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 13: Incorrect safety flags

test('Incorrect safety flags rejected', () => {

  const response = createValidResponse();

  response.data.allocation_readiness_checked = true;

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 14: Incorrect pending update count

test('Inconsistent pending updates rejected', () => {

  const response = createValidResponse();

  response.data.pending_update_count = 1;

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


// TEST 15: Conflicting village records

test('Conflicting village records rejected', () => {

  const response = createValidResponse();

  response.data.total_villages = 3;

  response.data.blocked_count = 1;

  response.data.all_ground_reports_verified = false;

  response.data.blocked_villages.push({
    village_id: 'village-a',
    village_name: 'TEST Village A',
    reason: 'Conflicting verification',
  });

  assert.throws(() => {

    validateVillageVerificationResponse(
      response,
      DISASTER_ID
    );

  });

});


console.log('\n' + '='.repeat(60));

console.log(
  `ALL ${passed} VILLAGE VERIFICATION TESTS PASSED`
);

console.log('='.repeat(60));