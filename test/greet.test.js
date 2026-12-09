import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greet } from '../src/greet.js';

const on = { FLAG_PERSONALIZED_GREETING: 'true' };
const off = { FLAG_PERSONALIZED_GREETING: 'false' };

test('flag off: greets the world', () => assert.equal(greet('Ada', off), 'Hello, world!'));
test('flag on: greets by name', () => assert.equal(greet('Ada', on), 'Hello, Ada!'));
test('flag on, no name: falls back', () => assert.equal(greet(null, on), 'Hello, world!'));
