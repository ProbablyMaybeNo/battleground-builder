// D9 reproduction. Adapted from the run folder's D9-repro.ts: imports are relative to this folder, so it runs against the current checkout.
// Run from the repository root: npx tsx testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/repro.ts testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/D9-saved-system-and-setup.json
import { startBattle, defaultBattleRules } from '../../../src/simulation/battleRuntime.ts';
import { defaultMilestoneConfiguration, parseMilestoneConfiguration } from '../../../src/simulation/milestoneDefinitions.ts';
import { readFileSync } from 'node:fs';
const input = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const setup = input.setup;
console.log('setup', setup.board.name, 'units', setup.units.length, 'placed', setup.units.filter((u: any) => u.position).length, 'teams', setup.teamIds);
const base = defaultBattleRules(setup);
const saved = parseMilestoneConfiguration(JSON.stringify(input.mech));
const fresh = defaultMilestoneConfiguration(setup, base.attack, base.hacking);
for (const [label, milestone] of [['saved system (M16-07A)', saved], ['default system for this setup', fresh]] as const) {
  try { const r = startBattle(setup, { ...base, milestone, phase2: (milestone as any).phase2 } as any, 7); console.log(label, '-> started', r.status, 'round', r.round); }
  catch (e) { console.log(label, '-> refused:', (e as Error).message.slice(0, 160)); }
}
