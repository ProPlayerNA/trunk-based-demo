import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greet } from '../src/greet.js';

test('greets the world', () => assert.equal(greet('Ada'), 'Hello, world!'));
