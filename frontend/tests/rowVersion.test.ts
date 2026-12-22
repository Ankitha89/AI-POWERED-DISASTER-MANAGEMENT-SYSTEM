import assert from 'node:assert/strict';

import {
  validateRowVersion,
} from '../src/services/dataMapper';

let passed = 0;

function test(
  name: string,
  action: () => void
) {
  action();
  passed++;
  console.log(`PASS: ${name}`);
}


// Valid versions

test('Accept initial version', () => {
  assert.equal(validateRowVersion(1), 1);
});

test('Accept incremented version', () => {
  assert.equal(validateRowVersion(2), 2);
});

test('Accept higher version', () => {
  assert.equal(validateRowVersion(100), 100);
});

test('Accept maximum PostgreSQL integer', () => {
  assert.equal(
    validateRowVersion(2147483647),
    2147483647
  );
});


// Invalid versions

const invalidVersions: [string, unknown][] = [
  ['zero', 0],
  ['negative number', -1],
  ['decimal number', 1.5],
  ['null', null],
  ['undefined', undefined],
  ['numeric string', '2'],
  ['NaN', NaN],
  ['Infinity', Infinity],
  ['boolean', true],
  ['object', {}],
  ['integer overflow', 2147483648],
];

for (const [name, value] of invalidVersions) {
  test(`Reject ${name}`, () => {
    assert.throws(
      () => validateRowVersion(value),
      /Invalid village row version/
    );
  });
}

console.log(
  `\nAll ${passed} row version tests passed.`
);