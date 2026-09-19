import { readFileSync } from 'node:fs';
const base = JSON.parse(readFileSync(new URL('./run-sample.json', import.meta.url)));
const advA = { reroll: { op: '<=', value: 2, limit: 3 }, explode: { op: '>=', value: 6, limit: 3 }, selection: { mode: 'drop_lowest', count: 1 }, critical: { basis: 'natural', op: '>=', value: 6 } };
const post = async (body) => { const r = await fetch('http://127.0.0.1:5231/api/simulation/distribution', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: (await r.text()).slice(0, 300) }; };
console.log('advA 2000:', JSON.stringify(await post({ input: base.input, spec: { ...base.spec, advanced: advA }, seed: 42, trials: 2000, sandboxState: { actor: {}, target: {} }, elapsedTicks: 0 })));
console.log('advA 10:', JSON.stringify(await post({ input: base.input, spec: { ...base.spec, advanced: advA }, seed: 42, trials: 10, sandboxState: { actor: {}, target: {} }, elapsedTicks: 0 })));
console.log('plain 0:', JSON.stringify(await post({ input: base.input, spec: base.spec, seed: 42, trials: 0 })));
console.log('plain 2001:', JSON.stringify(await post({ input: base.input, spec: base.spec, seed: 42, trials: 2001 })));
