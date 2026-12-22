import assert from 'node:assert/strict';

import {
  validateVillageInput,
} from '../src/services/villageService';


const DISASTER_ID =
  '900d5fb1-3169-4734-9828-b0aed680c621';


function validInput() {

  return {
    disaster_id: DISASTER_ID,
    village_name: 'TEST Registration Village',
    district: 'Ballari',
    population: 500,
    latitude: 15.1394,
    longitude: 76.9214,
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


// TEST 1: Valid village registration

test('Valid village accepted', () => {

  const result = validateVillageInput(
    validInput()
  );

  assert.equal(
    result.village_name,
    'TEST Registration Village'
  );

  assert.equal(result.population, 500);

  assert.equal(result.disaster_id, DISASTER_ID);

});


// TEST 2: Missing village name

test('Missing village name rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      village_name: '',
    })
  );

});


// TEST 3: Whitespace-only village name

test('Blank village name rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      village_name: '   ',
    })
  );

});


// TEST 4: Missing disaster ID

test('Missing disaster ID rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      disaster_id: '',
    })
  );

});


// TEST 5: Invalid disaster ID

test('Invalid disaster ID rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      disaster_id: 'invalid-id',
    })
  );

});


// TEST 6: Negative population

test('Negative population rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      population: -100,
    })
  );

});


// TEST 7: Decimal population

test('Decimal population rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      population: 100.5,
    })
  );

});


// TEST 8: Unknown population

test('Unknown population remains NULL', () => {

  const result = validateVillageInput({
    ...validInput(),
    population: null,
  });

  assert.equal(result.population, null);

});


// TEST 9: Zero population

test('Zero population accepted', () => {

  const result = validateVillageInput({
    ...validInput(),
    population: 0,
  });

  assert.equal(result.population, 0);

});


// TEST 10: Population exceeds database limit

test('Excessive population rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      population: 2147483648,
    })
  );

});


// TEST 11: Invalid latitude

test('Invalid latitude rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      latitude: 95,
    })
  );

});


// TEST 12: Invalid longitude

test('Invalid longitude rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      longitude: 190,
    })
  );

});


// TEST 13: Incomplete coordinates

test('Incomplete coordinates rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      latitude: 15.1394,
      longitude: null,
    })
  );

});


// TEST 14: Unknown coordinates

test('Unknown coordinates accepted', () => {

  const result = validateVillageInput({
    ...validInput(),
    latitude: null,
    longitude: null,
  });

  assert.equal(result.latitude, null);

  assert.equal(result.longitude, null);

});


// TEST 15: Excessively long village name

test('Long village name rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      village_name: 'A'.repeat(151),
    })
  );

});


// TEST 16: Excessively long district name

test('Long district name rejected', () => {

  assert.throws(() =>
    validateVillageInput({
      ...validInput(),
      district: 'A'.repeat(151),
    })
  );

});


// TEST 17: Input whitespace normalization

test('Input whitespace removed', () => {

  const result = validateVillageInput({
    ...validInput(),
    village_name: '  Test Village  ',
    district: '  Ballari  ',
  });

  assert.equal(
    result.village_name,
    'Test Village'
  );

  assert.equal(result.district, 'Ballari');

});


// TEST 18: Protected assessment fields

test('Protected assessment fields excluded', () => {

  const unsafeInput = {

    ...validInput(),

    affected_population: 450,

    injured_people: 50,

    infrastructure_damage: 9,

    hazard_intensity: 10,

    severity: 'critical',

    approved_report_id: 'fake-report-id',

    id: 'fake-village-id',

    created_at: '2026-12-11',

  };

  const result =
    validateVillageInput(unsafeInput);

  const protectedFields = [

    'affected_population',

    'injured_people',

    'infrastructure_damage',

    'hazard_intensity',

    'severity',

    'approved_report_id',

    'id',

    'created_at',

  ];

  for (const field of protectedFields) {

    assert.equal(
      Object.prototype.hasOwnProperty.call(
        result,
        field
      ),
      false
    );

  }

});


// TEST 19: Exact registration payload

test('Only permitted fields included', () => {

  const result = validateVillageInput(
    validInput()
  );

  assert.deepEqual(
    Object.keys(result).sort(),
    [
      'disaster_id',
      'village_name',
      'district',
      'population',
      'latitude',
      'longitude',
    ].sort()
  );

});


console.log('\n' + '='.repeat(60));

console.log(
  `ALL ${passed} VILLAGE REGISTRATION TESTS PASSED`
);

console.log('='.repeat(60));