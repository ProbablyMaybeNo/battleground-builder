// M11-01 - Library navigation, search and empty states.
//
// Source (ContentPanel.tsx): categories are buttons in nav "Library categories" with
// aria-pressed and a <small> count; each category is a <section> that is hidden unless
// active; an empty section shows "No <label lowercased> yet. Use + to add one." and a
// filtered-out one shows "No matches. Clear the search to see all items."
// "Search library" is a TextField input: it keeps its own draft and only calls
// onChange on blur or Enter, so filtering cannot happen while typing. Queries are
// stored per category in module state (libraryUiState.queries) and restored when a
// category is chosen again.
// Precondition verified read-only: the IndexedDB store nexus.content.v1 holds no
// library record, so every category is empty. Check 2 needs items to filter, so two
// stats are created through the New stat dialog as recorded setup steps.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };
const CATS = [['Units', 'units'], ['Teams', 'teams'], ['Equipment', 'equipment'], ['Stats', 'stats'], ['Factions', 'factions']];

const library = () => P.evaluate(async () => new Promise((resolve) => {
  const req = indexedDB.open('nexus.content.v1');
  req.onsuccess = () => { const db = req.result; if (!db.objectStoreNames.contains('content')) { db.close(); resolve(null); return; }
    const g = db.transaction('content').objectStore('content').get('library');
    g.onsuccess = () => { db.close(); const d = g.result && g.result.document; resolve(d ? { stats: d.stats.map(s => s.name + ' ' + s.min + '-' + s.max), factions: (d.factions || []).length, profiles: d.profiles.length, teams: d.teams.length, equipment: (d.equipment || []).length } : null); };
    g.onerror = () => { db.close(); resolve({ error: 'read failed' }); }; };
  req.onerror = () => resolve({ error: 'open failed' });
}));
const view = () => P.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="Library categories"]');
  const sections = [...document.querySelectorAll('section.library-section')];
  const visible = sections.filter(s => !s.hidden);
  return {
    open: !!nav,
    cats: nav ? [...nav.querySelectorAll('button')].map(b => ({ name: (b.childNodes[0]?.textContent ?? '').trim(), count: (b.querySelector('small')?.textContent ?? '').trim(), pressed: b.getAttribute('aria-pressed') })) : [],
    visible: visible.map(s => s.getAttribute('aria-labelledby')),
    hint: visible.length === 1 ? (visible[0].querySelector('.entity-list p.hint[role="status"]')?.textContent ?? null) : null,
    names: visible.length === 1 ? [...visible[0].querySelectorAll('.compact-library-name')].map(b => (b.textContent || '').trim()) : null,
    search: document.querySelector('input[aria-label="Search library"]')?.value ?? null,
    dialog: document.querySelector('dialog.authoring-dialog[open]')?.getAttribute('aria-label') ?? null,
    status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const search = () => P.locator('input[aria-label="Search library"]');
const typeSearch = async (text) => { const f = search(); await L.click(f); await f.fill(''); await P.keyboard.type(text, { delay: 60 }); await P.waitForTimeout(400); };
const createStat = async (name, min, max) => {
  await L.click(P.locator('button[aria-label="New Stat"]')); await P.waitForTimeout(600);
  const dlg = P.locator('dialog.authoring-dialog[open]');
  const nameField = dlg.locator('textarea[aria-label="Stat name"]');
  await L.click(nameField); await nameField.fill(name);
  for (const [label, value] of [['Minimum', min], ['Maximum', max]]) { const f = dlg.locator(`input[aria-label="${label}"]`); await L.click(f); await f.fill(String(value)); await P.keyboard.press('Tab'); }
  await L.click(dlg.locator('.button-pair button').filter({ hasText: /^Save$/ })); await P.waitForTimeout(900);
};

// ---------- pre-flight (read-only apart from opening the panel) ------------------
out.preflight.library = await library();
if (out.preflight.library !== null) return { aborted: 'library is not empty', library: out.preflight.library };
if ((await P.evaluate(() => (document.querySelector('.mode-badge')?.textContent ?? '').trim())) !== 'SELECT') return { aborted: 'not in select mode' };
await h.ensurePanel('Library panel'); await P.waitForTimeout(800);
const probes = {};
for (const [name] of CATS) probes[name] = await h.probe(cat(name));
probes.search = await h.probe(search());
// The + button is labelled from the section: "New " + "Stats".slice(0, -1) = "New Stat".
probes.newStat = await h.probe(P.locator('button[aria-label="New Stat"]'));
if (probes.newStat.count === 1 && probes.newStat.visible) {
  // Open and close the dialog without saving to probe every locator createStat uses.
  await L.click(P.locator('button[aria-label="New Stat"]')); await P.waitForTimeout(600);
  const dlg = P.locator('dialog.authoring-dialog[open]');
  probes.dialog = await h.probe(dlg);
  probes.statName = await h.probe(dlg.locator('textarea[aria-label="Stat name"]'));
  probes.minimum = await h.probe(dlg.locator('input[aria-label="Minimum"]'));
  probes.maximum = await h.probe(dlg.locator('input[aria-label="Maximum"]'));
  probes.save = await h.probe(dlg.locator('.button-pair button').filter({ hasText: /^Save$/ }));
  const close = dlg.locator('.button-pair button').filter({ hasText: /^Close$/ });
  probes.close = await h.probe(close);
  if (probes.close.count === 1) { await L.click(close); await P.waitForTimeout(600); }
  out.preflight.dialogAfterClose = (await view()).dialog;
  out.preflight.libraryAfterProbe = await library();
}
out.preflight.view = await view();
out.preflight.probes = probes;
if (out.preflight.dialogAfterClose !== null || out.preflight.libraryAfterProbe !== null) return { aborted: 'dialog probe left state behind', preflight: out.preflight };
if (Object.values(probes).some(v => v.count !== 1 || !v.visible)) return { aborted: 'locators missing', preflight: out.preflight };

// ---------- the mission ------------------------------------------------------
L.startMission('M11-01');

// ---- check 1: categories, counts, aria-pressed and empty states ----------------
out.categories = [];
let r = await L.step('Open Library and choose Units, Teams, Equipment, Stats and Factions in turn', 'Each category becomes the only pressed one and shows its empty-state message', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(500);
  for (const [name, key] of CATS) {
    await L.click(cat(name)); await P.waitForTimeout(450);
    const v = await view();
    out.categories.push({ name, key, pressed: v.cats.filter(c => c.pressed === 'true').map(c => c.name), counts: v.cats.map(c => c.name + ' ' + c.count), visible: v.visible, hint: v.hint });
  }
});
L.observe('Walked all five categories: ' + JSON.stringify(out.categories.map(c => c.name + ' -> pressed ' + JSON.stringify(c.pressed) + ', visible section ' + JSON.stringify(c.visible) + ', message "' + c.hint + '"')) + '. Counts shown: ' + JSON.stringify(out.categories[0] && out.categories[0].counts) + '.');
note('Categories', r.screenshot, { categories: out.categories });

const emptyText = (key) => `No ${key} yet. Use + to add one.`;
out.check1 = out.categories.map(c => ({ name: c.name, ok: c.pressed.length === 1 && c.pressed[0] === c.name && c.visible.length === 1 && c.visible[0] === 'library-' + c.key && c.hint === emptyText(c.key) && c.counts.every(x => / 0$/.test(x)) }));
L.assess(1, out.categories.length === 5 && out.check1.every(x => x.ok) ? 'PASSED' : 'FAILED',
  'All five categories switch correctly. Choosing each made it the only button with aria-pressed=true and revealed exactly its own section, and every count read 0 (' + JSON.stringify(out.categories[4] && out.categories[4].counts) + '). Each showed its empty state: ' + JSON.stringify(out.categories.map(c => c.name + ': "' + c.hint + '"')) + '.');

// ---- setup + check 2: search commits on Enter or blur, not while typing ----------
r = await L.step('Setup: in Stats, create "Search alpha" (0-5) and "Search beta" (0-5) through New stat', 'Two stats exist to search through', async () => {
  await L.click(cat('Stats')); await P.waitForTimeout(400);
  await createStat('Search alpha', 0, 5);
  await createStat('Search beta', 0, 5);
});
let v = await view();
out.setup = { names: v.names, library: await library(), status: v.status, dialog: v.dialog };
L.observe('Created two stats through the New stat dialog as recorded setup: the Stats list shows ' + JSON.stringify(v.names) + ', the stored library holds ' + JSON.stringify(out.setup.library && out.setup.library.stats) + ', dialog open: ' + v.dialog + ', status ' + JSON.stringify(v.status) + '.');
note('Setup stats', r.screenshot, { setup: out.setup });

r = await L.step('Type "alpha" into Search library without pressing Enter, then press Enter', 'The list does not filter while typing, and filters to Search alpha on Enter', async () => {
  await typeSearch('alpha');
  out.whileTyping = (await view()).names;
  await P.keyboard.press('Enter'); await P.waitForTimeout(500);
  out.afterEnter = (await view()).names;
});
L.observe('With "alpha" typed but not committed the Stats list still showed ' + JSON.stringify(out.whileTyping) + '; after Enter it showed ' + JSON.stringify(out.afterEnter) + '.');
note('Search on Enter', r.screenshot, { whileTyping: out.whileTyping, afterEnter: out.afterEnter });

r = await L.step('Type "beta" into Search library, then move focus away with Tab', 'The list filters to Search beta when focus leaves', async () => {
  await typeSearch('beta');
  out.betaTyping = (await view()).names;
  await P.keyboard.press('Tab'); await P.waitForTimeout(500);
  out.afterBlur = (await view()).names;
});
L.observe('With "beta" typed the list still showed ' + JSON.stringify(out.betaTyping) + '; after Tab moved focus away it showed ' + JSON.stringify(out.afterBlur) + '.');
note('Search on blur', r.screenshot, { typing: out.betaTyping, afterBlur: out.afterBlur });

r = await L.step('Search Stats for "zzz" and press Enter', 'No entries match and the No matches message appears', async () => {
  await typeSearch('zzz'); await P.keyboard.press('Enter'); await P.waitForTimeout(500);
});
v = await view();
out.noMatch = { names: v.names, hint: v.hint };
L.observe('Searching "zzz": the Stats list shows ' + JSON.stringify(v.names) + ' and the message "' + v.hint + '".');
note('No matches', r.screenshot, { noMatch: out.noMatch });

L.assess(2, (JSON.stringify(out.whileTyping) === '["Search alpha","Search beta"]' && JSON.stringify(out.afterEnter) === '["Search alpha"]'
  && JSON.stringify(out.betaTyping) === '["Search alpha"]' && JSON.stringify(out.afterBlur) === '["Search beta"]'
  && out.noMatch.names.length === 0 && out.noMatch.hint === 'No matches. Clear the search to see all items.') ? 'PASSED' : 'FAILED',
  'Search filters only when the query is committed. As recorded, it does not filter while typing. With "alpha" typed but not committed the list still showed ' + JSON.stringify(out.whileTyping) + ', and pressing Enter filtered it to ' + JSON.stringify(out.afterEnter) + '. Typing "beta" left the previous result ' + JSON.stringify(out.betaTyping) + ' in place until Tab moved focus away, which filtered it to ' + JSON.stringify(out.afterBlur) + '. A query with no results ("zzz") emptied the list and showed "' + out.noMatch.hint + '".');

// ---- check 3: the query is remembered per category ----------------------------
r = await L.step('With Stats searching "alpha", switch to Factions, search "fac", then go back to Stats and Factions again', 'Each category restores its own query', async () => {
  await typeSearch('alpha'); await P.keyboard.press('Enter'); await P.waitForTimeout(400);
  out.statsSet = await view();
  await L.click(cat('Factions')); await P.waitForTimeout(450);
  out.factionsFirst = (await view()).search;
  await typeSearch('fac'); await P.keyboard.press('Enter'); await P.waitForTimeout(400);
  await L.click(cat('Stats')); await P.waitForTimeout(450);
  out.statsBack = await view();
  await L.click(cat('Factions')); await P.waitForTimeout(450);
  out.factionsBack = (await view()).search;
});
L.observe('Stats set to "' + out.statsSet.search + '" showing ' + JSON.stringify(out.statsSet.names) + '. Factions opened with search "' + out.factionsFirst + '", then "fac" was committed. Back in Stats the search read "' + out.statsBack.search + '" with list ' + JSON.stringify(out.statsBack.names) + '; back in Factions it read "' + out.factionsBack + '".');
note('Per-category queries', r.screenshot, { statsBack: out.statsBack, factionsFirst: out.factionsFirst, factionsBack: out.factionsBack });

r = await L.step('Clean up: clear the Factions and Stats searches', 'Both categories show all their items again', async () => {
  await typeSearch(''); await P.keyboard.press('Enter'); await P.waitForTimeout(300);
  await L.click(cat('Stats')); await P.waitForTimeout(400);
  await typeSearch(''); await P.keyboard.press('Enter'); await P.waitForTimeout(400);
});
v = await view();
out.cleared = { search: v.search, names: v.names };
L.observe('Cleared both queries: Stats search "' + v.search + '" shows ' + JSON.stringify(v.names) + '.');
note('Cleanup', r.screenshot, { cleared: out.cleared });

L.assess(3, (out.factionsFirst === '' && out.statsBack.search === 'alpha' && JSON.stringify(out.statsBack.names) === '["Search alpha"]' && out.factionsBack === 'fac'
  && out.cleared.search === '' && JSON.stringify(out.cleared.names) === '["Search alpha","Search beta"]') ? 'PASSED' : 'FAILED',
  'The query is remembered per category while the panel stays open. Stats was searched for "alpha". Switching to Factions showed an empty search ("' + out.factionsFirst + '"), not the Stats query. After "fac" was committed in Factions, returning to Stats restored "' + out.statsBack.search + '" with the list still filtered to ' + JSON.stringify(out.statsBack.names) + ', and returning to Factions restored "' + out.factionsBack + '". Both queries were then cleared, and Stats shows ' + JSON.stringify(out.cleared.names) + ' again.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
