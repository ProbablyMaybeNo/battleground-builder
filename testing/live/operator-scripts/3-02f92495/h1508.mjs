if (!L.active || L.active.id !== 'M15-08A') return { aborted: 'M15-08A not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = {};
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(400); };
const clickAt = async (x, y) => { await hover(x, y); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(800); };
const panelMsgs = () => bp().evaluate(a => [...a.querySelectorAll('[role="status"], [role="alert"]')].filter(p => p.offsetParent !== null).map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()).slice(0, 6));
const msgs = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); return c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => (p.getAttribute('role') === 'alert' ? 'ALERT: ' : 'STATUS: ') + p.textContent.trim()) : null; });
const ID = { terminal: 'f16ef653-973d-4cf1-a5ab-29737a4f3a18', farTerminal: '28752213-cba6-49d3-a287-37221c00bc56', poi: 'bf9910e4-d483-4a46-9b86-70f3248a2d70', door: 'c25fbca1-b6a4-4837-8a7d-161c00d8aafb', objective: 'a943e2a9-1bf1-4dad-9aaa-e42094539dc7', far: 'f6360e01-0e1c-41aa-8e47-af88f58ea0a8' };
const openTerrain = async () => { const s = cc().locator('summary', { hasText: /^Terrain and objective$/ }); if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } };
const terrainSel = () => cc().locator('select[aria-label="Terrain"]');
const act = async (unitRe, terrainId, button, op) => {
  await selectActive(unitRe); await openTerrain();
  if (terrainId !== null) await terrainSel().selectOption(terrainId);
  if (op) await cc().locator('select[aria-label="Door operation"]').selectOption(op);
  await P.waitForTimeout(150);
  const s0 = await bstate();
  const btn = cc().locator('button', { hasText: new RegExp('^' + button + '( \\d+ AP)?$') });
  const state = (await btn.count()) === 1 ? ((await btn.isEnabled()) ? 'enabled' : 'disabled') : 'count ' + (await btn.count());
  if (state === 'enabled') { await L.click(btn); await actWait(); await P.waitForTimeout(300); }
  const s1 = await bstate();
  return { unit: unitRe, terrain: await terrainSel().evaluate(e => e.selectedOptions[0]?.textContent), op: op ?? null, button, state, before: s0.unitHint, after: s1.unitHint, latest: s1.latest?.summary, details: s1.latest?.details, msgs: await msgs(), scores: s1.scores?.[0] };
};
const brief = (a) => `${a.unit.replace(/[\^#]/g, '').trim()} ${a.button}${a.op ? ' ' + a.op : ''} on "${a.terrain}" (${a.state}): ${a.before} -> ${a.after}; latest "${a.latest}" ${JSON.stringify(a.details)}; messages ${JSON.stringify(a.msgs)}`;
const endTurn = async () => { const b = cc().locator('button', { hasText: /^End turn$/ }); if (await b.isEnabled()) { await L.click(b); await actWait(); } const s = await bstate(); return [s.header, ...(s.liveStatus || [])].join(' / '); };
const rosterRow = (i) => bp().locator('.deployment-roster button').nth(i);
const rowIdx = async (re) => (await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')))).findIndex(t => re.test(t));
const rowText = async (i) => (await rosterRow(i).textContent()).trim().replace(/\s+/g, ' ');
