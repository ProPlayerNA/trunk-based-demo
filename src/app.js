import { createServer } from 'node:http';
import { greet } from './greet.js';

export function createApp() {
  return createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').searchParams.get('name');
    // text/plain so the echoed name can never be rendered as HTML
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(`${greet(name)}\n`);
  });
}
