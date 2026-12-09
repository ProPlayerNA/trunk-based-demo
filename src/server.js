import { createServer } from 'node:http';
import { greet } from './greet.js';

const port = Number(process.env.PORT ?? 3000);
createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').searchParams.get('name');
  res.end(`${greet(name)}\n`);
}).listen(port, () => console.log(`listening on :${port}`));
