// M21-05 - Simulation bridge unavailable (fault injection). Source: simulation/mechanics.ts simulationRequest(): non-JSON body ->
// "The simulation service is unavailable. Start the app with npm run dev."; !ok with JSON -> data.error; a network failure rejects
// fetch before that handling (S11: raw "Failed to fetch"). Faults are injected with page.route on **/api/simulation/**.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const ROUTE = '**/api/simulation/**';
const snap = async () => { const s = await bstate(); const ev = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Combat controls"] summary')].map(x => x.textContent).find(t => /^Full event log/.test(t)) ?? null); return { unit: s.unitHint, target: s.target?.label, latest: s.latest?.summary, eventLog: ev, msgs: s.messages, attack: s.buttons?.['Ranged attack'], scores: s.scores?.[0], resolving: (s.messages ?? []).some(m => /Resolving/.test(m)) }; };
const attack = async () => { const a = await pickText(cc(), 'Active unit', 'Scout #1 / Cyan'); const t = await pickText(cc(), 'Target', 'Scout #4 / Amber'); const b = await press(cbtn('Ranged attack')); await P.waitForTimeout(1200); return { a, t, press: b }; };
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M21-05');

const c1 = {};
await L.step('Recorded setup: load the Summed roll-over reference battle (no automation). Route /api/simulation/* to HTTP 503 (plain-text body); Scout #1 makes a Ranged attack on Scout #4; read the message and compare the battle state before and after', 'With the bridge returning 503, an attack shows the runtime-unavailable message and the battle state is unchanged', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  c1.load = await loadRef('Summed roll-over');
  c1.hits = 0;
  await P.route(ROUTE, (r) => { c1.hits++; c1.url = r.request().url(); return r.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' }); });
  c1.before = await snap(); c1.attack = await attack(); c1.after = await snap();
  await P.unroute(ROUTE);
  c1.unchanged = c1.before.unit === c1.after.unit && c1.before.eventLog === c1.after.eventLog && c1.before.latest === c1.after.latest && c1.before.scores === c1.after.scores;
});
L.observe(`Load ${JSON.stringify(c1.load)}. Intercepted ${c1.hits} request(s) (${c1.url}) with 503. Before ${JSON.stringify(c1.before)}. Attack ${JSON.stringify(c1.attack)}. After ${JSON.stringify(c1.after)}. State unchanged (unit AP/HP, event log count, latest event, scores): ${c1.unchanged}.`);

const c2 = {};
await L.step('Route /api/simulation/* to abort the request (network failure); repeat the Ranged attack; read the message shown and the battle state', 'Record the message shown when the request is aborted ("Failed to fetch" versus friendly text)', async () => {
  c2.hits = 0;
  await P.route(ROUTE, (r) => { c2.hits++; return r.abort('failed'); });
  c2.before = await snap(); c2.attack = await attack(); c2.after = await snap();
  await P.unroute(ROUTE);
  c2.unchanged = c2.before.unit === c2.after.unit && c2.before.eventLog === c2.after.eventLog && c2.before.latest === c2.after.latest;
});
L.observe(`Aborted ${c2.hits} request(s). Before ${JSON.stringify(c2.before)}. Attack ${JSON.stringify(c2.attack)}. After ${JSON.stringify(c2.after)}. State unchanged: ${c2.unchanged}.`);

const c3 = {};
await L.step('With no route (bridge restored), repeat the same Ranged attack; read the event, AP, messages and button states', 'After restoring the bridge the same action succeeds with no stuck busy state', async () => {
  c3.before = await snap(); c3.attack = await attack(); await actWait(); c3.after = await snap();
  c3.latest = await latestEvent();
  c3.buttons = await P.evaluate(() => { const c = document.querySelector('section[aria-label="Combat controls"]'); return c ? Object.fromEntries(['Ranged attack', 'End turn', 'Preview move'].map(t => { const b = [...c.querySelectorAll('button')].find(x => x.textContent.replace(/\s+\d+(\.\d+)? AP$/, '').trim() === t); return [t, b ? (b.disabled ? 'disabled' : 'enabled') : 'absent']; })) : null; });
});
L.observe(`Before ${JSON.stringify(c3.before)}. Attack ${JSON.stringify(c3.attack)}. After ${JSON.stringify(c3.after)}; latest ${JSON.stringify(c3.latest)}; buttons ${JSON.stringify(c3.buttons)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
