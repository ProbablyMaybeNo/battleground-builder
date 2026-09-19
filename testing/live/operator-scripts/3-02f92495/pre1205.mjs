if (L.active) return { aborted: 'mission active: ' + L.active.id };
const d0 = await lib();
const fname = (id) => (d0.factions || []).find(f => f.id === id)?.name ?? null;
const out = {
  profiles: d0.profiles.map(p => p.name + ' [' + fname(p.factionId) + '] base ' + (p.baseCost ?? 0) + ' loadout ' + (p.loadout || []).length),
  teams: d0.teams.map(t => t.name + ' units ' + t.units.length + ' squads ' + (t.squads || []).length),
  factions: (d0.factions || []).map(f => f.name),
};
await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
await L.click(cat('Teams')); await P.waitForTimeout(400);
const probes = { newTeam: await h.probe(P.locator('button[aria-label="New Team"]')) };
out.panel = await panelState();
await L.click(P.locator('button[aria-label="New Team"]')); await P.waitForTimeout(900);
const q = (sel) => h.probe(dlg().locator(sel));
Object.assign(probes, {
  name: await q('textarea[aria-label="Team name"]'), faction: await q('select[aria-label="Team faction"]'), limitToggle: await q('input[aria-label="Point limit enabled"]'),
  addMember: await h.probe(dlg().locator('button', { hasText: /^Add unit profile$/ })),
  squadsSummary: await h.probe(dlg().locator('summary', { hasText: /^Squads/ })),
});
out.dialog = await dlg().evaluate(d => ({ title: d.getAttribute('aria-label'), name: d.querySelector('textarea[aria-label="Team name"]')?.value, limitField: !!d.querySelector('input[aria-label="Point limit"]'), hint: [...d.querySelectorAll('p.hint')].map(p => p.textContent.trim()), summary: !!d.querySelector('section[aria-label="Roster summary"]'), factionOptions: [...(d.querySelector('select[aria-label="Team faction"]')?.options || [])].map(o => o.textContent) }));
await close();
await h.ensurePanelClosed('Library panel'); await P.waitForTimeout(600);
out.probes = probes;
out.bad = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
out.unchanged = JSON.stringify(await lib()) === JSON.stringify(d0);
return out;
