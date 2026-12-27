import { distance, lineOfSight, moveAlongPath, type Terrain } from './skirmishSpatial';
import type { ObjectiveRule, SkirmishSetup } from './skirmishTypes';
import type { Point, ReplayUnit, UnitTemplate } from './types';

export interface Fighter extends ReplayUnit { profile: UnitTemplate }
export type TargetMarker = ObjectiveRule & Point;
export type Action = { score: number } & (
  | { kind: 'move' | 'dash'; steps: Point[] }
  | { kind: 'ranged_attack' | 'melee_attack'; target: Fighter }
  | { kind: 'interact'; marker: TargetMarker }
  | { kind: 'hold' }
);
const weights = {
  balanced: { attack: 6, objective: 7, advance: 4, cover: 1 },
  objective_first: { attack: 3, objective: 12, advance: 2, cover: 1 },
  aggressive: { attack: 12, objective: 4, advance: 8, cover: 0 },
  defensive: { attack: 7, objective: 5, advance: 2, cover: 4 },
};

export function legalActions(unit: Fighter, units: Fighter[], markers: TargetMarker[], terrain: Terrain,
  setup: SkirmishSetup, used: Action['kind'][]): Action[] {
  const { actionBudget, roleBindings } = setup;
  const actions: Action[] = [];
  if (used.length >= (actionBudget === 'one_action' ? 1 : 2)) return actions;
  const allowed = (kind: Action['kind']) => {
    if (actionBudget === 'move_plus_action' && used.length) return (kind === 'move') !== used.includes('move');
    return setup.allowDuplicateActions || !used.includes(kind);
  };
  const w = weights[setup.teams.find(t => t.team === unit.team)!.aiPosture];
  const enemies = units.filter(u => u.alive && u.team !== unit.team);
  const targets = enemies.map(target => ({ target, ...lineOfSight(unit, target, terrain) }));
  const engaged = targets.some(t => t.hasLos && t.distance <= 1);
  let hold = 0;
  for (const t of targets) {
    const melee = t.distance <= 1;
    const kind = melee ? 'melee_attack' : 'ranged_attack';
    if (!allowed(kind) || !t.hasLos || (!melee && (!roleBindings.rangedAttack || t.distance > unit.profile.rangeInches))) continue;
    const score = w.attack + 1 / t.target.hp - (t.inCover && !melee ? w.cover * .5 : 0);
    actions.push({ kind, target: t.target, score });
  }
  // A dash spends the action slot after a normal move. Two AP can repeat a move only when enabled.
  const move = actionBudget === 'move_plus_action' && used.includes('move') ? 'dash' : 'move';
  const mobile = allowed(move) && !(setup.meleeLocksMovement && engaged) && unit.profile.moveInches > 0;
  function approach(goal: Point, score: number, radius = 0) {
    if (!mobile) return;
    const steps = moveAlongPath(unit, goal, terrain, unit.profile.moveInches, radius);
    const end = steps.at(-1);
    if (!end) return;
    const protectedEnd = enemies.some(e => lineOfSight(e, end, terrain).inCover);
    actions.push({ kind: move, steps, score: score + (protectedEnd ? w.cover : 0) });
  }
  for (const marker of markers) {
    const d = distance(unit, marker);
    const priority = w.objective + Math.min(3, marker.vp) - d / (d + unit.profile.moveInches || 1);
    if (d > marker.rangeInches) approach(marker, priority, marker.rangeInches);
    else if (marker.trigger === 'interact' && allowed('interact')) actions.push({ kind: 'interact', marker, score: priority + 2 });
    else hold = Math.max(hold, w.objective * .8);
  }
  if (mobile && !engaged) {
    for (const t of targets.sort((a, b) => a.distance - b.distance)) {
      if (t.hasLos && roleBindings.rangedAttack && t.distance <= unit.profile.rangeInches) continue;
      const before = actions.length;
      approach(t.target, w.advance);
      if (actions.length > before) break;
    }
  }
  actions.push({ kind: 'hold', score: hold });
  return actions.sort((a, b) => b.score - a.score);
}
