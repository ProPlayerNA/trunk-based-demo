import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../../src/app.js';

// Boots the real HTTP server on a random port and talks to it over the network.
let server, base;
before(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('GET /?name=Ada greets by name', async () => {
  const res = await fetch(`${base}/?name=Ada`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/plain/);
  assert.equal(await res.text(), 'Hello, Ada!\n');
});

test('GET / greets the world', async () => {
  assert.equal(await (await fetch(base)).text(), 'Hello, world!\n');
});

test('HTML in the name is returned as plain text', async () => {
  const res = await fetch(`${base}/?name=${encodeURIComponent('<b>x</b>')}`);
  assert.match(res.headers.get('content-type'), /^text\/plain/);
});
