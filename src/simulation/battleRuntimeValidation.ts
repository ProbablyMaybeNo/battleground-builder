import {validateAdvanced} from './advancedValidation';
import type { BattleRuntime } from './battleRuntimeTypes';
import type { Mechanic } from './mechanics';
import { grantedBudget } from './battleActionEconomy';

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const fail = (message: string): never => { throw new Error(`Invalid battle runtime: ${message}`); };
function seededOrder(ids: string[], seed: number): string[] {
  const result = [...ids]; let state = (seed >>> 0) || 1;
  for (let i = result.length - 1; i > 0; i--) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; const j = state % (i + 1); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}

function exactKeys(value: Record<string, unknown>, expected: readonly string[], path: string): void {
  const allowed = new Set(expected);
  for (const key of Object.keys(value)) if (!allowed.has(key)) fail(`${path} contains unsupported key "${key}".`);
}
function mechanic(value: unknown, path: string): asserts value is Mechanic {
  if (!record(value)) fail(`${path} is not an object.`);
  const object = value as Record<string, unknown>;
  if (object.schema !== 'nexus.mechanic' || object.version !== 1) fail(`${path} is not a version 1 mechanic.`);
  const required = ['schema', 'version', 'id', 'name', 'sides', 'count', 'mode', 'modifier', 'goal', 'target', 'poolThreshold', 'defenderSides', 'defenderCount', 'defenderModifier', 'ties', 'rerollOnes', 'explodeMax'];
  for (const key of required) if (!Object.hasOwn(object, key)) fail(`${path}.${key} is required.`);
  if (typeof object.id !== 'string' || typeof object.name !== 'string' || !finite(object.sides) || !Number.isInteger(object.sides) || object.sides < 2 || !finite(object.count) || !Number.isInteger(object.count) || object.count < 1 || object.count > 20 || !finite(object.modifier) || !finite(object.target) || !finite(object.poolThreshold) || !finite(object.defenderSides) || !finite(object.defenderCount) || !finite(object.defenderModifier)) fail(`${path} contains invalid numeric fields.`);
  if (!['sum', 'keep_highest', 'keep_lowest', 'count_successes'].includes(String(object.mode)) || !['>=', '>', '==', '<=', '<', '!=', 'opposed'].includes(String(object.goal)) || !['attacker', 'defender'].includes(String(object.ties)) || typeof object.rerollOnes !== 'boolean' || typeof object.explodeMax !== 'boolean') fail(`${path} contains unsupported mechanic fields.`);
  if ((object.autoFailLowest !== undefined && typeof object.autoFailLowest !== 'boolean') || (object.autoPassHighest !== undefined && typeof object.autoPassHighest !== 'boolean')) fail(`${path} contains invalid natural face rules.`);
  if(object.advanced!==undefined)validateAdvanced(object.advanced);
  if(Number(object.sides)>1000||!Number.isInteger(object.defenderSides)||Number(object.defenderSides)<2||Number(object.defenderSides)>1000||!Number.isInteger(object.defenderCount)||Number(object.defenderCount)<1||Number(object.defenderCount)>20)fail('Dice limits are invalid.');
  if (object.bindings !== undefined) {
    const bindings = object.bindings;
    if (!Array.isArray(bindings)) fail(`${path}.bindings must be an array.`);
    for (const [index, binding] of (bindings as unknown[]).entries()) {
      if (!record(binding) || !['actor', 'target'].includes(String(binding.source)) || typeof binding.statId !== 'string' || !['modifier', 'target', 'count', 'defenderModifier'].includes(String(binding.applyTo)) || !finite(binding.multiplier)) fail(`${path}.bindings[${index}] is invalid.`);
    }
  }
}

/** Strict field validation for an already setup-validated battle runtime. */
export function validateRuntimeFields(candidate: BattleRuntime): void {
  if (!candidate || candidate.schema !== 'nexus.battle' || candidate.version !== 1 || typeof candidate.id !== 'string' || candidate.id.length === 0) fail('schema, version, or id is invalid.');
  if (!finite(candidate.seed) || !Number.isInteger(candidate.round) || candidate.round < 1 || !Number.isInteger(candidate.checkIndex) || candidate.checkIndex < 0 || !Number.isInteger(candidate.turnIndex) || candidate.turnIndex < 0 || candidate.turnIndex >= candidate.teamOrder.length) fail('turn counters are invalid.');
  if (!['playing', 'paused', 'finished'].includes(candidate.status) || (candidate.winner !== null && !candidate.teamOrder.includes(candidate.winner))) fail('status or winner is invalid.');
  if (typeof candidate.capturedThisTurn !== 'boolean' || !Array.isArray(candidate.teamOrder) || candidate.teamOrder.length < 2 || new Set(candidate.teamOrder).size !== candidate.teamOrder.length || candidate.teamOrder.some(id => !candidate.setup.teamIds.includes(id))) fail('team order is invalid.');
  if(!Number.isInteger(candidate.seed)||candidate.seed<0||candidate.seed>2147483647||candidate.events?.length>10000)fail('Seed or event limit is invalid.');
  const statIds = new Set(candidate.setup.content.stats.map(stat => stat.id));
  if (!candidate.rules.healthStatId || !statIds.has(candidate.rules.healthStatId) || (candidate.rules.armorStatId !== null && !statIds.has(candidate.rules.armorStatId)) || (candidate.rules.movementStatId !== null && !statIds.has(candidate.rules.movementStatId))) fail('stat references are invalid.');
  if (candidate.rules.actionStatId !== undefined && candidate.rules.actionStatId !== null && (typeof candidate.rules.actionStatId !== 'string' || !statIds.has(candidate.rules.actionStatId))) fail('actionStatId is invalid.');
  if (candidate.rules.initiativeStatId !== undefined && candidate.rules.initiativeStatId !== null && (typeof candidate.rules.initiativeStatId !== 'string' || !statIds.has(candidate.rules.initiativeStatId))) fail('initiativeStatId is invalid.');
  if (candidate.rules.initiativeDirection !== undefined && !['highest','lowest'].includes(candidate.rules.initiativeDirection)) fail('initiativeDirection is invalid.');
  if (candidate.rules.actionCosts !== undefined) {
    if (!record(candidate.rules.actionCosts)) fail('actionCosts must be an object.');
    const keys = ['move','ranged','melee','hack','interact','capture','demolish'];
    for (const [key, value] of Object.entries(candidate.rules.actionCosts)) if (!keys.includes(key) || !Number.isInteger(value) || value < 1 || value > 1000) fail(`actionCosts.${key} is invalid.`);
  }
  if (candidate.rules.resourceCosts !== undefined) {
    if (!record(candidate.rules.resourceCosts)) fail('resourceCosts must be an object.');
    const keys = ['move','ranged','melee','hack','interact','capture','demolish','react'];
    for (const [key, costs] of Object.entries(candidate.rules.resourceCosts)) {
      if (!keys.includes(key) || !Array.isArray(costs) || costs.length > 16) fail(`resourceCosts.${key} is invalid.`);
      const seen = new Set<string>();
      for (const [index,cost] of costs.entries()) {
        if (!record(cost)) fail(`resourceCosts.${key}[${index}] is invalid.`);
        exactKeys(cost, ['statId','amount'], `resourceCosts.${key}[${index}]`);
        if (typeof cost.statId !== 'string' || !candidate.setup.content.stats.some(stat => stat.id === cost.statId) || cost.statId === candidate.rules.healthStatId || seen.has(cost.statId) || !Number.isInteger(cost.amount) || cost.amount < 0 || cost.amount > 1000) fail(`resourceCosts.${key}[${index}] is invalid.`);
        seen.add(cost.statId);
      }
    }
  }
  if (candidate.rules.resourceRecovery !== undefined) {
    if (!Array.isArray(candidate.rules.resourceRecovery) || candidate.rules.resourceRecovery.length > 16) fail('resourceRecovery is invalid.');
    const seen = new Set<string>();
    for (const [index,recovery] of candidate.rules.resourceRecovery.entries()) {
      if (!record(recovery)) fail(`resourceRecovery[${index}] is invalid.`);
      exactKeys(recovery, ['statId','amount','cap'], `resourceRecovery[${index}]`);
      const stat = typeof recovery.statId === 'string' ? candidate.setup.content.stats.find(candidate => candidate.id === recovery.statId) : undefined;
      if (!stat || recovery.statId === candidate.rules.healthStatId || seen.has(recovery.statId as string) || !Number.isInteger(recovery.amount) || Number(recovery.amount) < 1 || Number(recovery.amount) > 1000 || !finite(recovery.cap) || Number(recovery.cap) < Math.max(0,stat.min) || Number(recovery.cap) > stat.max) fail(`resourceRecovery[${index}] is invalid.`);
      seen.add(recovery.statId as string);
    }
  }
  if (candidate.rules.reactions !== undefined) {
    if (!record(candidate.rules.reactions)) fail('rules.reactions must be an object.');
    exactKeys(candidate.rules.reactions as unknown as Record<string,unknown>, ['afterMove','afterAttack','perUnitPerRound'], 'rules.reactions');
    const reactions = candidate.rules.reactions;
    if (typeof reactions.afterMove !== 'boolean' || typeof reactions.afterAttack !== 'boolean' || !Number.isInteger(reactions.perUnitPerRound) || reactions.perUnitPerRound < 1 || reactions.perUnitPerRound > 10) fail('rules.reactions is invalid.');
  }
  const numericRules: Array<keyof typeof candidate.rules> = ['actionsPerUnit', 'moveAllowance', 'rangedRange', 'meleeRange', 'interactionRange', 'damage', 'penetration', 'objectivePoints', 'roundLimit'];
  for (const key of numericRules) if (!finite(candidate.rules[key])) fail(`rules.${String(key)} must be finite.`);
  if (!Number.isInteger(candidate.rules.actionsPerUnit) || candidate.rules.actionsPerUnit < 1 || candidate.rules.moveAllowance < 0 || candidate.rules.rangedRange < 0 || candidate.rules.meleeRange < 0 || candidate.rules.interactionRange < 0 || !Number.isInteger(candidate.rules.objectivePoints) || candidate.rules.objectivePoints < 1 || candidate.rules.roundLimit < 0 || candidate.rules.damage < 0 || candidate.rules.penetration < 0) fail('rule bounds are invalid.');
  if(candidate.rules.dangerousDamage!==undefined&&(!finite(candidate.rules.dangerousDamage)||candidate.rules.dangerousDamage<0))fail('Dangerous damage is invalid.');
  const turnMode = candidate.rules.turnMode === undefined ? 'team' : candidate.rules.turnMode;
  if (!['team','alternating-unit','alternating-squad','initiative-unit'].includes(turnMode)) fail('rules.turnMode is invalid.');
  if (turnMode === 'initiative-unit' && (typeof candidate.rules.initiativeStatId !== 'string' || !statIds.has(candidate.rules.initiativeStatId))) fail('initiative-unit mode requires a valid initiativeStatId.');
  if (turnMode === 'team' && candidate.activation !== undefined) fail('Team mode cannot contain activation state.');
  mechanic(candidate.rules.attack, 'rules.attack'); mechanic(candidate.rules.hacking, 'rules.hacking');
  for(const m of [candidate.rules.attack,candidate.rules.hacking])for(const b of m.bindings??[])if(!statIds.has(b.statId))fail('Mechanic stat binding is missing.');
  const healthDefinition=candidate.setup.content.stats.find(s=>s.id===candidate.rules.healthStatId)!;if(healthDefinition.min>0||healthDefinition.max<=0)fail('Health must support zero and positive values.');
  if(!Number.isInteger(candidate.rules.roundLimit)||candidate.rules.roundLimit>10000||candidate.rules.actionsPerUnit>1000)fail('Turn limits are invalid.');
  if (candidate.rules.objectiveId !== null && !candidate.setup.board.markers.some(marker => marker.id === candidate.rules.objectiveId && marker.type === 'objective')) fail('objectiveId does not reference an objective marker.');
  if (candidate.objectiveOwner !== null && !candidate.setup.teamIds.includes(candidate.objectiveOwner)) fail('objectiveOwner does not reference a team.');

  const unitIds = new Set(candidate.setup.units.map(unit => unit.id));
  if (candidate.rules.reactions) {
    if (!record(candidate.reactionsUsed)) fail('reactionsUsed is required when reactions are configured.');
    exactKeys(candidate.reactionsUsed!, [...unitIds], 'reactionsUsed');
    for (const used of Object.values(candidate.reactionsUsed!)) if (!Number.isInteger(used) || used < 0 || used > candidate.rules.reactions.perUnitPerRound) fail('reactionsUsed is invalid.');
  } else if (candidate.reactionsUsed !== undefined || candidate.reaction !== undefined) fail('Reaction state requires configured reaction rules.');
  if (candidate.reaction !== undefined) {
    if (!record(candidate.reaction)) fail('reaction must be an object.');
    exactKeys(candidate.reaction as unknown as Record<string,unknown>, ['triggerActorId','trigger','eligible','index'], 'reaction');
    const reaction = candidate.reaction;
    if (!unitIds.has(reaction.triggerActorId) || !['move','attack'].includes(reaction.trigger) || !Array.isArray(reaction.eligible) || reaction.eligible.length < 1 || new Set(reaction.eligible).size !== reaction.eligible.length || reaction.eligible.some(id => !unitIds.has(id)) || !Number.isInteger(reaction.index) || reaction.index < 0 || reaction.index >= reaction.eligible.length) fail('reaction is invalid.');
    const trigger = candidate.setup.units.find(u => u.id === reaction.triggerActorId)!;
    const enabled = reaction.trigger === 'move' ? candidate.rules.reactions?.afterMove : candidate.rules.reactions?.afterAttack;
    if (!enabled || candidate.eliminated.includes(trigger.id)) fail('reaction trigger is invalid.');
    const teamRank = new Map(candidate.teamOrder.map((id,index) => [id,index]));
    const setupRank = new Map(candidate.setup.units.map((u,index) => [u.id,index]));
    const ordered = [...reaction.eligible].sort((a,b) => teamRank.get(candidate.setup.units.find(u=>u.id===a)!.teamId)! - teamRank.get(candidate.setup.units.find(u=>u.id===b)!.teamId)! || setupRank.get(a)! - setupRank.get(b)!);
    if (ordered.some((id,index) => id !== reaction.eligible[index]) || reaction.eligible.some(id => candidate.setup.units.find(u=>u.id===id)!.teamId === trigger.teamId)) fail('reaction eligible order is invalid.');
    if (reaction.trigger === 'attack' && reaction.eligible.length !== 1) fail('Attack reactions may only contain the attacked target.');
  }
  if (turnMode === 'initiative-unit') {
    if (!record(candidate.initiative) || !Array.isArray(candidate.initiative.order) || !record(candidate.initiative.scores)) fail('initiative-unit mode requires initiative state.');
    const initiative = candidate.initiative!;
    for (const unit of candidate.setup.units) if (!finite(unit.stats[candidate.rules.initiativeStatId!])) fail(`Unit ${unit.id} is missing initiative stat ${candidate.rules.initiativeStatId}.`);
    exactKeys(initiative as unknown as Record<string, unknown>, ['order','scores','arrivals'], 'initiative');
    const order = initiative.order;
    if (new Set(order).size !== order.length || order.some(id => typeof id !== 'string' || !unitIds.has(id))) fail('initiative.order contains invalid or duplicate units.');
    exactKeys(initiative.scores, order, 'initiative.scores');
    for (const id of order) if (!finite(initiative.scores[id])) fail(`initiative.scores.${id} must be finite.`);
    const arrivals = initiative.arrivals ?? [];
    if (!Array.isArray(arrivals) || new Set(arrivals).size !== arrivals.length || arrivals.some(id => !order.includes(id) || !candidate.phase2?.reserves[id]?.arrived)) fail('initiative.arrivals must reference unique arrived reserves.');
    const frozenOrder = order.filter(id => !arrivals.includes(id));
    const tieOrder = seededOrder(candidate.setup.units.map(unit => unit.id).filter(id => frozenOrder.includes(id)), (candidate.seed + Math.imul(candidate.round, 2654435761)) >>> 0);
    const tieIndex = new Map(tieOrder.map((id, index) => [id, index]));
    const direction = candidate.rules.initiativeDirection ?? 'highest';
    const expected = [...frozenOrder].sort((a,b) => (direction === 'highest' ? initiative.scores[b] - initiative.scores[a] : initiative.scores[a] - initiative.scores[b]) || tieIndex.get(a)! - tieIndex.get(b)!).concat(arrivals);
    if (expected.some((id,index) => order[index] !== id)) fail('initiative.order does not match frozen scores and tie order.');
    const completed = new Set(candidate.activation?.completed ?? []);
    for (const unit of candidate.setup.units) if (!order.includes(unit.id) && !candidate.eliminated.includes(unit.id) && unit.position !== null) fail(`initiative.order is missing living unit ${unit.id}.`);
    for (const id of completed) if (!order.includes(id)) fail(`initiative.order is missing completed unit ${id}.`);
    let reachedUncompletedLiving = false;
    for (const id of order) {
      const unit = candidate.setup.units.find(entry => entry.id === id)!;
      if (candidate.eliminated.includes(id) || unit.position === null) continue;
      if (!completed.has(id)) reachedUncompletedLiving = true;
      else if (reachedUncompletedLiving) fail('Completed living initiative units must form an ordered prefix.');
    }
  } else if (candidate.initiative !== undefined) fail('initiative state is only allowed in initiative-unit mode.');
  if (candidate.rules.actionStatId !== undefined && candidate.rules.actionStatId !== null && candidate.actionLimits === undefined) fail('actionLimits are required when actionStatId is configured.');
  if (typeof candidate.rules.actionStatId === 'string') for (const unit of candidate.setup.units) if (!finite(unit.stats[candidate.rules.actionStatId])) fail(`Unit ${unit.id} is missing action stat ${candidate.rules.actionStatId}.`);
  if (candidate.actionLimits !== undefined) {
    if (!record(candidate.actionLimits)) fail('actionLimits must be an object.');
    exactKeys(candidate.actionLimits, [...unitIds], 'actionLimits');
    for (const unit of candidate.setup.units) {
      const limit = candidate.actionLimits[unit.id];
      if (!Number.isInteger(limit) || limit < 0 || limit > 1000) fail(`actionLimits.${unit.id} is out of bounds.`);
      if ((candidate.rules.actionStatId === undefined || candidate.rules.actionStatId === null) && limit !== candidate.rules.actionsPerUnit) fail(`actionLimits.${unit.id} must equal actionsPerUnit in fixed mode.`);
    }
  }
  exactKeys(candidate.actions as unknown as Record<string, unknown>, [...unitIds], 'actions');
  exactKeys(candidate.scores as unknown as Record<string, unknown>, candidate.setup.teamIds, 'scores');
  if (!Array.isArray(candidate.eliminated) || new Set(candidate.eliminated).size !== candidate.eliminated.length || candidate.eliminated.some(id => !unitIds.has(id))) fail('eliminated contains invalid or duplicate units.');
  for (const unit of candidate.setup.units) {
    const actions = candidate.actions[unit.id]; const limit = grantedBudget(candidate, unit.id); if (!finite(actions) || !Number.isInteger(actions) || actions < 0 || actions > limit) fail(`actions.${unit.id} is out of bounds.`);
    const health = unit.stats[candidate.rules.healthStatId]; if (!finite(health) || health < 0) fail(`health for ${unit.id} is invalid.`);
    const dead = candidate.eliminated.includes(unit.id); if ((health === 0 && (!dead || unit.position !== null)) || (health > 0 && dead) || (dead && unit.position !== null)) fail(`health, position, and eliminated state disagree for ${unit.id}.`);
  }
  if (turnMode !== 'team') {
    if (!candidate.activation || !Array.isArray(candidate.activation.unitIds) || !Array.isArray(candidate.activation.completed)) fail('Alternating modes require activation state.');
    const activation = candidate.activation!;
    exactKeys(activation as unknown as Record<string, unknown>, ['unitIds','completed'], 'activation');
    const allIds = new Set(candidate.setup.units.map(unit => unit.id));
    const activeIds = activation.unitIds, completedIds = activation.completed;
    if (new Set(activeIds).size !== activeIds.length || new Set(completedIds).size !== completedIds.length || activeIds.some(id => !allIds.has(id)) || completedIds.some(id => !allIds.has(id))) fail('Activation contains invalid or duplicate unit references.');
    if (activeIds.length > 0) {
      const team = candidate.teamOrder[candidate.turnIndex];
      if (activeIds.some(id => candidate.setup.units.find(unit => unit.id === id)!.teamId !== team) || activeIds.some(id => completedIds.includes(id))) fail('Active group is invalid.');
      if (turnMode === 'alternating-squad') {
        const first = candidate.setup.units.find(unit => unit.id === activeIds[0])!;
        if (first.squadId) {
          const expected = candidate.setup.units.filter(unit => unit.teamId === team && unit.squadId === first.squadId && !candidate.eliminated.includes(unit.id) && unit.position !== null).map(unit => unit.id);
          if (expected.some(id => !activeIds.includes(id)) || activeIds.some(id => candidate.setup.units.find(unit => unit.id === id)!.squadId !== first.squadId)) fail('Active squad is incomplete or forged.');
        } else if (activeIds.length !== 1) fail('Unassigned squad activation must contain one unit.');
      } else if (activeIds.length !== 1) fail('Unit activation must contain one unit.');
    }
    if (turnMode === 'alternating-squad') {
      for (const unit of candidate.setup.units.filter(u => u.position && u.squadId && !candidate.eliminated.includes(u.id))) {
        const peers = candidate.setup.units.filter(u => u.teamId === unit.teamId && u.squadId === unit.squadId && u.position && !candidate.eliminated.includes(u.id));
        if (peers.some(u => completedIds.includes(u.id)) && peers.some(u => !completedIds.includes(u.id))) fail('Completed squad is incomplete.');
      }
    }
    if (turnMode === 'initiative-unit') {
      const completed = new Set(completedIds);
      const nextId = activeIds[0] ?? candidate.initiative!.order.find(id => { const u=candidate.setup.units.find(unit=>unit.id===id)!; return !completed.has(id) && u.position !== null && !candidate.eliminated.includes(id); });
      if (candidate.status !== 'finished' && !nextId && !candidate.setup.units.some(unit => candidate.phase2?.reserves[unit.id]?.undeployed && !candidate.eliminated.includes(unit.id))) fail('Initiative queue has no eligible activation.');
      if (nextId && candidate.setup.units.find(u=>u.id===nextId)!.teamId !== candidate.teamOrder[candidate.turnIndex]) fail('turnIndex does not match the next initiative unit.');
      if (activeIds.length && activeIds[0] !== nextId) fail('Only the next initiative unit may be active.');
    } else if (!activeIds.length && candidate.status !== 'finished' && !candidate.setup.units.some(u=>u.teamId===candidate.teamOrder[candidate.turnIndex] && !candidate.eliminated.includes(u.id) && !completedIds.includes(u.id))) fail('Current team has no eligible activation.');
    const activeSet = new Set(activeIds);
    for (const unit of candidate.setup.units) {
      const amount = candidate.actions[unit.id];
      if ((!activeSet.has(unit.id) || candidate.eliminated.includes(unit.id)) && amount !== 0) fail('Only active group members may have action budget.');
      if (activeSet.has(unit.id) && (amount < 0 || amount > grantedBudget(candidate, unit.id))) fail('Active group action budget is invalid.');
    }
  } else if (candidate.activation !== undefined) fail('Team mode cannot contain activation state.');
  for (const team of candidate.setup.teamIds) if (!finite(candidate.scores[team]) || candidate.scores[team] < 0) fail(`scores.${team} is invalid.`);

  const allowedAmmo = new Map<string, number>();
  for (const unit of candidate.setup.units) for (const loadout of unit.profileSnapshot.loadout ?? []) {
    const item = candidate.setup.content.equipment?.find(entry => entry.id === loadout.equipmentId);
    if (item?.weapon?.ammunition !== null && item?.weapon?.ammunition !== undefined) allowedAmmo.set(`${unit.id}:${item.id}`, item.weapon.ammunition);
  }
  exactKeys(candidate.ammunition as unknown as Record<string, unknown>, [...allowedAmmo.keys()], 'ammunition');
  for (const [key, amount] of Object.entries(candidate.ammunition)) if (!finite(amount) || !Number.isInteger(amount) || amount < 0 || amount > (allowedAmmo.get(key) ?? -1)) fail(`ammunition.${key} is invalid.`);

  if (!Array.isArray(candidate.events)) fail('events must be an array.');
  candidate.events.forEach((event, index) => {
    if (!event || event.seq !== index || !Number.isInteger(event.round) || event.round < 1 || event.round > candidate.round || !candidate.teamOrder.includes(event.teamId) || typeof event.summary !== 'string' || !Array.isArray(event.details) || event.details.some(detail => typeof detail !== 'string')) fail(`events[${index}] is invalid.`);
    if (event.check !== undefined && (!record(event.check) || event.check.schema !== 'nexus.check_run' || event.check.version !== 1 || !record(event.check.result))) fail(`events[${index}].check is invalid.`);
  });
  if(candidate.status!=='finished'&&candidate.winner!==null)fail('Unfinished battle cannot have a winner.');
  if(candidate.statuses!==undefined){if(!record(candidate.statuses))fail('Statuses must be an object.');for(const [id,entries] of Object.entries(candidate.statuses)){if(!unitIds.has(id)||!record(entries))fail('Invalid status owner.');for(const [key,status] of Object.entries(entries)){if(!key||key.length>200||!record(status)||!finite(status.value)||status.value<0||!(status.remaining===null||(Number.isInteger(status.remaining)&&Number(status.remaining)>0)))fail('Invalid status value or duration.');}}}
  if (candidate.status === 'finished' && candidate.winner !== null && !candidate.teamOrder.includes(candidate.winner)) fail('finished winner is invalid.');
}
