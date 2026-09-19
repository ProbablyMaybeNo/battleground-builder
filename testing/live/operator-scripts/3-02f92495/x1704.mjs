if (!L.active || L.active.id !== 'M17-04') return { aborted: 'M17-04 not active' };
const o = {};
const eventLog = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); const d = c ? [...c.querySelectorAll('details')].find(x => /^Full event log/.test(x.querySelector('summary')?.textContent ?? '')) : null; return d ? { summary: d.querySelector('summary').textContent, articles: [...d.querySelectorAll('.battle-event-log article')].map(a => a.textContent.replace(/\s+/g, ' ').trim()) } : null; });
const view = () => P.evaluate(() => { const c = document.querySelector('aside[id^="workspace-panel-"] section[aria-label="Combat controls"]'); const sel = (l) => { const e = c?.querySelector(`select[aria-label="${l}"]`); return e ? { value: e.value, label: e.selectedOptions[0]?.textContent ?? null } : null; }; return { brand: document.querySelector('header small')?.textContent ?? null, sector: document.querySelector('header')?.textContent?.match(/SECTOR (.*?)Select/)?.[1] ?? null, active: sel('Active unit'), target: sel('Target'), authored: sel('Authored action'), authoredTarget: sel('Authored action target'), areaPreview: c?.querySelector('[aria-label="Area preview"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 80) ?? null, msgs: c ? [...c.querySelectorAll(':scope > p[role="alert"], :scope > p[role="status"]')].map(p => p.textContent.trim()) : null }; });
const canvasStats = () => P.evaluate(() => { const gl = document.querySelector('canvas'); if (!gl) return null; const c = document.createElement('canvas'); c.width = 200; c.height = 120; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 200, 120); const d = g.getImageData(0, 0, 200, 120).data; const colors = new Set(); for (let i = 0; i < d.length; i += 4) colors.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return { distinctColours: colors.size }; });
const portable = async (label) => { await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery'); const st = await press(cc().locator('button', { hasText: new RegExp('^' + label + '$') })); await P.waitForTimeout(1500); return st; };
let r = await L.step('In the restored custom battle (Team Bravo to act): Bravo Leader #1 moves 10.5,25.5 -> 10.5,24 and Bravo Trooper #2 moves 12.5,25.5 -> 12.5,24; "Save portable battle"', 'The saved custom battle now has a move log', async () => {
  await selectActive('^Bravo Leader #1 '); o.m1 = await moveTo(10.5, 24);
  await selectActive('^Bravo Trooper #2 '); o.m2 = await moveTo(12.5, 24);
  o.save = await portable('Save portable battle'); o.log = await eventLog();
});
L.observe(`Moves: ${JSON.stringify({ m1: [o.m1?.hint, o.m1?.commit, o.m1?.details], m2: [o.m2?.hint, o.m2?.commit, o.m2?.details] })}. Save portable ${o.save}. Log ${JSON.stringify(o.log)}.`);
if (!(o.log?.articles || []).some(a => /Moved /.test(a))) return { stop: 'no move in log', o };
r = await L.step('Load the Summed roll-over reference battle; select Scout #1 and Target Amber Scout #3; Authored action Suppressive fire at Amber Scout #3; then "Load portable battle" (the custom battle) and read the board, units, selections, canvas and the full event log', 'After the switch, the custom board and units show without a blank screen, selections reset, and the move log is intact', async () => {
  o.ref = await loadRef('Summed roll-over');
  await selectActive('^Scout #1 '); await selectTarget('^Scout #3 ');
  const a = cc().locator('select[aria-label="Authored action"]'); if ((await a.count()) === 1 && await a.isVisible()) { await a.selectOption('suppressive-fire'); await P.waitForTimeout(250); }
  const t = cc().locator('select[aria-label="Authored action target"]'); if ((await t.count()) === 1 && await t.isVisible()) { await t.selectOption('unit:amber:unit:1:amber-scout'); await P.waitForTimeout(350); }
  o.refView = await view();
  o.load = await portable('Load portable battle'); await P.waitForTimeout(800);
  o.view = await view(); o.canvas = await canvasStats(); o.log2 = await eventLog();
});
o.logIntact = JSON.stringify(o.log2) === JSON.stringify(o.log);
L.observe(`Reference ${JSON.stringify(o.ref)}; reference view ${JSON.stringify(o.refView)}. Load portable ${o.load}: ${JSON.stringify(o.view)}; canvas ${JSON.stringify(o.canvas)}. Log ${JSON.stringify(o.log2)}; identical to the saved move log: ${o.logIntact}. Console diagnostics: ${JSON.stringify(L.active.errors.map(e => e.kind + ': ' + e.detail.slice(0, 100)))}.`);
o.errors = L.active.errors;
return o;
