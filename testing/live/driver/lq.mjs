// Sends operator code (stdin) to the live driver and prints the JSON reply.
// Uses node:http rather than fetch: undici imposes a 300s headers timeout, which
// made a slow-but-healthy mission step look like a client failure. A mission step
// can legitimately run for many minutes, so no timeout is applied here.
import { readFileSync } from 'node:fs';
import http from 'node:http';

const config = JSON.parse(readFileSync(new URL('./live-driver.json', import.meta.url), 'utf8'));
let code = '';
for await (const chunk of process.stdin) code += chunk;

const raw = await new Promise((resolve, reject) => {
  const request = http.request(
    {
      host: '127.0.0.1',
      port: config.port,
      path: '/run',
      method: 'POST',
      headers: {
        'x-token': config.token,
        'content-type': 'text/plain; charset=utf-8',
        'content-length': Buffer.byteLength(code),
      },
    },
    (response) => {
      let data = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { data += chunk; });
      response.on('end', () => resolve(data));
    },
  );
  request.on('error', reject);
  request.setTimeout(0);
  request.end(code);
});

const body = JSON.parse(raw);
console.log(body.ok ? JSON.stringify(body.value, null, 1) : `ERROR\n${body.error}`);
process.exitCode = body.ok ? 0 : 1;
