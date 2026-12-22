import assert from 'node:assert/strict';

import { mapDisasterData } from '../src/services/dataMapper';

import type {
  SupabaseDisasterData,
} from '../src/types/supabase';

const emptyResponse: SupabaseDisasterData = {
  disasters: [],
  affected_villages: [],
  relief_centres: [],
  roads: [],
  inventory: [],
};

console.log('\nTesting empty database response...\n');

const result = mapDisasterData(emptyResponse);

assert.deepEqual(result.disasters, []);
console.log('PASS: No disaster records');

assert.deepEqual(result.villages, []);
console.log('PASS: No affected village records');

assert.deepEqual(result.reliefCentres, []);
console.log('PASS: No relief centre records');

assert.deepEqual(result.roads, []);
console.log('PASS: No road records');

assert.deepEqual(result.resources, []);
console.log('PASS: No inventory records');

console.log('\nALL EMPTY DATA MAPPING TESTS PASSED.');