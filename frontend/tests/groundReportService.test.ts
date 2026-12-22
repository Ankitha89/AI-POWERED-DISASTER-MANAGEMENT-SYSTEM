import assert from 'node:assert/strict';

import {
  validateGroundReportInput,
  validateVerificationInput,
  validateGroundReport,
} from '../src/services/groundReportService';

import type {
  GroundReport,
  GroundReportInput,
} from '../src/types/groundReports';

const villageId =
  '0fbc0b50-9922-4ad4-9816-5c6aa6023d84';

const disasterId =
  '900d5fb1-3169-4734-9828-b0aed680c621';

const input: GroundReportInput = {
  village_id: villageId,
  affected_population: 850,
  injured_people: 70,
  infrastructure_damage: 8.5,
  hazard_intensity: 9,
  description: 'Test ground report',
};

let passed = 0;

function test(name: string, run: () => void) {
  run();
  passed++;
  console.log(`PASS: ${name}`);
}

test('Valid ground report', () => {
  assert.deepEqual(
    validateGroundReportInput(input, 1000),
    input
  );
});

test('Unknown village population allowed', () => {
  assert.doesNotThrow(() =>
    validateGroundReportInput(input, null)
  );
});

test('Invalid village ID rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, village_id: 'invalid' },
      1000
    )
  );
});

test('Negative affected population rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, affected_population: -1 },
      1000
    )
  );
});

test('Decimal population rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, affected_population: 850.5 },
      1000
    )
  );
});

test('Affected population exceeds total population', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, affected_population: 1100 },
      1000
    )
  );
});

test('Negative injuries rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, injured_people: -1 },
      1000
    )
  );
});

test('Injuries exceed affected population', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, injured_people: 900 },
      1000
    )
  );
});

test('Invalid infrastructure damage rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, infrastructure_damage: 11 },
      1000
    )
  );
});

test('Invalid hazard intensity rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, hazard_intensity: -1 },
      1000
    )
  );
});

test('Non-finite score rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, hazard_intensity: Infinity },
      1000
    )
  );
});

test('Zero values accepted', () => {
  assert.doesNotThrow(() =>
    validateGroundReportInput(
      {
        ...input,
        affected_population: 0,
        injured_people: 0,
        infrastructure_damage: 0,
        hazard_intensity: 0,
      },
      1000
    )
  );
});

test('Long description rejected', () => {
  assert.throws(() =>
    validateGroundReportInput(
      { ...input, description: 'a'.repeat(2001) },
      1000
    )
  );
});

test('Description whitespace trimmed', () => {
  const result = validateGroundReportInput(
    { ...input, description: '  Flood damage  ' },
    1000
  );

  assert.equal(result.description, 'Flood damage');
});

test('Approval without notes accepted', () => {
  assert.doesNotThrow(() =>
    validateVerificationInput('approved')
  );
});

test('Rejection without reason rejected', () => {
  assert.throws(() =>
    validateVerificationInput('rejected')
  );
});

test('Blank rejection reason rejected', () => {
  assert.throws(() =>
    validateVerificationInput('rejected', '   ')
  );
});

test('Valid rejection reason accepted', () => {
  const result = validateVerificationInput(
    'rejected',
    '  Incorrect population count  '
  );

  assert.equal(
    result.notes,
    'Incorrect population count'
  );
});

test('Long verification notes rejected', () => {
  assert.throws(() =>
    validateVerificationInput(
      'approved',
      'a'.repeat(2001)
    )
  );
});

const report: GroundReport = {
  ...input,
  id: '11111111-1111-4111-8111-111111111111',
  disaster_id: disasterId,
  description: 'Test report',
  submitted_by:
    '22222222-2222-4222-8222-222222222222',
  submitted_at: '2026-12-16T10:00:00Z',
  status: 'pending',
  verified_by: null,
  verified_at: null,
  verification_notes: null,
};

test('Valid pending report accepted', () => {
  assert.doesNotThrow(() =>
    validateGroundReport(report)
  );
});

test('Pending report with verification metadata rejected', () => {
  assert.throws(() =>
    validateGroundReport({
      ...report,
      verified_by: report.submitted_by,
    })
  );
});

test('Approved report without verifier rejected', () => {
  assert.throws(() =>
    validateGroundReport({
      ...report,
      status: 'approved',
    })
  );
});

test('Valid approved report accepted', () => {
  assert.doesNotThrow(() =>
    validateGroundReport({
      ...report,
      status: 'approved',
      verified_by: report.submitted_by,
      verified_at: '2026-12-16T11:00:00Z',
    })
  );
});

test('Rejected report without reason rejected', () => {
  assert.throws(() =>
    validateGroundReport({
      ...report,
      status: 'rejected',
      verified_by: report.submitted_by,
      verified_at: '2026-12-16T11:00:00Z',
    })
  );
});

test('Valid rejected report accepted', () => {
  assert.doesNotThrow(() =>
    validateGroundReport({
      ...report,
      status: 'rejected',
      verified_by: report.submitted_by,
      verified_at: '2026-12-16T11:00:00Z',
      verification_notes: 'Incorrect assessment',
    })
  );
});

console.log(`\nSUCCESS: All ${passed} tests passed.`);