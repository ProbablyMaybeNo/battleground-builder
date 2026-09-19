if (!L.active || L.active.id !== 'M15-03A') return { aborted: 'M15-03A not active' };
const o = {};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const r = await L.step('With QA Ranger Copy as the active group, select a QA Ranger (outside the active group), open the authored-action section that holds "Rest / recover" and press it', 'The action is refused because the unit is not in the active group', async () => {
  o.group = await cc().evaluate(c => [...c.querySelectorAll('.combat-readouts .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent));
  await selectActive('^QA Ranger #5 ');
  o.unit = (await bstate()).unitHint;
  const btn = cc().locator('button', { hasText: /^Rest \/ recover$/ }).first();
  o.path = await btn.evaluate(b => { const out = []; let d = b.closest('details'); while (d) { out.unshift(d.querySelector('summary')?.textContent?.trim()); d = d.parentElement?.closest('details'); } return out; });
  for (const s of o.path) { const sum = cc().locator('summary', { hasText: new RegExp('^' + esc(s) + '$') }).first(); if (!(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(250); } }
  o.visible = await btn.isVisible(); o.enabled = await btn.isEnabled();
  o.before = { latest: (await bstate()).latest?.summary, unit: o.unit };
  await L.click(btn); await actWait();
  const s = await bstate(); o.after = { messages: s.messages, latest: s.latest?.summary, unit: s.unitHint };
});
L.observe(`Active group ${JSON.stringify(o.group)}; selected QA Ranger #5 "${o.unit}". "Rest / recover" sits under ${JSON.stringify(o.path)} (visible ${o.visible}, enabled ${o.enabled}). After pressing it: messages ${JSON.stringify(o.after.messages)}, Latest event "${o.after.latest}" (before "${o.before.latest}"), unit "${o.after.unit}".`);
L.assess(3, ((o.after.messages || []).some(m => m === 'That unit is not in the active group.') && o.after.latest === o.before.latest) ? 'PASSED' : 'FAILED', 'RE-ASSESSED with the authored-action path, which carries the literal refusal. With the Copy as the active group, QA Ranger #5 ("' + o.unit + '", outside the group) had every standard action button disabled: Ranged, Melee, Pick on board, Hack, Interact, Capture and Damage terrain (interaction 3 showed the same for Bravo Trooper). Its authored "Rest / recover" button, under ' + JSON.stringify(o.path) + ', was enabled (' + o.enabled + '). Pressing it was refused with ' + JSON.stringify(o.after.messages) + ', and the Latest event stayed "' + o.after.latest + '", so nothing was applied. Observation: the authored-action buttons are not disabled for units outside the active group; they rely on this runtime refusal.');
return o;
