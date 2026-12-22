import assert from 'node:assert/strict';

import {
  validateVillageUpdate,
} from '../src/services/villageService';

import type {
  SupabaseVillage,
} from '../src/types/supabase';


const existingVillage: SupabaseVillage = {

  id: '0fbc0b50-9922-4ad4-9816-5c6aa6023d84',

  disaster_id: '900d5fb1-3169-4734-9828-b0aed680c621',

  village_name: 'TEST Village A',

  district: 'Ballari',

  population: 1000,

  affected_population: 850,

  injured_people: 70,

  infrastructure_damage: 8.5,

  hazard_intensity: 9,

  severity: 'critical',

  approved_report_id: 'test-approved-report',
  row_version: 1,

  latitude: 15.1394,

  longitude: 76.9214,

  created_at: '2026-12-11T10:00:00Z',

};


function validInput() {

  return {

    village_name: 'TEST Village A',

    district: 'Ballari',

    population: 1100,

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

  passed++;

  console.log(`PASSED: ${name}`);

}


// TEST 1: Valid update

test('Valid village update accepted', () => {

  const result = validateVillageUpdate(
    validInput(),
    existingVillage
  );

  assert.equal(result.population, 1100);

  assert.equal(result.village_name, 'TEST Village A');

});


// TEST 2: District update

test('District update accepted', () => {

  const result = validateVillageUpdate(
    {
      ...validInput(),
      district: 'Updated District',
    },
    existingVillage
  );

  assert.equal(result.district, 'Updated District');

});


// TEST 3: Population below affected population

test('Population below affected population rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        population: 849,
      },
      existingVillage
    ),
    /lower than the affected population/
  );

});


// TEST 4: Population equal to affected population

test('Population equal to affected population accepted', () => {

  const result = validateVillageUpdate(
    {
      ...validInput(),
      population: 850,
    },
    existingVillage
  );

  assert.equal(result.population, 850);

});


// TEST 5: Negative population

test('Negative population rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        population: -10,
      },
      existingVillage
    )
  );

});


// TEST 6: Decimal population

test('Decimal population rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        population: 1000.5,
      },
      existingVillage
    )
  );

});


// TEST 7: Unknown population

test('Unknown population remains NULL', () => {

  const result = validateVillageUpdate(
    {
      ...validInput(),
      population: null,
    },
    existingVillage
  );

  assert.equal(result.population, null);

});


// TEST 8: Village renaming

test('Village renaming rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        village_name: 'Renamed Village',
      },
      existingVillage
    ),
    /renaming is temporarily restricted/
  );

});


// TEST 9: Invalid latitude

test('Invalid latitude rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        latitude: 95,
      },
      existingVillage
    )
  );

});


// TEST 10: Invalid longitude

test('Invalid longitude rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        longitude: 200,
      },
      existingVillage
    )
  );

});


// TEST 11: Incomplete coordinates

test('Incomplete coordinates rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      {
        ...validInput(),
        latitude: null,
        longitude: 76.9214,
      },
      existingVillage
    )
  );

});


// TEST 12: Unknown coordinates

test('Unknown coordinates accepted', () => {

  const result = validateVillageUpdate(
    {
      ...validInput(),
      latitude: null,
      longitude: null,
    },
    existingVillage
  );

  assert.equal(result.latitude, null);

  assert.equal(result.longitude, null);

});


// TEST 13: Missing associated disaster

test('Village without disaster rejected', () => {

  assert.throws(() =>
    validateVillageUpdate(
      validInput(),
      {
        ...existingVillage,
        disaster_id: null,
      }
    )
  );

});


// TEST 14: Protected fields excluded

test('Protected assessment fields excluded', () => {

  const unsafeInput = {

    ...validInput(),

    id: 'modified-id',

    disaster_id: 'different-disaster',

    affected_population: 100,

    injured_people: 5,

    infrastructure_damage: 2,

    hazard_intensity: 1,

    severity: 'low',

    approved_report_id: 'modified-report',

    created_at: '2026-01-01',

  };

  const result = validateVillageUpdate(
    unsafeInput,
    existingVillage
  );

  const protectedFields = [

    'id',

    'disaster_id',

    'affected_population',

    'injured_people',

    'infrastructure_damage',

    'hazard_intensity',

    'severity',

    'approved_report_id',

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


// TEST 15: Exact update payload

test('Only permitted update fields included', () => {

  const result = validateVillageUpdate(
    validInput(),
    existingVillage
  );

  assert.deepEqual(
    Object.keys(result).sort(),
    [
      'village_name',
      'district',
      'population',
      'latitude',
      'longitude',
    ].sort()
  );

});


// TEST 16: Existing assessment remains unchanged

test('Existing ground assessment unchanged', () => {

  const original = JSON.stringify(existingVillage);

  validateVillageUpdate(
    validInput(),
    existingVillage
  );

  assert.equal(
    JSON.stringify(existingVillage),
    original
  );

});


console.log('\n' + '='.repeat(60));

console.log(
  `ALL ${passed} VILLAGE UPDATE TESTS PASSED`
);

console.log('='.repeat(60));