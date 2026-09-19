// M12-05 - Teams and squads, on a new team "QA Squad Team".
// Source (ContentPanel.tsx TeamsEditor, content.ts rosterSummary/parseTeam): the quantity field is
// labelled "Quantity" with one roster row and "Quantity N" with several; a squad's remove button
// ("Remove <squad name>") is disabled while any row is assigned to it; budget and faction problems
// are summary errors and do not block saving. Duplicate re-ids the squads and remaps rows.
// Roster: QA Ranger (Alpha, 15 pts) x3 + QA Ranger Copy (Alpha, 99 + Light armor 2x5 = 109) x1
// = 4 models, 154 points.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = {};
const NAME = 'QA Squad Team';
const tview = () => dlg().evaluate(d => {
  const val = (sel) => d.querySelector(sel);
  const rows = [...d.querySelectorAll('.roster-edit-row')].map(r => {
    const sel = r.querySelector('select[aria-label^="Team profile"]'); const q = r.querySelector('input[aria-label^="Quantity"]'); const sq = r.querySelector('select[aria-label^="Squad assignment"]');
    return `${sel?.selectedOptions[0]?.textContent} | ${q?.getAttribute('aria-label')}=${q?.value}${sq ? ' | squad ' + sq.selectedOptions[0]?.textContent : ''}`;
  });
  const squads = [...d.querySelectorAll('textarea')].filter(t => /^Squad \d+ name$/.test(t.getAttribute('aria-label') || '')).map((t, i) => {
    const btn = t.closest('div')?.querySelector('button.icon-button');
    return `${t.value} | coherency ${d.querySelector(`input[aria-label="Squad ${i + 1} coherency"]`)?.value} | ${btn?.getAttribute('aria-label')} ${btn?.disabled ? '[disabled' + (btn.title ? ': ' + btn.title : '') + ']' : '[enabled]'}`;
  });
  const sum = d.querySelector('section[aria-label="Roster summary"]');
  return {
    title: d.getAttribute('aria-label'), name: val('textarea[aria-label="Team name"]')?.value, faction: val('select[aria-label="Team faction"]')?.selectedOptions[0]?.textContent,
    limitOn: val('input[aria-label="Point limit enabled"]')?.checked, limit: val('input[aria-label="Point limit"]')?.value ?? null,
    squadsSummary: [...d.querySelectorAll('summary')].map(s => s.textContent.trim()).find(t => /^Squads/.test(t)),
    rows, squads,
    summary: sum ? [...sum.querySelectorAll('.property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null,
    errors: sum ? [...sum.querySelectorAll('p.hazard-note')].map(p => p.textContent.trim()) : null,
    alert: d.querySelector('[role="alert"]')?.textContent ?? null,
  };
});
const team = (d, name = NAME) => d.teams.find(t => t.name === name) ?? null;
const pname = (d, id) => d.profiles.find(p => p.id === id)?.name ?? '?';
const fname = (d, id) => (d.factions || []).find(f => f.id === id)?.name ?? null;
const stored = (d, name = NAME) => { const t = team(d, name); if (!t) return null; const sq = new Map((t.squads || []).map(s => [s.id, s.name])); return { id: t.id, faction: fname(d, t.factionId), pointLimit: t.pointLimit ?? '(absent)', hasPointLimitKey: Object.prototype.hasOwnProperty.call(t, 'pointLimit'), units: t.units.map(u => pname(d, u.profileId) + ' x' + u.quantity + (u.squadId ? ' @' + (sq.get(u.squadId) ?? 'MISSING ' + u.squadId) : '')), squads: (t.squads || []).map(s => ({ id: s.id, name: s.name, coherency: s.coherency })) }; };
const after = async () => { const s = await panelState(); return { dialog: s.dialog, status: s.status, alerts: s.panelAlert, rows: s.rows }; };
const d0 = await lib();
if (team(d0) || d0.teams.length !== 3) return { aborted: 'precondition differs', teams: d0.teams.map(t => t.name) };
await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
await L.click(cat('Teams')); await P.waitForTimeout(400);

L.startMission('M12-05');

// ---- check 1 -----------------------------------------------------------------------
let r = await L.step('New Team "QA Squad Team": faction Alpha, point limit on at 200, roster QA Ranger x3 and QA Ranger Copy x1, then Save', 'Name, faction, limit and both roster rows save', async () => {
  await L.click(P.locator('button[aria-label="New Team"]')); await P.waitForTimeout(900);
  await setValue(dlg().locator('textarea[aria-label="Team name"]'), NAME);
  await dlg().locator('select[aria-label="Team faction"]').selectOption({ label: 'Alpha' }); await P.waitForTimeout(300);
  await L.click(dlg().locator('input[aria-label="Point limit enabled"]')); await P.waitForTimeout(300);
  out.limitShown = await tview();
  await setValue(dlg().locator('input[aria-label="Point limit"]'), 200);
  await L.click(dlg().locator('button', { hasText: /^Add unit profile$/ })); await P.waitForTimeout(400);
  out.oneRow = await tview();
  await L.click(dlg().locator('button', { hasText: /^Add unit profile$/ })); await P.waitForTimeout(400);
  await dlg().locator('select[aria-label="Team profile 1"]').selectOption({ label: 'QA Ranger' }); await P.waitForTimeout(300);
  await dlg().locator('select[aria-label="Team profile 2"]').selectOption({ label: 'QA Ranger Copy' }); await P.waitForTimeout(300);
  await setValue(dlg().locator('input[aria-label="Quantity 1"]'), 3);
  out.created = await tview();
  await save();
});
let d = await lib();
out.s1 = { stored: stored(d), after: await after() };
L.observe(`Ticking Point limit enabled revealed the field (limit ${JSON.stringify(out.limitShown.limit)}). With one roster row the quantity field was ${JSON.stringify(out.oneRow.rows)}. Before Save: ${JSON.stringify(out.created)}. Stored: ${JSON.stringify(out.s1.stored)}; after Save ${JSON.stringify(out.s1.after)}.`);

r = await L.step('Edit QA Squad Team: untick Point limit enabled, then Save', 'The limit field disappears and the stored team has no point limit', async () => {
  await openEdit(NAME);
  out.reopen1 = await tview();
  await L.click(dlg().locator('input[aria-label="Point limit enabled"]')); await P.waitForTimeout(300);
  out.limitOff = await tview();
  await save();
});
d = await lib();
out.s2 = { stored: stored(d), after: await after() };
L.observe(`Reopened: ${JSON.stringify({ name: out.reopen1.name, faction: out.reopen1.faction, limitOn: out.reopen1.limitOn, limit: out.reopen1.limit, rows: out.reopen1.rows })}. After unticking: limitOn ${out.limitOff.limitOn}, limit field ${JSON.stringify(out.limitOff.limit)}, summary ${JSON.stringify(out.limitOff.summary)}. Stored pointLimit ${JSON.stringify(out.s2.stored?.pointLimit)} (key present ${out.s2.stored?.hasPointLimitKey}); after Save ${JSON.stringify(out.s2.after)}.`);

L.assess(1, (out.s1.stored && out.s1.stored.faction === 'Alpha' && out.s1.stored.pointLimit === 200 && JSON.stringify(out.s1.stored.units) === '["QA Ranger x3","QA Ranger Copy x1"]'
  && out.limitShown.limit === '0' && JSON.stringify(out.oneRow.rows).includes('Quantity=1')
  && out.reopen1.name === NAME && out.reopen1.faction === 'Alpha' && out.reopen1.limitOn === true && out.reopen1.limit === '200'
  && out.limitOff.limit === null && out.s2.stored?.hasPointLimitKey === false) ? 'PASSED' : 'FAILED',
  `Team name, faction and point limit on/off save, and roster rows add profiles with quantities. The new team stored ${JSON.stringify(out.s1.stored)}: faction Alpha, point limit 200, and roster QA Ranger x3 + QA Ranger Copy x1. Ticking "Point limit enabled" revealed the Point limit field at ${out.limitShown.limit}. Add unit profile inserted the library's first profile at quantity 1 (${JSON.stringify(out.oneRow.rows)}); each row's profile select and quantity then set its values. Reopening showed name "${out.reopen1.name}", faction ${out.reopen1.faction}, limit ${out.reopen1.limit} (enabled ${out.reopen1.limitOn}) and rows ${JSON.stringify(out.reopen1.rows)}. Unticking hid the field (${JSON.stringify(out.limitOff.limit)}) and saved the team with no pointLimit key at all (${out.s2.stored?.hasPointLimitKey}). Observation: the quantity label is "Quantity" for a one-row roster and "Quantity N" once there are two or more rows.`);

// ---- check 2 -----------------------------------------------------------------------
r = await L.step('Edit QA Squad Team: add two squads, name squad 1 "Fire team" at coherency 2.5 and set squad 2 to 3, assign roster row 1 to Fire team, try both squad remove buttons, then Save', 'Squads save with coherency; the assigned squad cannot be removed and the unassigned one can', async () => {
  await openEdit(NAME);
  await openDetails(/^Squads/);
  await L.click(dlg().locator('button', { hasText: /^Add squad$/ })); await P.waitForTimeout(400);
  await L.click(dlg().locator('button', { hasText: /^Add squad$/ })); await P.waitForTimeout(400);
  out.squadsAdded = await tview();
  await setValue(dlg().locator('textarea[aria-label="Squad 1 name"]'), 'Fire team');
  await setValue(dlg().locator('input[aria-label="Squad 1 coherency"]'), 2.5);
  await setValue(dlg().locator('input[aria-label="Squad 2 coherency"]'), 3);
  await dlg().locator('select[aria-label="Squad assignment 1"]').selectOption({ label: 'Fire team' }); await P.waitForTimeout(300);
  out.assigned = await tview();
  out.fireDisabled = await dlg().locator('button[aria-label="Remove Fire team"]').isDisabled();
  out.fireTitle = await dlg().locator('button[aria-label="Remove Fire team"]').getAttribute('title');
  out.squad2Enabled = await dlg().locator('button[aria-label="Remove Squad 2"]').isEnabled();
  await dlg().locator('button[aria-label="Remove Fire team"]').click({ force: true, timeout: 2000 }).catch(e => { out.fireClick = String(e).slice(0, 160); });
  await P.waitForTimeout(300);
  out.afterFireClick = await tview();
  await L.click(dlg().locator('button[aria-label="Remove Squad 2"]')); await P.waitForTimeout(400);
  out.afterSquad2 = await tview();
  await save();
});
d = await lib();
out.s3 = { stored: stored(d), after: await after() };
L.observe(`Two presses of Add squad gave ${JSON.stringify(out.squadsAdded.squads)} (summary "${out.squadsAdded.squadsSummary}"). After naming, coherency and assigning row 1: squads ${JSON.stringify(out.assigned.squads)}, rows ${JSON.stringify(out.assigned.rows)}. Remove Fire team disabled ${out.fireDisabled} (title "${out.fireTitle}"); a forced click on it left squads ${JSON.stringify(out.afterFireClick.squads)}. Remove Squad 2 was enabled (${out.squad2Enabled}) and removed it: ${JSON.stringify(out.afterSquad2.squads)}. Stored: ${JSON.stringify(out.s3.stored)}; after Save ${JSON.stringify(out.s3.after)}.`);

const fire = out.s3.stored?.squads?.[0];
L.assess(2, (out.squadsAdded.squads.length === 2 && /^Squad 1 \| coherency 0 /.test(out.squadsAdded.squads[0])
  && out.s3.stored?.squads?.length === 1 && fire?.name === 'Fire team' && fire?.coherency === 2.5
  && JSON.stringify(out.s3.stored.units) === '["QA Ranger x3 @Fire team","QA Ranger Copy x1"]'
  && out.fireDisabled === true && out.afterFireClick.squads.length === 2 && out.squad2Enabled === true && out.afterSquad2.squads.length === 1) ? 'PASSED' : 'FAILED',
  `Squads add with coherency, roster rows assign to squads, and the remove button is disabled while a row is assigned. Add squad twice gave ${JSON.stringify(out.squadsAdded.squads)}; a new squad's coherency field shows 0 while it stores null. Naming squad 1 "Fire team" at 2.5 and assigning roster row 1 gave rows ${JSON.stringify(out.assigned.rows)}. "Remove Fire team" was disabled (${out.fireDisabled}) with the tooltip "${out.fireTitle}", and a forced click changed nothing (${out.afterFireClick.squads.length} squads remained). The unassigned "Remove Squad 2" was enabled and removed its squad. Saved: squads ${JSON.stringify(out.s3.stored?.squads?.map(s => ({ name: s.name, coherency: s.coherency })))} and units ${JSON.stringify(out.s3.stored?.units)}, so the row's squadId resolves to Fire team.`);

// ---- check 3 -----------------------------------------------------------------------
r = await L.step('Edit QA Squad Team: tick Point limit enabled and set 100, read the Roster summary, then Save', 'The summary shows 4 models, 154 points, budget 100 and an over-limit error; saving is still allowed', async () => {
  await openEdit(NAME);
  out.sumNoLimit = await tview();
  await L.click(dlg().locator('input[aria-label="Point limit enabled"]')); await P.waitForTimeout(300);
  await setValue(dlg().locator('input[aria-label="Point limit"]'), 100);
  out.sumOver = await tview();
  await setValue(dlg().locator('input[aria-label="Point limit"]'), 154);
  out.sumExact = await tview();
  await setValue(dlg().locator('input[aria-label="Point limit"]'), 100);
  await save();
});
d = await lib();
out.s4 = { stored: stored(d), after: await after() };
L.observe(`Summary without a limit: ${JSON.stringify(out.sumNoLimit.summary)} errors ${JSON.stringify(out.sumNoLimit.errors)}. Limit 100: ${JSON.stringify(out.sumOver.summary)} errors ${JSON.stringify(out.sumOver.errors)}. Limit 154: ${JSON.stringify(out.sumExact.summary)} errors ${JSON.stringify(out.sumExact.errors)}. Saved at 100: stored pointLimit ${JSON.stringify(out.s4.stored?.pointLimit)}; after Save ${JSON.stringify(out.s4.after)}.`);

const original = team(d);
const origBefore = JSON.stringify(original);
r = await L.step('Select QA Squad Team, press Duplicate, then in the copy set Quantity 1 to 5 and rename its squad "Copy squad", then Save', 'A separate team is created and editing it leaves the original unchanged', async () => {
  const row = P.locator(`button[aria-label="${NAME}"]`);
  if ((await row.getAttribute('aria-pressed')) !== 'true') { await L.click(row); await P.waitForTimeout(400); }
  await L.click(P.locator(`section[aria-label="${NAME} details"] button`, { hasText: /Duplicate/ })); await P.waitForTimeout(900);
  out.dupOpened = await tview();
  await openDetails(/^Squads/);
  await setValue(dlg().locator('input[aria-label="Quantity 1"]'), 5);
  await setValue(dlg().locator('textarea[aria-label="Squad 1 name"]'), 'Copy squad');
  out.dupEdited = await tview();
  await save();
});
d = await lib();
const copyName = d.teams.map(t => t.name).find(n => n !== NAME && n.startsWith(NAME));
out.dup = { names: d.teams.map(t => t.name), copy: stored(d, copyName), original: stored(d), originalUnchanged: JSON.stringify(team(d)) === origBefore, after: await after() };
L.observe(`Duplicate opened "${out.dupOpened.title}" named "${out.dupOpened.name}" with rows ${JSON.stringify(out.dupOpened.rows)} and summary ${JSON.stringify(out.dupOpened.summary)}. After editing: ${JSON.stringify({ rows: out.dupEdited.rows, squads: out.dupEdited.squads, summary: out.dupEdited.summary, errors: out.dupEdited.errors })}. Teams now ${JSON.stringify(out.dup.names)}. Copy stored ${JSON.stringify(out.dup.copy)}; original stored ${JSON.stringify(out.dup.original)}; original byte-identical to before the duplicate: ${out.dup.originalUnchanged}.`);

const line = (s, k) => (s || []).find(x => x.startsWith(k + ': ')) ?? null;
L.assess(3, (line(out.sumOver.summary, 'Models') === 'Models: 4' && line(out.sumOver.summary, 'Points') === 'Points: 154' && line(out.sumOver.summary, 'Budget') === 'Budget: 100'
  && JSON.stringify(out.sumOver.errors) === '["Roster exceeds point limit (154 > 100)."]' && (out.sumExact.errors || []).length === 0
  && line(out.sumNoLimit.summary, 'Budget') === null && out.s4.stored?.pointLimit === 100
  && out.dup.copy && out.dup.copy.id !== out.dup.original.id && out.dup.originalUnchanged
  && JSON.stringify(out.dup.copy.units) === '["QA Ranger x5 @Copy squad","QA Ranger Copy x1"]' && out.dup.copy.squads[0].id !== out.dup.original.squads[0].id
  && JSON.stringify(out.dup.original.units) === '["QA Ranger x3 @Fire team","QA Ranger Copy x1"]') ? 'PASSED' : 'FAILED',
  `The Roster summary shows models, points and budget errors. With no limit it read ${JSON.stringify(out.sumNoLimit.summary)} and had no Budget line. With the limit at 100 it read ${JSON.stringify(out.sumOver.summary)} with the error ${JSON.stringify(out.sumOver.errors)}. Points are 3x15 + 1x109 = 154. At exactly 154 the error cleared (${JSON.stringify(out.sumExact.errors)}), so the limit is inclusive. Saving at 100 was allowed and stored pointLimit ${out.s4.stored?.pointLimit}: the budget error is a diagnostic, not a save block. A duplicated team is independent. Duplicate created "${copyName}" with a new id and opened it for editing. Its squad was re-created with a new id (${out.dup.copy?.squads?.[0]?.id?.slice(0, 14)} vs ${out.dup.original?.squads?.[0]?.id?.slice(0, 14)}) and its row remapped to it. Setting the copy's first quantity to 5 and renaming its squad stored ${JSON.stringify(out.dup.copy?.units)}, while the original stayed byte-identical (${out.dup.originalUnchanged}) at ${JSON.stringify(out.dup.original?.units)}.`);

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
