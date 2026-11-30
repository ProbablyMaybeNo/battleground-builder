import {executeDecision,validateDecision} from './automatedDecisions';
import {validateAutomation} from './automationTypes';
import {finishPhase2,phase2Victory,reconcileObjectives,scoreObjectiveBoundary} from './objectiveLifecycle';
import {objectiveInteractionError} from './objectiveInteractions';
import {advanceTerrainBoundary, afterScenarioAction, applyScenarioHazards, scenarioCheckModifier, syncScenarioTerrain} from './scenarioTerrain';
import {footprintDistance} from './footprint';
import {applyBattleCheckEffects,advanceBattleStatuses} from './battleEffects';
import {validateRuntimeFields} from './battleRuntimeValidation';
import {profileStatBonuses} from './content';
import type { BattleSetup, DeployedUnit } from './deployment';
import { validateBattleSetup, deploymentReadiness } from './deployment';
import { positionErrors } from './movement';
import { elevation } from '../domain/model';
import { defaultMechanic, type CheckRun, type Mechanic } from './mechanics';
import { previewMovement } from './movement';
import { defaultSpatialConfig } from './spatialGeometry';
import { queryVisibility } from './visibility';
import {previewArea,type AreaRule} from './areaEffects';
import type { BattleAction, BattleCheckRequest, BattleCheckResolver, BattleRules, BattleRuntime } from './battleRuntimeTypes';
import { activationCandidates, activationGroup, canUnitAct, hasLivingUncompleted, initiativeQueue } from './battleActivations';
import { actionBudget, actionCost, actionCostKey, canAffordResources, resourceCostsFor, type BattleResourceCostKey } from './battleActionEconomy';
import {advanceMilestoneBoundary,createMilestoneBattleState,executeMilestoneBattleAction,milestoneLegacyActionCost,milestoneStatValue,milestoneTemplateAvailability,reconcileMilestoneResources,validateMilestoneBattleState} from './milestoneRuntime';
import {createPhase2Runtime,defaultPhase2Configuration,REMOVED_REFERENCE_BATTLE_MESSAGE,removedReferencePointer,updateObjectiveState,validatePhase2Runtime} from './phase2Completion';

import {advanceReserveBoundary, applyScenarioStartingState, deployScenarioReserve, scenarioReadiness, scenarioReset, pendingScenarioChoice} from './scenarioRuntime';

const clone = <T>(value: T): T => structuredClone(value);
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function defaultBattleRules(setup: BattleSetup): BattleRules {
  const health = setup.content.stats.find(s => /health|hp|wound/i.test(s.id + ' ' + s.name));
  return { healthStatId: health?.id ?? '', armorStatId: null, movementStatId: null, actionsPerUnit: 2, moveAllowance: 6,
    rangedRange: 12, meleeRange: 1.5, interactionRange: 2, attack: defaultMechanic(), hacking: defaultMechanic(),
    damage: 1, penetration: 0, dangerousDamage:1, objectiveId: null, objectivePoints: 1, roundLimit: 0 };
}

function unit(runtime: BattleRuntime, id: string): DeployedUnit {
  const found = runtime.setup.units.find(x => x.id === id);
  if (!found) throw new Error(`Unit "${id}" was not found.`);
  return found;
}
function active(runtime: BattleRuntime, id: string): DeployedUnit {
  const found = unit(runtime, id);
  if (runtime.eliminated.includes(id) || !found.position) throw new Error(`Unit "${id}" is eliminated or not deployed.`);
  return found;
}
function currentTeam(runtime: BattleRuntime): string { return runtime.teamOrder[runtime.turnIndex]; }
function phase2ReserveIds(rules: BattleRules): Set<string> { const configuration=rules.phase2??rules.milestone?.phase2; return new Set(configuration?.scenarios.find(scenario=>scenario.id===configuration.activeScenarioId)?.reserves.flatMap(reserve=>reserve.unitIds)??[]); }
function assertTurn(runtime: BattleRuntime, id: string): void {
  if (unit(runtime, id).teamId !== currentTeam(runtime)) throw new Error('It is not that unit team\'s turn.');
}
function pushEvent(runtime: BattleRuntime, action: BattleAction | string, summary: string, details: string[], check?: CheckRun, teamId = currentTeam(runtime)): void {
  runtime.events.push({ seq: runtime.events.length, round: runtime.round, teamId, action, summary, details, ...(check ? { check } : {}) });
}
function validMechanic(value: unknown): value is Mechanic {
  const m = value as Mechanic;
  return !!m && typeof m === 'object' && m.schema === 'nexus.mechanic' && m.version === 1 && finite(m.sides) && m.sides >= 2 && Number.isInteger(m.count) && m.count >= 1 && finite(m.modifier) && finite(m.target);
}
function seededOrder(ids: string[], seed: number): string[] {
  const result = [...ids]; let state = (seed >>> 0) || 1;
  for (let i = result.length - 1; i > 0; i--) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; const j = state % (i + 1); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
function initiativeSnapshot(setup: BattleSetup, rules: BattleRules, seed: number, round: number, eliminated: string[] = []): NonNullable<BattleRuntime['initiative']> {
  const statId = rules.initiativeStatId!;
  const scores = Object.fromEntries(setup.units.filter(u => u.position && !eliminated.includes(u.id)).map(u => [u.id, (u.stats[statId] ?? 0) + (profileStatBonuses(setup.content, u.profileSnapshot)[statId] ?? 0)]));
  const ties = seededOrder(Object.keys(scores), (seed + Math.imul(round, 2654435761)) >>> 0);
  const tieIndex = new Map(ties.map((id, index) => [id, index]));
  const direction = rules.initiativeDirection ?? 'highest';
  const order = Object.keys(scores).sort((a, b) => (direction === 'highest' ? scores[b] - scores[a] : scores[a] - scores[b]) || tieIndex.get(a)! - tieIndex.get(b)!);
  return {order, scores};
}
function healthOf(runtime: BattleRuntime, u: DeployedUnit): number { return u.stats[runtime.rules.healthStatId] ?? 0; }
function mechanicFor(runtime: BattleRuntime, actor: DeployedUnit, target?: DeployedUnit, mechanic?: Mechanic): Mechanic {
  const base = clone(mechanic ?? runtime.rules.attack);
  // Stat binding resolution belongs to the injected check resolver; retaining bindings
  // here lets the resolver apply equipment bonuses and advanced audit state atomically.
  void runtime; void actor; void target;
  return base;
}
function weapon(runtime: BattleRuntime, actor: DeployedUnit, weaponId?: string) {
  if (!weaponId) return null;
  const loadout = actor.profileSnapshot.loadout ?? [];
  const id = weaponId ?? loadout.find(x => runtime.setup.content.equipment?.find(e => e.id === x.equipmentId)?.weapon)?.equipmentId;
  const entry = loadout.find(x => x.equipmentId === id);
  const equipment = runtime.setup.content.equipment?.find(x => x.id === id);
  if (!equipment?.weapon || !entry) throw new Error('The unit does not have that weapon equipped.');
  return { ...equipment.weapon, id: equipment.id };
}
function nearby(runtime: BattleRuntime, actor: DeployedUnit, id: string): boolean {
  const target = runtime.setup.board.markers.find(x => x.id === id) ?? runtime.setup.board.elements.find(x => x.id === id);
  if (!target || !actor.position) return false;
  let tx = target.x + ('w' in target ? target.w / 2 : 0), ty = target.y + ('d' in target ? target.d / 2 : 0), tz = 0;
  if ('parentId' in target) {
    const parent = runtime.setup.board.structures.find(s => s.id === target.parentId);
    if (parent) { tx += parent.x; ty += parent.y; tz = elevation(runtime.setup.board, parent) + ((target.floor ?? 1) - 1) * parent.height / parent.floors; }
  }
  const horizontal=footprintDistance({shape:actor.baseShape,width:actor.baseDiameter,depth:actor.baseDepth,facing:actor.facing},actor.position.x,actor.position.y,{shape:'w' in target&&target.type!=='objective'?'rectangle':'circle',width:'w' in target?target.w:0,depth:'d' in target?target.d:0},tx,ty);
  return Math.hypot(horizontal,actor.position.z-tz)<=runtime.rules.interactionRange;
}
function setTerrainState(runtime: BattleRuntime, id: string, patch: Record<string, boolean>): void {
  const config = runtime.setup.spatial ?? defaultSpatialConfig(runtime.setup.board);
  config.states[id] = { ...(config.states[id] ?? {}), ...patch };
  runtime.setup.spatial = config;
}
function finish(runtime: BattleRuntime,finalizePhase2=false): void {
  if(runtime.phase2){if(finalizePhase2)finishPhase2(runtime);else{const outcome=phase2Victory(runtime,runtime.phase2);if(outcome.status==='finished'){runtime.status='finished';runtime.winner=outcome.winner;delete runtime.reaction;}}return;}
  const teamsAlive = runtime.teamOrder.filter(team => runtime.setup.units.some(u => u.teamId === team && !runtime.eliminated.includes(u.id)));
  const reached = runtime.teamOrder.filter(team => runtime.scores[team] >= runtime.rules.objectivePoints && runtime.rules.objectivePoints > 0);
  const scoreWinner = reached.length === 1 ? reached[0] : null;

  if (scoreWinner || teamsAlive.length <= 1 || (runtime.rules.roundLimit > 0 && runtime.round > runtime.rules.roundLimit)) {
    const highest=Math.max(...Object.values(runtime.scores));const leaders=runtime.teamOrder.filter(t=>runtime.scores[t]===highest);
    runtime.status = 'finished'; runtime.winner = scoreWinner ?? (teamsAlive.length === 1 ? teamsAlive[0] : leaders.length===1?leaders[0]:null);
    delete runtime.reaction;
  }
}

function hasRangedLine(runtime: BattleRuntime, actorId: string, targetId: string, weaponId?: string): boolean {
  try {
    const actor = active(runtime, actorId), target = active(runtime, targetId);
    if (actor.teamId === target.teamId) return false;
    const w = weapon(runtime, actor, weaponId);
    if (w && w.targetShape !== 'single') return false;
    const sight = queryVisibility(runtime.setup, runtime.setup.spatial ?? defaultSpatialConfig(runtime.setup.board), actorId, targetId, {range:10000,origin:'base',target:'silhouette'});
    const factor=runtime.setup.spatial?.scenario?.sightRangeMultiplier??1;
    const range = (w ? Math.max(0, ...w.rangeBands.map(b => b.max)) : runtime.rules.rangedRange)*factor;
    const band = w?.rangeBands.find(entry => sight.distance >= entry.min*factor && sight.distance <= entry.max*factor);
    const ammoKey = `${actorId}:${w?.id ?? 'unarmed'}`;
    return sight.visible && sight.distance <= range && (!w || !!band) && !(w?.ammunition !== null && w && (runtime.ammunition[ammoKey] ?? w.ammunition) <= 0);
  } catch { return false; }
}

/** Currently queued reaction units, with dead or over-limit entries omitted. */
export function reactionCandidates(runtime: BattleRuntime): string[] {
  if (!runtime.reaction || !runtime.rules.reactions) return [];
  const limit = runtime.rules.reactions.perUnitPerRound;
  return runtime.reaction.eligible.slice(runtime.reaction.index).filter(id => {
    const candidate = runtime.setup.units.find(u => u.id === id);
    return !!candidate && candidate.position !== null && !runtime.eliminated.includes(id) && (runtime.reactionsUsed?.[id] ?? 0) < limit && canAffordResources(runtime,id,'react');
  });
}

/** Legal ranged choices for the current reaction target. Null selects the rules-level ranged attack. */
export function availableReactionWeapons(runtime: BattleRuntime, actorId: string): Array<string|null> {
  if (!runtime.reaction || reactionCandidates(runtime)[0] !== actorId || !canAffordResources(runtime,actorId,'react')) return [];
  const choices: Array<string|null> = [];
  if (hasRangedLine(runtime,actorId,runtime.reaction.triggerActorId)) choices.push(null);
  const actor = runtime.setup.units.find(u => u.id === actorId);
  for (const entry of actor?.profileSnapshot.loadout ?? []) if (!choices.includes(entry.equipmentId) && hasRangedLine(runtime,actorId,runtime.reaction.triggerActorId,entry.equipmentId)) choices.push(entry.equipmentId);
  return choices;
}


function hasAnyRangedLine(runtime: BattleRuntime, actorId: string, targetId: string): boolean {
  if (hasRangedLine(runtime,actorId,targetId)) return true;
  const actor = runtime.setup.units.find(u => u.id === actorId);
  return (actor?.profileSnapshot.loadout ?? []).some(entry => hasRangedLine(runtime,actorId,targetId,entry.equipmentId));
}

function openReaction(runtime: BattleRuntime, triggerActorId: string, trigger: 'move'|'attack', targetOnly?: string): void {
  const rules = runtime.rules.reactions;
  if (!rules || !(trigger === 'move' ? rules.afterMove : rules.afterAttack) || runtime.eliminated.includes(triggerActorId)) return;
  const triggerUnit = unit(runtime, triggerActorId);
  const teamIndex = new Map(runtime.teamOrder.map((id,index) => [id,index]));
  const setupIndex = new Map(runtime.setup.units.map((u,index) => [u.id,index]));
  const eligible = runtime.setup.units.filter(candidate => candidate.teamId !== triggerUnit.teamId && (!targetOnly || candidate.id === targetOnly) &&
    !runtime.eliminated.includes(candidate.id) && (runtime.reactionsUsed?.[candidate.id] ?? 0) < rules.perUnitPerRound && canAffordResources(runtime,candidate.id,'react') && hasAnyRangedLine(runtime,candidate.id,triggerActorId))
    .sort((a,b) => teamIndex.get(a.teamId)! - teamIndex.get(b.teamId)! || setupIndex.get(a.id)! - setupIndex.get(b.id)!).map(u => u.id);
  if (eligible.length) runtime.reaction = {triggerActorId,trigger,eligible,index:0};
}

function advanceReaction(runtime: BattleRuntime): void {
  if (!runtime.reaction) return;
  runtime.reaction.index += 1;
  while (runtime.reaction && runtime.reaction.index < runtime.reaction.eligible.length) {
    const id = runtime.reaction.eligible[runtime.reaction.index];
    if (reactionCandidates(runtime)[0] === id) break;
    runtime.reaction.index += 1;
  }
  if (runtime.reaction.index >= runtime.reaction.eligible.length || runtime.eliminated.includes(runtime.reaction.triggerActorId)) delete runtime.reaction;
}

async function resolveAttack(next: BattleRuntime, actorId: string, targetId: string, mode: 'ranged'|'melee', weaponId: string|undefined, manualRolls: number[]|undefined, resolver: BattleCheckResolver, details: string[]): Promise<CheckRun> {
  const actor = active(next, actorId), nextActor = actor;
  let target = active(next, targetId); if (target.teamId === actor.teamId) throw new Error('Cannot attack a friendly unit.');
  const w = weapon(next, nextActor, weaponId);
  const config=next.setup.spatial??defaultSpatialConfig(next.setup.board);
  const sight=queryVisibility(next.setup,config,actor.id,target.id,{range:10000,origin:'base',target:'silhouette'});
  const band=w?.rangeBands.find(entry=>sight.distance>=entry.min*(config.scenario?.sightRangeMultiplier??1)&&sight.distance<=entry.max*(config.scenario?.sightRangeMultiplier??1));
  const range=(mode==='melee'?next.rules.meleeRange:(w?Math.max(0,...w.rangeBands.map(b=>b.max)):next.rules.rangedRange))*(config.scenario?.sightRangeMultiplier??1);
  if((w&&!band)||sight.distance>range||!sight.visible)throw Error('Attack requires a clear sight line and a valid range band.');
  details.push(`Range ${sight.distance.toFixed(2)} inches; cover ${Math.round(sight.cover*100)}%.`,...sight.explanation);
  const areaPreview=w&&w.targetShape!=='single'?(()=>{const areaRule:AreaRule={shape:w.targetShape,size:w.areaSize,coneAngle:w.coneAngle??60,lineWidth:w.lineWidth??1,range,sameFloor:false,heightTolerance:Math.max(next.setup.board.width,next.setup.board.depth),requireSight:true,obstruction:'block',includeSelf:false,friendlyFire:false,maxTargets:500,order:'setup',checks:'shared',damage:'shared',falloff:[{distance:0,multiplier:1}]},origin=w.targetShape==='circle'?target.position!:actor.position!,preview=previewArea(next.setup,config,actor.id,origin,target.position!,areaRule);if(!preview.legal)throw Error(preview.errors.join(' '));return preview;})():null;
  const ammoKey = `${actor.id}:${w?.id ?? 'unarmed'}`; if (w?.ammunition !== null && w && (next.ammunition[ammoKey] ?? w.ammunition) <= 0) throw new Error('No ammunition remains.');
  const mech = mechanicFor(next, nextActor, target, w?.check ?? next.rules.attack);if(band?.modifier){if(mech.mode==='count_successes')throw Error('Numeric range modifiers are not supported for success pools. Use a zero-modifier band.');mech.modifier+=band.modifier;}details.push(`Range modifier ${band?.modifier??0}.`);
  const request: BattleCheckRequest = { mechanic: mech, setup: next.setup, actorId: actor.id, targetId: target.id, seed: next.seed + next.checkIndex++, manualRolls, statuses:next.statuses };
  details.push(`Target: ${target.profileSnapshot.name} / ${next.setup.content.teams.find(t=>t.id===target.teamId)?.name??target.teamId}.`);
  const check = await resolver(request);Object.assign(next,applyBattleCheckEffects(next,check,actor.id,target.id));target=unit(next,targetId);
  if(w&&w.targetShape!=='single'){
    const preview=areaPreview!;
    details.push(`${w.targetShape} template ${w.areaSize} inches affects ${preview.targets.map(entry=>unit(next,entry.unitId).profileSnapshot.name).join(', ')}. The attack check, AP and ammunition are shared once.`);
    if(check.result.success)for(const areaTarget of preview.targets){let victim=unit(next,areaTarget.unitId);if(areaTarget.unitId!==targetId){Object.assign(next,applyBattleCheckEffects(next,check,actor.id,areaTarget.unitId));victim=unit(next,areaTarget.unitId);}const armor=next.rules.armorStatId?milestoneStatValue(next,victim.id,next.rules.armorStatId,(victim.stats[next.rules.armorStatId]??0)+(profileStatBonuses(next.setup.content,victim.profileSnapshot)[next.rules.armorStatId]??0)):0,dealt=Math.max(0,w.damage-Math.max(0,armor-w.penetration));victim.stats[next.rules.healthStatId]=Math.max(0,healthOf(next,victim)-dealt);details.push(`${victim.profileSnapshot.name} takes ${dealt} area damage (armor ${armor}, penetration ${w.penetration}).`);if(healthOf(next,victim)<=0){victim.position=null;next.actions[victim.id]=0;if(!next.eliminated.includes(victim.id))next.eliminated.push(victim.id);details.push(`${victim.id} was eliminated.`);}}
    else details.push('The shared area attack check failed.');
    if(w.ammunition!==null)next.ammunition[ammoKey]=(next.ammunition[ammoKey]??w.ammunition)-1;
    return check;
  }
  if (!check.result.success) details.push('The attack check failed.'); else {
    const damage = w?.damage ?? next.rules.damage, penetration = w?.penetration ?? next.rules.penetration, armor = next.rules.armorStatId ? milestoneStatValue(next,target.id,next.rules.armorStatId,(target.stats[next.rules.armorStatId] ?? 0)+(profileStatBonuses(next.setup.content,target.profileSnapshot)[next.rules.armorStatId]??0)) : 0;
    const dealt = Math.max(0, damage - Math.max(0, armor - penetration)); target.stats[next.rules.healthStatId] = Math.max(0, healthOf(next, target) - dealt); details.push(`Hit for ${dealt} damage (armor ${armor}, penetration ${penetration}).`);
    if (healthOf(next, target) <= 0) { target.position = null; next.actions[target.id] = 0; if(!next.eliminated.includes(target.id))next.eliminated.push(target.id); details.push(`${target.id} was eliminated.`); }
  }
  if (w?.ammunition !== null && w) next.ammunition[ammoKey] = (next.ammunition[ammoKey] ?? w.ammunition) - 1;
  return check;
}

function spendResources(runtime: BattleRuntime, actorId: string, key: BattleResourceCostKey, details: string[]): void {
  const actor = unit(runtime,actorId);
  for (const cost of resourceCostsFor(runtime.rules,key)) {
    if (cost.amount === 0) continue;
    const definition = runtime.setup.content.stats.find(stat => stat.id === cost.statId)!;
    actor.stats[cost.statId] = (actor.stats[cost.statId] ?? 0) - cost.amount;
    if (actor.stats[cost.statId] < Math.max(0,definition.min)) throw new Error(`The unit cannot pay the full ${definition.name} resource cost.`);
    const name = definition.name;
    details.push(`${name}: spent ${cost.amount}; ${actor.stats[cost.statId]} remaining.`);
  }
}

function recoverRoundResources(runtime: BattleRuntime): string[] {
  if (!runtime.rules.resourceRecovery?.length || (runtime.rules.roundLimit > 0 && runtime.round > runtime.rules.roundLimit)) return [];
  const details: string[] = [];
  for (const candidate of runtime.setup.units) {
    if (!candidate.position || runtime.eliminated.includes(candidate.id)) continue;
    for (const recovery of runtime.rules.resourceRecovery) {
      const current = candidate.stats[recovery.statId] ?? 0;
      const gain = Math.max(0,Math.min(recovery.amount,recovery.cap-current));
      candidate.stats[recovery.statId] = current + gain;
      const statName = runtime.setup.content.stats.find(stat => stat.id === recovery.statId)?.name ?? recovery.statId;
      details.push(`${candidate.profileSnapshot.name} recovers ${gain} ${statName}; ${candidate.stats[recovery.statId]} current (cap ${recovery.cap}).`);
    }
  }
  return details;
}

/** Arriving units join the frozen round queue; existing initiative scores stay unchanged. */
function syncReserveInitiative(runtime: BattleRuntime): void {
  if (!runtime.initiative) return;
  const snapshot = initiativeSnapshot(runtime.setup, runtime.rules, runtime.seed, runtime.round, runtime.eliminated);
  for (const id of snapshot.order) if (!runtime.initiative.order.includes(id)) {
    runtime.initiative.order.push(id);
    (runtime.initiative.arrivals ??= []).push(id);
    runtime.initiative.scores[id] = snapshot.scores[id];
  }
}

function pendingReserveTeam(runtime: BattleRuntime): string | undefined {
  return runtime.teamOrder.find(teamId => runtime.setup.units.some(unit => unit.teamId === teamId && runtime.phase2?.reserves[unit.id]?.undeployed && !runtime.eliminated.includes(unit.id)) && !runtime.phase2?.boundaryKeys.includes(`reserves:team-turn-start:round:${runtime.round}:team:${teamId}`));
}

function advanceScenarioTurn(previous: BattleRuntime | null, runtime: BattleRuntime): BattleRuntime {
  let next = runtime;
  if(previous&&next.round>previous.round){reconcileObjectives(previous,next);scoreObjectiveBoundary(next,'round',`round:${previous.round}`);}
  if (!previous || next.round > previous.round) {
    next = advanceReserveBoundary(next, 'round-start', `round:${next.round}`);
    next = advanceTerrainBoundary(next, 'round-start', `round:${next.round}`);
    if (next.initiative) {
      next.initiative = initiativeSnapshot(next.setup, next.rules, next.seed, next.round, next.eliminated);
      const first = initiativeQueue(next)[0];
      if (first) next.turnIndex = next.teamOrder.indexOf(unit(next, first).teamId);
    }
  }
  next = advanceReserveBoundary(next, 'team-turn-start', `round:${next.round}:team:${currentTeam(next)}`, currentTeam(next));
  next = advanceTerrainBoundary(next, 'team-turn-start', `round:${next.round}:team:${currentTeam(next)}`);
  syncReserveInitiative(next);
  if (next.initiative && !next.activation?.unitIds.length) {
    const first = initiativeQueue(next)[0];
    if (first) next.turnIndex = next.teamOrder.indexOf(unit(next, first).teamId);
  }
  return next;
}

export function startBattle(setup: BattleSetup, rules: BattleRules, seed: number): BattleRuntime {
  const resetSnapshot = {setup: clone(setup), rules: clone(rules), seed};
  const checked = validateBattleSetup(setup),reserveIds=phase2ReserveIds(rules);const readiness=deploymentReadiness(checked,reserveIds);if(readiness.length)throw Error(readiness.join(' ')); if (!finite(seed)) throw new Error('Battle seed must be finite.');
  if (!rules || checked.teamIds.length < 2 || checked.units.some(u => !u.position&&!reserveIds.has(u.id)) || !rules.healthStatId || !checked.content.stats.some(s => s.id === rules.healthStatId) || !finite(rules.actionsPerUnit) || !Number.isInteger(rules.actionsPerUnit) || rules.actionsPerUnit < 1 || !finite(rules.moveAllowance) || rules.moveAllowance < 0 || !finite(rules.rangedRange) || rules.rangedRange < 0 || !finite(rules.meleeRange) || rules.meleeRange < 0 || !finite(rules.interactionRange) || rules.interactionRange < 0 || !finite(rules.objectivePoints) || rules.objectivePoints < 1 || !Number.isInteger(rules.objectivePoints)) throw new Error('Invalid battle rules or battle readiness.');
  if (checked.units.some(u => (u.stats[rules.healthStatId] ?? 0) <= 0)) throw new Error('All deployed units must have positive health.');
  const teamOrder = seededOrder(checked.teamIds, seed);
  if (!validMechanic(rules.attack) || !validMechanic(rules.hacking) || !finite(rules.damage) || rules.damage < 0 || !finite(rules.penetration) || rules.penetration < 0) throw new Error('Invalid battle mechanics or damage rules.');
  checked.spatial = checked.spatial ?? defaultSpatialConfig(checked.board);
  const initiativeMode = rules.turnMode === 'initiative-unit';
  const alternating = rules.turnMode === 'alternating-unit' || rules.turnMode === 'alternating-squad' || initiativeMode;
  if (initiativeMode && (typeof rules.initiativeStatId !== 'string' || !checked.content.stats.some(stat => stat.id === rules.initiativeStatId) || checked.units.some(unit => !finite(unit.stats[rules.initiativeStatId!]))) ) throw new Error('Initiative unit mode requires a valid initiative stat on every unit.');
  if (rules.initiativeDirection !== undefined && !['highest','lowest'].includes(rules.initiativeDirection)) throw new Error('Invalid initiative direction.');
  const actionLimits = Object.fromEntries(checked.units.map(u => [u.id, rules.actionStatId == null ? rules.actionsPerUnit : Math.max(0, Math.min(1000, Math.floor((u.stats[rules.actionStatId] ?? 0) + (profileStatBonuses(checked.content, u.profileSnapshot)[rules.actionStatId] ?? 0))))]));
  const actions = Object.fromEntries(checked.units.map(u => [u.id, alternating ? 0 : (u.teamId === teamOrder[0] ? actionLimits[u.id] : 0)]));
  const scores = Object.fromEntries(checked.teamIds.map(id => [id, 0]));
  const initiative = initiativeMode ? initiativeSnapshot(checked, rules, seed, 1) : undefined;
  const firstInitiativeTeam = initiativeMode ? (checked.units.find(u => u.id === initiative!.order[0])?.teamId ?? teamOrder[0]) : teamOrder[0];
  let result: BattleRuntime = { schema: 'nexus.battle', version: 1, id: `${checked.id}:battle:${seed}`, setup: checked, rules: clone(rules), seed, checkIndex: 0, round: 1, teamOrder, turnIndex: Math.max(0, teamOrder.indexOf(firstInitiativeTeam)),
    actions, actionLimits, scores, eliminated: [], ammunition: {}, objectiveOwner: null, capturedThisTurn: false, status: 'playing', winner: null, events: [], ...(alternating ? { activation: { unitIds: [], completed: [] } } : {}), ...(initiative ? {initiative} : {}) };
  if (rules.reactions) result.reactionsUsed = Object.fromEntries(checked.units.map(u => [u.id,0]));
  if(rules.milestone)result.milestone=createMilestoneBattleState(result,rules.milestone);
  const phase2Configuration = rules.phase2 ?? rules.milestone?.phase2 ?? (rules.milestone ? defaultPhase2Configuration(checked,rules.milestone.system.id,rules.milestone.system.revision,rules.roundLimit) : undefined);
  if (phase2Configuration && !rules.phase2 && !rules.milestone?.phase2 && rules.objectiveId) {
    // Basic battle controls remain authoritative when no scenario package was authored.
    const marker=checked.board.markers.find(item=>item.id===rules.objectiveId);
    if(marker)phase2Configuration.objectives=[{id:marker.id,name:marker.name,markerId:marker.id,kind:'capture',points:1,interactionRange:rules.interactionRange,scoreBoundary:'interaction',contestedBlocksScore:true}];
    phase2Configuration.victory.threshold=rules.objectivePoints;
  }
  if (phase2Configuration) {
    result.phase2 = createPhase2Runtime(result, phase2Configuration);
    const readiness = scenarioReadiness(result, result.phase2);
    if (!readiness.ready) throw Error(readiness.errors.join(' '));
    resetSnapshot.rules.phase2 = clone(phase2Configuration);
    result.rules.phase2 = clone(phase2Configuration);
    result.phase2.resetSnapshot = resetSnapshot;
    result = applyScenarioStartingState(result);
    result = advanceTerrainBoundary(result, 'battle-start', result.id);
    result = advanceReserveBoundary(result, 'battle-start', result.id);
    result = advanceScenarioTurn(null, result);
    for (const candidate of result.setup.units) {
      result.actionLimits![candidate.id] = actionBudget(result, candidate.id);
      result.actions[candidate.id] = !alternating && candidate.position && !result.eliminated.includes(candidate.id) && candidate.teamId === currentTeam(result) ? result.actionLimits![candidate.id] : 0;
    }
    afterScenarioAction({...result,setup:resetSnapshot.setup},result,{type:'endTurn'});
    result = reconcileMilestoneResources(result);
  }
  const startedInitiative = result.initiative;
  pushEvent(result, 'initiative', 'Initiative determined.', startedInitiative ? [`Seed ${seed}; round 1 tie order.`, `Direction: ${rules.initiativeDirection ?? 'highest'}.`, `Order: ${startedInitiative.order.map(id => `${id} (${startedInitiative.scores[id]})`).join(', ')}.`] : [`Seed ${seed}.`, `Team ${teamOrder[0]} begins.`]);
  if (result.phase2) finish(result,true);
  return validateBattleRuntime(result);
}

export function validateBattleRuntime(value: unknown): BattleRuntime {
  if (removedReferencePointer(value)) throw new Error(REMOVED_REFERENCE_BATTLE_MESSAGE);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid battle runtime.');
  const candidate = value as BattleRuntime;
  if (candidate.schema !== 'nexus.battle' || candidate.version !== 1) throw new Error('Unsupported battle runtime schema.');
  const setup = validateBattleSetup(candidate.setup);
  const rules = candidate.rules;
  if (!rules || typeof rules !== 'object' || !rules.healthStatId || !setup.content.stats.some(s => s.id === rules.healthStatId) || (rules.armorStatId !== null && !setup.content.stats.some(s => s.id === rules.armorStatId)) || (rules.movementStatId !== null && !setup.content.stats.some(s => s.id === rules.movementStatId))) throw new Error('Invalid battle stat references.');
  for (const [key, value] of Object.entries(rules)) if (key !== 'healthStatId' && key !== 'armorStatId' && key !== 'movementStatId' && key !== 'objectiveId' && key !== 'attack' && key !== 'hacking' && key !== 'turnMode' && key !== 'actionStatId' && key !== 'actionCosts' && key !== 'resourceCosts' && key !== 'resourceRecovery' && key !== 'initiativeStatId' && key !== 'initiativeDirection' && key !== 'reactions' && key !== 'milestone' && key !== 'phase2' && !finite(value)) throw new Error(`Invalid battle rule ${key}.`);
  if (!Number.isInteger(rules.actionsPerUnit) || rules.actionsPerUnit < 1 || rules.moveAllowance < 0 || rules.rangedRange < 0 || rules.meleeRange < 0 || rules.interactionRange < 0 || !Number.isInteger(rules.objectivePoints) || rules.objectivePoints < 1 || rules.roundLimit < 0 || !validMechanic(rules.attack) || !validMechanic(rules.hacking) || !finite(rules.damage) || rules.damage < 0 || !finite(rules.penetration) || rules.penetration < 0) throw new Error('Invalid battle rules.');
  if (!finite(candidate.seed) || !Number.isInteger(candidate.round) || candidate.round < 1 || !Number.isInteger(candidate.turnIndex) || candidate.turnIndex < 0 || candidate.turnIndex >= setup.teamIds.length || !Number.isInteger(candidate.checkIndex) || candidate.checkIndex < 0 || typeof candidate.capturedThisTurn !== 'boolean' || !Array.isArray(candidate.teamOrder) || candidate.teamOrder.length !== setup.teamIds.length) throw new Error('Invalid battle runtime turn fields.');
  if (candidate.teamOrder.some(id => !setup.teamIds.includes(id)) || new Set(candidate.teamOrder).size !== candidate.teamOrder.length) throw new Error('Invalid battle team order.');
  if (!candidate.actions || !candidate.scores || !Array.isArray(candidate.eliminated) || !Array.isArray(candidate.events)) throw new Error('Invalid battle runtime state.');
  if (new Set(candidate.eliminated).size !== candidate.eliminated.length || candidate.eliminated.some(id => !setup.units.some(u => u.id === id))) throw new Error('Invalid eliminated unit references.');
  for (const u of setup.units) if (!finite(candidate.actions[u.id]) || candidate.actions[u.id] < 0) throw new Error(`Invalid action budget for ${u.id}.`);
  for (const id of setup.teamIds) if (!finite(candidate.scores[id]) || candidate.scores[id] < 0) throw new Error(`Invalid score for ${id}.`);
  for (const [id, amount] of Object.entries(candidate.ammunition)) if (!setup.units.some(u => id.startsWith(`${u.id}:`)) || !finite(amount) || amount < 0) throw new Error('Invalid ammunition state.');
  candidate.events.forEach((event, index) => { if (!event || event.seq !== index || !Number.isInteger(event.round) || event.round < 1 || typeof event.summary !== 'string' || !Array.isArray(event.details)) throw new Error('Invalid battle event log.'); });
  const reserveIds=phase2ReserveIds(rules); for (const u of setup.units) if (!reserveIds.has(u.id) && candidate.eliminated.includes(u.id) !== (u.position === null || (u.stats[candidate.rules.healthStatId] ?? 0) <= 0)) throw new Error(`Elimination state does not match ${u.id}.`);
  if (!['playing', 'paused', 'finished'].includes(candidate.status) || (candidate.winner !== null && !setup.teamIds.includes(candidate.winner))) throw new Error('Invalid battle status.');
  validateRuntimeFields({...candidate,setup});
  validateMilestoneBattleState({...candidate,setup});
  validatePhase2Runtime({...candidate,setup});
  validateAutomation({...candidate,setup});
  return clone({ ...candidate, setup });
}

export async function executeBattleAction(input: BattleRuntime, action: BattleAction, resolver: BattleCheckResolver): Promise<BattleRuntime> {
  const prepared=validateBattleRuntime(input);
  const initialPhaseEvents=prepared.phase2?.events.length??0;
  const pending=prepared.phase2?.pendingObjective;
  if(pending&&!(action.type==='objectiveInteract'&&action.actorId===pending.actorId&&action.objectiveId===pending.objectiveId&&action.operation===pending.operation)&&action.type!=='scenarioReset')throw Error('Resolve the pending objective check first.');
  if(action&&'terrainId' in action&&action.terrainId){
    const state=prepared.setup.spatial?.states[action.terrainId],actor='actorId' in action?prepared.setup.units.find(unit=>unit.id===action.actorId):undefined;
    if(state?.enabled===false)throw Error('This terrain entity is disabled.');
    const definition=action.type==='authored'?prepared.milestone?.configuration.system.actions.find(item=>item.id===action.actionId):undefined;
    const template=action.type==='authored'?definition?.template??(definition?.tags.includes('interact')?'interact':undefined):action.type;
    if(template==='interact'&&state?.ownerId&&state.ownerId!==actor?.teamId)throw Error('This terrain is controlled by another team.');
  }
  if(action?.type==='endTurn'&&prepared.status==='playing'){
    if(pendingScenarioChoice(prepared))throw Error('Resolve pending actions and reactions before ending the turn.');
    const group=prepared.activation?.unitIds??prepared.setup.units.filter(unit=>unit.teamId===currentTeam(prepared)).map(unit=>unit.id);
    for(const id of group)applyScenarioHazards(prepared,id,'end-activation',`event:${prepared.events.length}`);
  }
  syncScenarioTerrain(prepared);
  const modifier=scenarioCheckModifier(prepared);
  const resolve:BattleCheckResolver=request=>resolver({...request,mechanic:{...request.mechanic,modifier:request.mechanic.modifier+modifier}});
  const next=await executeBattleActionCore(reconcileMilestoneResources(prepared),action,resolve);
  if(action.type!=='scenarioReset'){
    if(next.phase2&&!next.phase2.outcome&&next.status==='finished'){next.status='playing';next.winner=null;}
    afterScenarioAction(prepared,next,action);
    reconcileObjectives(prepared,next);
    const details=next.phase2?.events.slice(initialPhaseEvents).filter(event=>['terrain','hazard','environment'].includes(event.type)).flatMap(event=>[event.summary,...event.details])??[];
    if(next.events.at(-1))next.events.at(-1)!.details.push(...details);
    if(modifier&&next.events.at(-1)?.check)next.events.at(-1)!.details.push(`Environment check modifier ${modifier}.`);
  }
  finish(next,true);
  return validateBattleRuntime(reconcileMilestoneResources(next));
}

async function executeBattleActionCore(input: BattleRuntime, action: BattleAction, resolver: BattleCheckResolver): Promise<BattleRuntime> {
  const milestoneTypes=['authored','advancedMove','equipmentUse','equipmentReload','equipmentSwitch','interruptChoice','continueArea','sequenceStart','sequenceDice','sequenceResolve','morale','resourceEffect','recover','forcedMove'];
  const phase2Types=['reserveDeploy','objectiveInteract','scenarioReset','endBattle'];
  if(!action||!['endTurn','move','attack','hack','interact','capture','demolish','activate','react','passReaction','decisionCheck','retreatMove',...milestoneTypes,...phase2Types].includes(action.type))throw Error('Unsupported battle action.');
  const runtime = validateBattleRuntime(input);
  if(action.type==='decisionCheck'||action.type==='retreatMove'){validateDecision(runtime,action);const result=await executeDecision(runtime,action,resolver);pushEvent(result.runtime,action,result.summary,result.details,result.check);return result.runtime;}
  if (action.type === 'scenarioReset') return scenarioReset(runtime, startBattle);
  if (runtime.status !== 'playing') throw new Error('Battle is not playing.');
  if (runtime.reaction && action.type !== 'react' && action.type !== 'passReaction') throw new Error('Resolve the pending reaction window first.');
  if(action.type==='endBattle'){if(!runtime.phase2||pendingScenarioChoice(runtime))throw Error('Resolve pending choices before ending a scenario.');const next=clone(runtime);reconcileObjectives(runtime,next);finishPhase2(next,true);pushEvent(next,action,'Battle ended.',[next.phase2!.outcome!.reason]);return next;}
  if(action.type==='capture'&&runtime.phase2&&!runtime.phase2.configuration.objectives.some(o=>o.id===runtime.rules.objectiveId))throw Error('Select an objective from the scenario controls.');
  if(action.type==='capture'&&runtime.phase2?.configuration.objectives.some(o=>o.id===runtime.rules.objectiveId))return executeBattleActionCore(runtime,{type:'objectiveInteract',actorId:action.actorId,objectiveId:runtime.rules.objectiveId!,operation:'capture'},resolver);
  if (action.type === 'reserveDeploy' || action.type === 'objectiveInteract') {
    if (!runtime.phase2) throw Error('This battle has no linked Phase 2 scenario package.');
    if (action.type === 'objectiveInteract') { assertTurn(runtime, action.actorId); active(runtime, action.actorId); }
    const next=clone(runtime), state=next.phase2!;
    if (action.type === 'reserveDeploy') {
      const arrived = deployScenarioReserve(runtime, action.unitId, action.zoneId, action.position);
      syncReserveInitiative(arrived);
      pushEvent(arrived, action, arrived.phase2!.events.at(-1)!.summary, arrived.phase2!.events.at(-1)!.details);
      finish(arrived);
      return validateBattleRuntime(reconcileMilestoneResources(arrived));
    }
    const objectiveAction=action as Extract<BattleAction,{type:'objectiveInteract'}>;
    const definition=state.configuration.objectives.find(o=>o.id===objectiveAction.objectiveId);
    const error=objectiveInteractionError(next,state,objectiveAction.actorId,objectiveAction.objectiveId,objectiveAction.operation);if(error)throw Error(error);
    const needsCheck=definition!.interactionCheckId&&objectiveAction.operation!=='drop';
    if(needsCheck&&!objectiveAction.resolveCheck&&objectiveAction.manualRolls===undefined){state.pendingObjective={actorId:objectiveAction.actorId,objectiveId:objectiveAction.objectiveId,operation:objectiveAction.operation};pushEvent(next,action,'Objective check awaits dice.',['Enter manual dice or resolve with seeded dice.']);return next;}
    delete state.pendingObjective;
    let check:CheckRun|undefined;const actor=unit(next,objectiveAction.actorId);
    if(needsCheck){const mechanic=next.milestone!.configuration.system.mechanics.find(m=>m.id===definition!.interactionCheckId)!.value;check=await resolver({mechanic:mechanicFor(next,actor,undefined,mechanic as Mechanic),setup:next.setup,actorId:actor.id,seed:next.seed+next.checkIndex++,manualRolls:objectiveAction.manualRolls,statuses:next.statuses});Object.assign(next,applyBattleCheckEffects(next,check,actor.id));}
    const details:string[]=[];
    if(!check||check.result.success){const result=updateObjectiveState(next,next.phase2!,actor.id,objectiveAction.objectiveId,objectiveAction.operation,`round:${next.round}:event:${next.events.length}:objective:${objectiveAction.objectiveId}`);next.phase2=result.state;details.push(...result.details);}else details.push('Objective check failed; objective state unchanged.');
    if(objectiveAction.operation!=='drop'&&(definition!.payment!=='success'||!check||check.result.success)){next.actions[actor.id]-=definition!.apCost??0;for(const cost of definition!.resourceCosts??[])unit(next,actor.id).stats[cost.statId]-=cost.amount;details.push(`Objective payment: ${definition!.apCost??0} AP (${definition!.payment??'attempt'} policy).`);}
    pushEvent(next,action,check&&!check.result.success?'Objective check failed.':'Objective interaction resolved.',details,check);return reconcileMilestoneResources(next);
  }
  if(milestoneTypes.includes(action.type)){
    if(action.type!=='interruptChoice'&&'actorId' in action){assertTurn(runtime,action.actorId);active(runtime,action.actorId);const alternatingMode=runtime.rules.turnMode==='alternating-unit'||runtime.rules.turnMode==='alternating-squad'||runtime.rules.turnMode==='initiative-unit';if(alternatingMode&&!canUnitAct(runtime,action.actorId))throw Error('That unit is not in the active group.');}
    const result=await executeMilestoneBattleAction(runtime,action as Extract<BattleAction,{type:'authored'|'advancedMove'|'equipmentUse'|'equipmentReload'|'equipmentSwitch'|'interruptChoice'|'continueArea'|'sequenceStart'|'sequenceDice'|'sequenceResolve'|'morale'|'resourceEffect'|'recover'|'forcedMove'}>,resolver);
    pushEvent(result.runtime,action,result.summary,result.details,result.check);
    return validateBattleRuntime(advanceMilestoneBoundary(reconcileMilestoneResources(result.runtime),'after-action',`event:${result.runtime.events.length}`,('actorId' in action?action.actorId:undefined)));
  }
  if (runtime.reaction) {
    if (action.type !== 'react' && action.type !== 'passReaction') throw new Error('Resolve the pending reaction window first.');
    const queued = runtime.reaction.eligible[runtime.reaction.index];
    if (action.type === 'react' && action.actorId === queued && !canAffordResources(runtime,action.actorId,'react')) throw new Error('The unit cannot afford this reaction\'s resource costs.');
    const current = reactionCandidates(runtime)[0];
    if (!current || action.actorId !== current) throw new Error('It is not that unit\'s reaction choice.');
    const next = clone(runtime), reacting = unit(next,action.actorId), triggerId = next.reaction!.triggerActorId;
    next.reaction!.index = next.reaction!.eligible.indexOf(current);
    if (action.type === 'passReaction') {
      pushEvent(next,action,'Reaction passed.',[`${reacting.profileSnapshot.name} declined to react.`],undefined,reacting.teamId);
      advanceReaction(next); return validateBattleRuntime(next);
    }
    if (!hasRangedLine(next,action.actorId,triggerId,action.weaponId)) throw new Error('Reaction attack requires ammunition, a clear sight line, and a valid range band.');
    const details = [`${reacting.profileSnapshot.name} uses its reaction; normal AP is unchanged.`];
    const check = await resolveAttack(next,action.actorId,triggerId,'ranged',action.weaponId,action.manualRolls,resolver,details);
    spendResources(next,action.actorId,'react',details);
    next.reactionsUsed ??= Object.fromEntries(next.setup.units.map(u => [u.id,0])); next.reactionsUsed[action.actorId] += 1;
    const reactionAlternating = next.rules.turnMode === 'alternating-unit' || next.rules.turnMode === 'alternating-squad' || next.rules.turnMode === 'initiative-unit';
    if (reactionAlternating) for (const team of next.teamOrder) if (hasLivingUncompleted(runtime,team) && !hasLivingUncompleted(next,team)) next.statuses = advanceBattleStatuses(next,team).statuses;
    pushEvent(next,action,'Reaction attack resolved.',details,check,reacting.teamId);
    finish(next); if (next.status !== 'finished') advanceReaction(next);
    return validateBattleRuntime(next);
  }
  if (action.type === 'react' || action.type === 'passReaction') throw new Error('No reaction window is pending.');
  const initiativeMode = runtime.rules.turnMode === 'initiative-unit';
  const alternating = runtime.rules.turnMode === 'alternating-unit' || runtime.rules.turnMode === 'alternating-squad' || initiativeMode;
  if (alternating && action.type === 'activate') {
    if (runtime.activation!.unitIds.length > 0) throw new Error('Finish the current activation first.');
    if (!activationCandidates(runtime).includes(action.actorId)) throw new Error('That unit cannot be activated.');
    const next = clone(runtime), group = activationGroup(runtime, action.actorId);
    next.actionLimits ??= Object.fromEntries(next.setup.units.map(candidate => [candidate.id, next.rules.actionsPerUnit]));
    next.activation = { unitIds: group, completed: [...runtime.activation!.completed] };
    for (const id of group) { next.actionLimits![id] = actionBudget(next, id); next.actions[id] = next.eliminated.includes(id) ? 0 : next.actionLimits![id]; }
    next.capturedThisTurn = false;
    pushEvent(next, action, 'Activation started.', [`${group.length > 1 ? 'Squad' : 'Unit'}: ${group.map(id => `${unit(next,id).profileSnapshot.name} #${next.setup.units.findIndex(u=>u.id===id)+1}`).join(', ')}.`, ...group.map(id => `${unit(next,id).profileSnapshot.name}: ${next.actions[id]} AP granted.`)]);
    return validateBattleRuntime(next);
  }
  if (action.type === 'activate') throw new Error('Activation is unavailable in team mode.');
  if (action.type === 'endTurn') {
    if (alternating) {
      if (!runtime.activation || runtime.activation.unitIds.length === 0 && hasLivingUncompleted(runtime, currentTeam(runtime))) throw new Error('No activation is currently active.');
      const oldTeam = currentTeam(runtime), next = clone(runtime), group = [...next.activation!.unitIds];
      const activation = next.activation!;
      for (const id of group) { if (!activation.completed.includes(id)) activation.completed.push(id); next.actions[id] = 0; }
      activation.unitIds = [];
      const teamFinished = !hasLivingUncompleted(next, oldTeam);
      if (teamFinished) {
        const statusTick = advanceBattleStatuses(next, oldTeam);
        next.statuses = statusTick.statuses;
      }
      const roundFinished = next.setup.units.filter(unit => unit.position && !next.eliminated.includes(unit.id)).every(unit => activation.completed.includes(unit.id)) && !pendingReserveTeam(next);
      let recoveryDetails: string[] = [];
      if (roundFinished) {
        activation.completed = []; next.round += 1; next.turnIndex = 0;
        if (next.reactionsUsed) for (const id of Object.keys(next.reactionsUsed)) next.reactionsUsed[id] = 0;
        recoveryDetails = recoverRoundResources(next);
        if (initiativeMode) {
          next.initiative = initiativeSnapshot(next.setup, next.rules, next.seed, next.round, next.eliminated);
          const first = initiativeQueue(next)[0];
          if (first) next.turnIndex = next.teamOrder.indexOf(unit(next, first).teamId);
        }
      } else if (initiativeMode) {
        const nextId = initiativeQueue(next)[0];
        if (nextId) next.turnIndex = next.teamOrder.indexOf(unit(next, nextId).teamId);
        else next.turnIndex = next.teamOrder.indexOf(pendingReserveTeam(next) ?? next.teamOrder[0]);
      } else {
        let steps = 0;
        do { next.turnIndex = (next.turnIndex + 1) % next.teamOrder.length; steps++; } while (steps <= next.teamOrder.length && !hasLivingUncompleted(next, currentTeam(next)) && !next.setup.units.some(candidate => candidate.teamId === currentTeam(next) && next.phase2?.reserves[candidate.id]?.undeployed && !next.eliminated.includes(candidate.id)));
      }
      next.capturedThisTurn = false;
      pushEvent(next, action, 'Activation ended.', [...(initiativeMode ? [`Unit initiative activation for team ${oldTeam} ended.`, ...(next.initiative ? [`Remaining order: ${initiativeQueue(next).map(id => `${id} (${next.initiative!.scores[id]})`).join(', ') || 'none'}.`] : [])] : [`Team ${oldTeam} ended its activation.`]), ...recoveryDetails]);
      reconcileObjectives(runtime,next);scoreObjectiveBoundary(next,'activation',`event:${next.events.length}`,oldTeam);if(teamFinished)scoreObjectiveBoundary(next,'team-turn',`round:${runtime.round}:team:${oldTeam}`,oldTeam);
      let advanced=advanceMilestoneBoundary(reconcileMilestoneResources(next),'end-activation',`round:${next.round}:group:${group.join(',')}`,group[0],oldTeam);if(teamFinished)advanced=advanceMilestoneBoundary(advanced,'end-team-turn',`round:${advanced.round}:team:${oldTeam}`,undefined,oldTeam);if(roundFinished)advanced=advanceMilestoneBoundary(advanced,'end-round',`round:${runtime.round}`);advanced = advanceScenarioTurn(runtime, advanced); finish(advanced); return validateBattleRuntime(reconcileMilestoneResources(advanced));
    }
    const oldTeam = currentTeam(runtime);const next = advanceBattleStatuses(runtime,oldTeam);
    next.actionLimits ??= Object.fromEntries(next.setup.units.map(candidate => [candidate.id, next.rules.actionsPerUnit]));
    for (const u of next.setup.units) if (u.teamId === oldTeam) next.actions[u.id] = 0;
    let steps = 0; const priorIndex = next.turnIndex; do { next.turnIndex = (next.turnIndex + 1) % next.teamOrder.length; steps += 1; } while (steps <= next.teamOrder.length && !next.setup.units.some(u => u.teamId === currentTeam(next) && !next.eliminated.includes(u.id)));
    let recoveryDetails: string[] = [];
    if (next.turnIndex <= priorIndex) { next.round += 1; if (next.reactionsUsed) for (const id of Object.keys(next.reactionsUsed)) next.reactionsUsed[id] = 0; recoveryDetails = recoverRoundResources(next); }
    next.capturedThisTurn = false; for (const u of next.setup.units) if (u.position && u.teamId === currentTeam(next) && !next.eliminated.includes(u.id)) { next.actionLimits![u.id] = actionBudget(next, u.id); next.actions[u.id] = next.actionLimits![u.id]; }
    reconcileObjectives(runtime,next);scoreObjectiveBoundary(next,'activation',`event:${next.events.length}`,oldTeam);scoreObjectiveBoundary(next,'team-turn',`round:${runtime.round}:team:${oldTeam}`,oldTeam);
    pushEvent(next, action, 'Turn ended.', [`Team ${oldTeam} ended its turn.`, `Team ${currentTeam(next)} began its turn.`, ...recoveryDetails]);let advanced=advanceMilestoneBoundary(reconcileMilestoneResources(next),'end-team-turn',`round:${runtime.round}:team:${oldTeam}`,undefined,oldTeam);if(next.round>runtime.round)advanced=advanceMilestoneBoundary(advanced,'end-round',`round:${runtime.round}`); advanced = advanceScenarioTurn(runtime, advanced); finish(advanced); return validateBattleRuntime(reconcileMilestoneResources(advanced));
  }
  assertTurn(runtime, action.actorId); const actor = active(runtime, action.actorId);
  if (alternating && !canUnitAct(runtime, action.actorId)) throw new Error('That unit is not in the active group.');
  const template=action.type==='move'?'move':action.type==='attack'?'attack':action.type==='hack'?'hack':action.type==='interact'?'interact':action.type==='capture'?'capture':null;if(template){const availability=milestoneTemplateAvailability(runtime,template,action.actorId,'targetId' in action?action.targetId:template==='move'?action.actorId:undefined,'terrainId' in action?action.terrainId:template==='capture'?runtime.rules.objectiveId??undefined:undefined);if(!availability.available)throw Error(availability.reasons.map(reason=>reason.message).join(' '));}
  const costKey = actionCostKey(action); const cost = costKey ? milestoneLegacyActionCost(runtime,template??(costKey==='ranged'||costKey==='melee'?'attack':costKey) as 'move'|'attack'|'hack'|'interact'|'capture',action.actorId,actionCost(runtime.rules, costKey)) : 0;
  if (costKey && (runtime.actions[action.actorId] ?? 0) < cost) throw new Error(`This action needs ${cost} AP; ${runtime.actions[action.actorId] ?? 0} available.`);
  if (costKey && !canAffordResources(runtime,action.actorId,costKey)) throw new Error('The unit cannot afford this action\'s resource costs.');
  const next = clone(runtime); const nextActor = active(next, action.actorId); if (costKey) next.actions[action.actorId] -= cost;
  let check: CheckRun | undefined; const details: string[] = costKey ? [`${actor.profileSnapshot.name} spends ${cost} AP; ${next.actions[actor.id]} remaining.`] : [];
  if (action.type === 'move') {
    const config = next.setup.spatial ?? defaultSpatialConfig(next.setup.board);
    const movementBase = next.rules.movementStatId ? milestoneStatValue(next,nextActor.id,next.rules.movementStatId,nextActor.stats[next.rules.movementStatId] ?? 0) : next.rules.moveAllowance;
    const equipmentBonus = nextActor.profileSnapshot.loadout?.reduce((total, entry) => {
      const item = next.setup.content.equipment?.find(candidate => candidate.id === entry.equipmentId);
      return total + (item?.statModifiers[next.rules.movementStatId ?? ''] ?? 0) * entry.quantity;
    }, 0) ?? 0;
    config.budget = Math.max(0,next.rules.movementStatId ? movementBase + equipmentBonus : next.rules.moveAllowance);
    const result = previewMovement(next.setup, config, action.actorId, action.destination); if (!result.legal) throw new Error(result.errors.join(' '));
    nextActor.position = { ...action.destination }; details.push(`Moved ${result.distance.toFixed(2)} inches; cost ${result.cost.toFixed(2)}.`,...result.warnings.map(w=>w.replace('no damage is applied by movement','battle terrain damage applies once per move')));if(result.warnings.some(w=>/danger/i.test(w))&&(next.rules.dangerousDamage??0)>0){const amount=next.rules.dangerousDamage!;nextActor.stats[next.rules.healthStatId]=Math.max(0,healthOf(next,nextActor)-amount);details.push(`Dangerous terrain caused ${amount} damage.`);if(healthOf(next,nextActor)===0){nextActor.position=null;next.actions[actor.id]=0;next.eliminated.push(actor.id);}}
  } else if (action.type === 'attack') {
    if(!['ranged','melee'].includes(action.mode))throw Error('Unsupported attack mode.');
    check = await resolveAttack(next,actor.id,action.targetId,action.mode,action.weaponId,action.manualRolls,resolver,details);
  } else if (action.type === 'hack') {
    const marker = next.setup.board.markers.find(m => m.id === action.terrainId), access = next.setup.board.elements.find(e => e.id === action.terrainId);
    if (!nearby(next, nextActor, action.terrainId) || (!marker && access?.type !== 'access') || (marker && marker.type !== 'terminal')) throw new Error('Hacking requires a nearby terminal or access point.');
    if (next.setup.spatial?.states[action.terrainId]?.destroyed || next.setup.spatial?.states[action.terrainId]?.used) throw new Error('Terminal or access point is unavailable.');
    check = await resolver({ mechanic: mechanicFor(next, nextActor, undefined, next.rules.hacking), setup: next.setup, actorId: actor.id, seed: next.seed + next.checkIndex++, manualRolls: action.manualRolls, statuses:next.statuses });Object.assign(next,applyBattleCheckEffects(next,check,actor.id));
    if (!check.result.success) { details.push('Hack check failed; action spent.'); }else{setTerrainState(next, action.terrainId, { used: true });  details.push('Terminal hacked and marked used.');}
  } else if (action.type === 'interact') {
    const element = next.setup.board.elements.find(e => e.id === action.terrainId)??next.setup.board.markers.find(e=>e.id===action.terrainId&&e.type==='terminal'); if (!element || !['doorway','access','terminal'].includes(element.type) || !nearby(next, nextActor, element.id)) throw new Error('Interaction requires a nearby terrain element.');
    const state = next.setup.spatial?.states[element.id] ?? {};
    if (state.destroyed) throw new Error('Destroyed terrain cannot be interacted with.');
    if (element.type === 'access' && action.operation !== 'use') throw new Error('Access points only support use.');
    if (element.type !== 'doorway' && action.operation !== 'use') throw new Error('Only doorways support door operations.');
    if (action.operation === 'use') setTerrainState(next, element.id, { used: true }); else if (action.operation === 'open') { if (state.locked) throw new Error('Door is locked.'); setTerrainState(next, element.id, { open: true }); } else if (action.operation === 'close') setTerrainState(next, element.id, { open: false }); else if (action.operation === 'unlock') setTerrainState(next, element.id, { locked: false }); else if (action.operation === 'lock') { setTerrainState(next, element.id, { locked: true, open: false }); } else throw new Error('Unsupported interaction operation.');
    const config = next.setup.spatial ?? defaultSpatialConfig(next.setup.board);
    for (const candidate of next.setup.units) if (candidate.position && !next.eliminated.includes(candidate.id)) { const errors = positionErrors(next.setup, config, candidate.id, candidate.position); if (errors.length) throw new Error(`Interaction would invalidate ${candidate.id}: ${errors.join(' ')}`); }
    details.push(`Interaction ${action.operation} applied.`);
  } else if(action.type==='demolish'){
    const structure=next.setup.board.structures.find(s=>s.id===action.terrainId);
    const entity=structure??next.setup.board.elements.find(e=>e.id===action.terrainId)??next.setup.board.markers.find(m=>m.id===action.terrainId);
    const near=structure?structure.parts.some(p=>{const x=Math.max(structure.x+p.x,Math.min(nextActor.position!.x,structure.x+p.x+p.w)),y=Math.max(structure.y+p.y,Math.min(nextActor.position!.y,structure.y+p.y+p.d));return Math.hypot(nextActor.position!.x-x,nextActor.position!.y-y,nextActor.position!.z-elevation(next.setup.board,structure))<=next.rules.interactionRange+nextActor.baseDiameter/2;}):nearby(next,nextActor,action.terrainId);
    if(!entity||!near)throw Error('Choose nearby terrain to damage.');
    const config=next.setup.spatial!,state=config.states[entity.id]??{},profile=config.profiles[entity.id]??config.profiles[entity.type];
    if(state.destroyed)throw Error('Terrain is already destroyed.');if(next.rules.damage<=0)throw Error('Configure positive damage for demolition.');
    const durability=Math.max(0,(state.durability??profile?.durability??1)-next.rules.damage);
    config.states[entity.id]={...state,durability,destroyed:durability===0};
    for(const u of next.setup.units)if(u.position){const errors=positionErrors(next.setup,config,u.id,u.position);if(errors.length)throw Error('Move units clear before destroying their supporting terrain.');}
    details.push(`${entity.name} takes ${next.rules.damage} damage; ${durability===0?'destroyed':`${durability} durability remains`}.`);
  } else if (action.type === 'capture') {
    if (next.capturedThisTurn) throw new Error(alternating ? 'Only one capture is allowed per activation.' : 'Only one capture is allowed per team turn.'); const objective = next.setup.board.markers.find(m => m.id === next.rules.objectiveId && m.type === 'objective'); if (!objective || !nextActor.position || !nearby(next, nextActor, objective.id)) throw new Error('Actor is not within objective interaction range.');
    if(next.setup.spatial?.states[objective.id]?.destroyed)throw Error('The objective is destroyed.');
    if (next.setup.units.some(u => u.teamId !== actor.teamId && u.position && nearby(next,u,objective.id))) throw new Error('Objective is contested.');
    next.capturedThisTurn = true; next.objectiveOwner = actor.teamId; next.scores[actor.teamId] += 1; details.push('Objective captured for 1 point.');
  }
  // A casualty can exhaust the opposing team's remaining activations. Tick its
  // statuses at that transition, exactly once; the current team ticks on End.
  if (alternating) for (const team of next.teamOrder) {
    if (team !== currentTeam(runtime) && hasLivingUncompleted(runtime, team) && !hasLivingUncompleted(next, team)) next.statuses = advanceBattleStatuses(next, team).statuses;
  }
  const resolved=next;
  if (costKey) spendResources(resolved,action.actorId,costKey,details);
  if(check){const defender=check.result.audit.defender as {rolls?:number[];kept?:number[];score?:number}|undefined;if(defender)details.push(`Opponent dice: ${(defender.rolls??defender.kept??[]).join(', ')}; score ${defender.score}.`);const steps=check.result.audit.advanced?.steps;if(Array.isArray(steps))details.push(...steps.filter((x):x is string=>typeof x==='string'));const contributions=check.result.audit.bindingContributions;if(Array.isArray(contributions))for(const c of contributions)details.push(`${c.statName}: base ${c.base}, equipment ${c.equipment}, contribution ${c.amount}.`);const adv=check.result.audit.advanced;if(adv&&Array.isArray(adv.ruleResults))for(const r of adv.ruleResults)details.push(`${r.name}: ${r.applied?'applied':r.reason}.`);details.push(`${check.manual?'Manual':'Seeded'} dice: ${check.result.rolls.join(', ')}; score ${check.result.score}; ${check.result.success?'success':'failure'}.`);}
  pushEvent(resolved, action, `${action.type} resolved.`, details, check); finish(resolved);
  if (resolved.status !== 'finished') {
    if (action.type === 'move') openReaction(resolved,action.actorId,'move');
    else if (action.type === 'attack') openReaction(resolved,action.actorId,'attack',action.targetId);
  }
  return validateBattleRuntime(advanceMilestoneBoundary(reconcileMilestoneResources(resolved),'after-action',`event:${resolved.events.length}`,action.actorId));
}

export const pauseBattle = (runtime: BattleRuntime): BattleRuntime => validateBattleRuntime({ ...runtime, status: runtime.status==='finished'?'finished':'paused' });
export const resumeBattle = (runtime: BattleRuntime): BattleRuntime => validateBattleRuntime({ ...runtime, status: runtime.status==='finished'?'finished':'playing' });

