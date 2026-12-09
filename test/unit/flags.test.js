import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEnabled, staleFlags } from '../../src/flags.js';

const defs = { beta: { enabled: false, remove_by: '2027-01-01' } };

test('uses the default when no override is set', () => assert.equal(isEnabled('beta', {}, defs), false));
test('env override wins over the default', () => assert.equal(isEnabled('beta', { FLAG_BETA: 'true' }, defs), true));
test('unknown flags fail loudly', () => assert.throws(() => isEnabled('nope', {}, defs), /Unknown flag/));
test('flags past remove_by are reported', () => {
  assert.deepEqual(staleFlags(defs, '2026-12-31'), []);
  assert.deepEqual(staleFlags(defs, '2027-01-02'), ['beta']);
});
