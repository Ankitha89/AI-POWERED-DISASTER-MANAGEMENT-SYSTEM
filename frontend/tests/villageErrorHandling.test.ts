import assert from 'node:assert/strict';

import {
  getVillageErrorMessage,
} from '../src/services/villageService';

let passed = 0;

function test(name: string, run: () => void) {
  run();
  passed++;
  console.log(`PASS: ${name}`);
}

const duplicateError = {
  code: '23505',
  message:
    'duplicate key value violates unique constraint "uq_affected_villages_identity"',
};


// Test 1: Duplicate registration

test('Duplicate registration message', () => {

  assert.equal(
    getVillageErrorMessage(duplicateError, 'create'),
    'This village is already registered under the selected disaster and district.'
  );

});


// Test 2: Duplicate village update

test('Duplicate update message', () => {

  assert.equal(
    getVillageErrorMessage(duplicateError, 'update'),
    'Another village with this name already exists under the selected disaster and district.'
  );

});


// Test 3: Unrelated unique constraint

test('Preserve unrelated unique constraint error', () => {

  const error = {
    code: '23505',
    message: 'Duplicate primary key',
  };

  assert.equal(
    getVillageErrorMessage(error, 'create'),
    error.message
  );

});


// Test 4: Permission denied

test('Preserve permission error', () => {

  const error = {
    code: '42501',
    message: 'Permission denied',
  };

  assert.equal(
    getVillageErrorMessage(error, 'update'),
    error.message
  );

});


// Test 5: Check constraint violation

test('Preserve validation constraint error', () => {

  const error = {
    code: '23514',
    message: 'Population constraint violated',
  };

  assert.equal(
    getVillageErrorMessage(error, 'update'),
    error.message
  );

});


// Test 6: Registration fallback

test('Registration fallback message', () => {

  assert.equal(
    getVillageErrorMessage({}, 'create'),
    'Unable to register village.'
  );

});


// Test 7: Update fallback

test('Update fallback message', () => {

  assert.equal(
    getVillageErrorMessage({}, 'update'),
    'Unable to update village details.'
  );

});


// Test 8: Index name without duplicate error code

test('Do not misclassify unrelated errors', () => {

  const error = {
    code: 'XX000',
    message: 'Error involving uq_affected_villages_identity',
  };

  assert.equal(
    getVillageErrorMessage(error, 'create'),
    error.message
  );

});


// Test 9: Duplicate code without message

test('Handle missing database error message', () => {

  assert.equal(
    getVillageErrorMessage(
      { code: '23505' },
      'create'
    ),
    'Unable to register village.'
  );

});


console.log(`\nAll ${passed} village error handling tests passed.`);