import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAU, parseEntries, randomIndex, spinDestination, winnerAtRotation } from '../wheel-math.js';
test('the selected winner stops beneath the pointer after repeated rotations', () => {
  for (const count of [1, 2, 7, 30, 200]) for (let index = 0; index < count; index++) {
    for (const start of [0, .5, 6.27, TAU * 15 + .8]) {
      const end = spinDestination(start, index, count);
      assert.equal(winnerAtRotation(end, count), index);
      assert.ok(end - start >= TAU * 6);
    }
  }
});
test('random sampling rejects overflow values instead of biasing the winner', () => {
  let calls = 0;
  assert.equal(randomIndex(3, sample => { sample[0] = ++calls === 1 ? 4294967295 : 4; }), 1);
  assert.equal(calls, 2);
  assert.equal(randomIndex(1, sample => { sample[0] = 4294967295; }), 0);
  assert.throws(() => randomIndex(0), RangeError);
});
test('blank lines are omitted, duplicate fields remain, and inputs are bounded', () => {
  assert.deepEqual(parseEntries(' A\r\n\n B\nA '), ['A', 'B', 'A']);
  assert.equal(parseEntries('name\n'.repeat(250)).length, 200);
  assert.equal(parseEntries('x'.repeat(500))[0].length, 80);
});
