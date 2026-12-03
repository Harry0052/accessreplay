import assert from 'node:assert/strict';
import test from 'node:test';
import { difference, finding } from '../web/replay.mjs';
import { readFile } from 'node:fs/promises';

const raw = await readFile(new URL('../fixtures/journeys/checkout.journey.json', import.meta.url), 'utf8');
const oracle = JSON.parse(raw);
test('recorded oracle checkpoint does not diverge from itself', () => {
  const actual = oracle.steps[0];
  const expected = actual.expect;
  assert.equal(difference({ expected, observed: { ...expected } }), null);
  assert.equal(finding({ status: 'pass', checkpoints: [] }), 'Pass. No checkpoint diverged.');
});
test('non-evaluated timeout is not represented as a regression', () => {
  assert.match(finding({ status: 'timeout', category: 'application_timeout', checkpoints: [] }), /Not scored/);
});
