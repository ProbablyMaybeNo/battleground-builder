import { readFileSync } from 'node:fs';
const base = JSON.parse(readFileSync(new URL('./run-sample.json', import.meta.url)));
const post = async (body) => { const r = await fetch('http://127.0.0.1:5231/api/simulation/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); try { return { ok: r.ok, data: JSON.parse(t) }; } catch { return { ok: false, data: t }; } };
const out = {};
// A: legacy toggles on the saved 3d6+1>=10
for (const [k, eff] of [['base', { explode_max: false, reroll_ones: false }], ['reroll', { explode_max: false, reroll_ones: true }], ['explode', { explode_max: true, reroll_ones: false }]]) {
  const r = await post({ input: base.input, spec: { ...base.spec, effects: eff }, seed: 42 });
  const a = r.data.result?.audit; out[k] = r.ok ? { rolls: r.data.result.rolls, score: r.data.result.score, success: r.data.result.success, original: a?.original, after: a?.after_face_rerolls, bonus: a?.explosion_bonus } : r.data;
}
// B: advanced sum config
const advA = { reroll: { op: '<=', value: 2, limit: 3 }, explode: { op: '>=', value: 6, limit: 3 }, selection: { mode: 'drop_lowest', count: 1 }, critical: { basis: 'natural', op: '>=', value: 6 } };
const goodA = [];
for (let seed = 1; seed <= 300 && goodA.length < 5; seed++) {
  const r = await post({ input: base.input, spec: { ...base.spec, advanced: advA }, seed });
  if (!r.ok) continue;
  const ad = r.data.result.audit.advanced;
  const rerolled = ad.rerolls.some(x => x.length > 1), exploded = ad.explosions.length > 0;
  if (rerolled && exploded && ad.critical) goodA.push({ seed, steps: ad.steps, score: r.data.result.score, success: r.data.result.success });
}
out.goodA = goodA;
let errA = 0; for (let seed = 1; seed <= 300; seed++) { const r = await post({ input: base.input, spec: { ...base.spec, advanced: advA }, seed }); if (!r.ok) errA++; }
out.errA = errA;
// C: count successes pool with cancellation and total critical
const specC = { dice: { mode: 'count_successes', count: 5, sides: 6 }, modifier: 0, target: { op: '>=', value: 2 }, success_pool: { threshold: 4, required: 2 }, effects: { reroll_ones: false, explode_max: false }, advanced: { cancellation: { face: 1, count: 1 }, critical: { basis: 'total', op: '>=', value: 3 } } };
const goodC = [];
for (let seed = 1; seed <= 300 && goodC.length < 5; seed++) {
  const r = await post({ input: base.input, spec: specC, seed });
  if (!r.ok) { out.errC = r.data; break; }
  const ad = r.data.result.audit.advanced;
  if (ad.canceled >= 1) goodC.push({ seed, steps: ad.steps, score: r.data.result.score, success: r.data.result.success, critical: ad.critical });
}
out.goodC = goodC;
console.log(JSON.stringify(out, null, 1));
