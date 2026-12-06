/** The rules this setup would start with: game system, this battle's choices, the actions package and readiness. */
import { useEffect, useMemo, useState } from 'react';
import { battleRules, inheritedRules, placementItems, readiness, type ReadinessItem } from '../../simulation/battleSetupFlow';
import type { BattleRules } from '../../simulation/battleRuntimeTypes';
import type { BattleSetup } from '../../simulation/deployment';
import { packageForSetup, readGameSystem, type GameSystem } from '../../simulation/gameSystem';
import type { Mechanic } from '../../simulation/mechanics';
import { defaultMilestoneConfiguration, parseMilestoneConfiguration, type MilestoneConfiguration } from '../../simulation/milestoneDefinitions';
import { deploymentWinner } from '../../simulation/settlementsDeployment';
import { readRecords } from '../../simulation/storage';
import { emptyDraft, useBattleDraft } from '../../state/battleDraft';
import { useBattleChecks } from '../../state/battleChecks';
import { useRulesPacks } from '../../state/rulesPacks';
import { stripPaths } from '../library/validation';
import { setupName } from './setups';

/** The saved Library package wins; otherwise a package authored for this very setup before it moved; otherwise the starter. */
function battlePackage(setup: BattleSetup, system: GameSystem, rules: BattleRules): { config: MilestoneConfiguration | null; problem: string } {
  const starter = () => defaultMilestoneConfiguration(setup, rules.attack, rules.hacking);
  try {
    if (system.package) return { config: packageForSetup(system.package, setup), problem: '' };
    const saved = localStorage.getItem('nexus.manual-mechanics.v1'), savedFor = localStorage.getItem('nexus.manual-mechanics.setup');
    return { config: saved && savedFor === setup.id ? parseMilestoneConfiguration(saved) : starter(), problem: '' };
  } catch (error) {
    const problem = `The saved actions and effects package does not fit this setup, so the starter package is used. ${stripPaths((error as Error).message)}`;
    try { return { config: starter(), problem }; } catch { return { config: null, problem }; }
  }
}

export function useSetupRules(setup: BattleSetup | null) {
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [system] = useState(readGameSystem);
  const draft = useBattleDraft();
  const chosen = useBattleChecks(s => s.checks);
  const packs = useRulesPacks(s => s.packs);
  useEffect(() => {
    let live = true;
    readRecords<Mechanic>('mechanics').then(value => { if (live) setMechanics(value); }).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!setup || useBattleDraft.getState().setupId === setup.id) return;
    useBattleDraft.getState().bind(setup.id, setupName(setup));
    if (setup.rulesPack) useBattleDraft.getState().patch({ seed: setup.rulesPack.seed ?? 42 });
  }, [setup?.id]);
  const prepared = useMemo(() => setup && !setup.rulesPack ? battlePackage(setup, system, inheritedRules(setup, system)) : { config: null, problem: '' }, [setup, system]);
  if (!setup) return null;
  const choices = draft.setupId === setup.id ? draft : emptyDraft();
  // "Use as attack check…" in Mechanics preselects the checks for the next standard battle.
  const picked = (slot: 'attack' | 'hacking') => mechanics.find(mechanic => mechanic.id === chosen[slot]);
  const effective = { ...choices, attackId: picked('attack')?.id ?? choices.attackId, hackId: picked('hacking')?.id ?? choices.hackId };
  const inherited = inheritedRules(setup, system);
  const rules = battleRules(setup, system, effective, mechanics);
  const ref = setup.rulesPack;
  const pack = ref && packs.find(item => item.id === ref.id && item.revision === ref.revision && item.sourceHash === ref.sourceHash);
  let items: ReadinessItem[];
  if (ref) {
    items = [
      { id: 'pack', ready: !!pack, text: pack ? `Rules pack: ${pack.name} · revision ${pack.revision}` : `Install ${ref.id} revision ${ref.revision} with the matching source hash through Library to use this deployment.` },
      ...placementItems(setup),
    ];
    const order = ref.deployment;
    if (order) {
      const done = !!order.zoneId && order.order.length === setup.units.length && deploymentWinner(order) !== null;
      items.push({ id: 'order', ready: done, fix: 'deploy', text: done ? 'Guided deployment complete' : 'Finish both crews’ guided deployment' });
    }
  } else {
    const phase2 = prepared.config?.phase2;
    const reserves = new Set(phase2?.scenarios.find(scenario => scenario.id === phase2.activeScenarioId)?.reserves.flatMap(reserve => reserve.unitIds) ?? []);
    items = readiness(setup, rules, reserves);
  }
  return { mechanics, system, inherited, rules, choices: effective, chosen, picked, pack, config: prepared.config, packageProblem: prepared.problem, items };
}
export type SetupRules = NonNullable<ReturnType<typeof useSetupRules>>;
