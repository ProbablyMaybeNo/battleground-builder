import { readFileSync } from 'node:fs';
const base = JSON.parse(readFileSync(new URL('./run-sample.json', import.meta.url)));
const advA = { reroll: { op: '<=', value: 2, limit: 3 }, explode: { op: '>=', value: 6, limit: 3 }, selection: { mode: 'drop_lowest', count: 1 }, critical: { basis: 'natural', op: '>=', value: 6 } };
const errs = {};
for (let seed = 1; seed <= 300; seed++) { const r = await fetch('http://127.0.0.1:5231/api/simulation/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input: base.input, spec: { ...base.spec, advanced: advA }, seed }) }); if (!r.ok) { const t = await r.text(); errs[t] = (errs[t] || []).concat(seed); } }
console.log(JSON.stringify(Object.fromEntries(Object.entries(errs).map(([k, v]) => [k, v.length + ' seeds e.g. ' + v.slice(0, 4).join(',')])), null, 1));
