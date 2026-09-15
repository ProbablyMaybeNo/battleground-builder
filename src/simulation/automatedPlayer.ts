import {objectiveInteractionError,objectiveOperations} from './objectiveInteractions';
import {actionCostKey,actionCost,canAffordResources} from './battleActionEconomy';
import {milestoneLegacyActionCost} from './milestoneRuntime';
import type {Mechanic} from './mechanics';
import {executeBattleAction, reactionCandidates, availableReactionWeapons, validateBattleRuntime} from './battleRuntime';
import {routeDestination,isRouteDestination} from './automatedRouting';
import {validateDecision} from './automatedDecisions';
import {activationCandidates} from './battleActivations';
import {defaultSpatialConfig, buildSpatialGeometry} from './spatialGeometry';
import {defaultReservePosition, reserveIsAvailable} from './scenarioRuntime';
import type {BattleAction, BattleCheckResolver, BattleRuntime} from './battleRuntimeTypes';
import type {UnitPosition} from './deployment';
import type {PlayerPolicy, AutomatedDecision} from './automationTypes';

const MAX_CANDIDATES=2000;
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const distance=(a:UnitPosition,b:UnitPosition)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const unit=(r:BattleRuntime,id:string)=>r.setup.units.find(u=>u.id===id);

export function automatedChoiceOwner(r:BattleRuntime): string {
  const m=r.milestone;
  const actorId=r.phase2?.pendingObjective?.actorId ?? (m?.pendingInterrupt ? m.pendingInterrupt.responders[m.pendingInterrupt.index] : undefined) ?? m?.pendingArea?.actorId ?? reactionCandidates(r)[0] ?? (m?.sequence?.status==='pending' ? m.sequenceActorId : null) ?? Object.entries(m?.morale??{}).find(([id,s])=>!r.eliminated.includes(id)&&(s.pendingCheck||s.retreatPending))?.[0];
  return (actorId ? unit(r,actorId)?.teamId : undefined) ?? r.teamOrder[r.turnIndex];
}

export function automationUnsupported(r:BattleRuntime): string[] {
  const reasons:string[]=[];
  const m=r.milestone;
  if(!m)return reasons;
  for(const [team,policy] of Object.entries(r.automation?.teams??{})){
    if(!policy)continue;
    const bindings=policy.checks;
    for(const kind of ['morale','rally'] as const)if(!bindings?.[kind]||!m.system.system.mechanics.some(x=>x.id===bindings[kind]))reasons.push(`${team}: select a saved ${kind} check before automation.`);
    if(m.configuration.morale.retreatOnRouting&&!bindings?.retreatDistance)reasons.push(`${team}: configure retreat distance before automation.`);
    for(const [key,id] of Object.entries(bindings?.sequences??{}))if(!m.configuration.sequences.some(seq=>seq.steps.some(step=>`${seq.id}/${step.id}`===key))||!m.system.system.mechanics.some(x=>x.id===id))reasons.push(`${team}: sequence binding ${key} is invalid.`);
    for(const seq of m.configuration.sequences){
      if(!seq.steps.some(step=>bindings?.sequences?.[`${seq.id}/${step.id}`]))continue;
      for(const step of seq.steps){const check=m.system.system.mechanics.find(x=>x.id===bindings?.sequences?.[`${seq.id}/${step.id}`])?.value as Mechanic|undefined;
        if(!check)reasons.push(`${team}: bind all steps of ${seq.name} before enabling it.`);
        else if(step.manualDiceCount&&(check.count!==step.manualDiceCount||check.goal==='opposed'||check.explodeMax||check.rerollOnes||check.advanced))reasons.push(`${team}: ${seq.name}/${step.name} needs a plain ${step.manualDiceCount}-die check.`);
      }
    }
  }
  if(m.sequence?.status==='pending'&&m.sequenceActorId){
    const team=unit(r,m.sequenceActorId)!.teamId,policy=r.automation?.teams[team];
    if(policy){const id=policy.checks?.sequences?.[`${m.sequence.definition.id}/${m.sequence.currentStepId}`];if(!id)reasons.push('Bind every pending sequence step before automating it.');else try{validateDecision(r,{type:'decisionCheck',actorId:m.sequenceActorId,kind:'sequence',mechanicId:id});}catch(e){reasons.push((e as Error).message);}}
  }
  return reasons;
}

/** A finite destination lattice plus exact goals and surface/link anchors. Every segment is checked by the manual engine. */
export function automatedDestinations(r:BattleRuntime,actorId:string): UnitPosition[] {
  const actor=unit(r,actorId); if (!actor?.position) return [];
  const start=actor.position, result=new Map<string,UnitPosition>();
  const add=(p:UnitPosition)=>{
    const rounded={x:Math.round(p.x*1000)/1000,y:Math.round(p.y*1000)/1000,z:Math.round(p.z*1000)/1000};
    if (distance(start,rounded)>.001 && rounded.x>=0&&rounded.y>=0&&rounded.x<=r.setup.board.width&&rounded.y<=r.setup.board.depth) result.set(JSON.stringify(rounded),rounded);
  };
  const budget=Math.max(1,Math.min(12,r.rules.movementStatId?actor.stats[r.rules.movementStatId]??r.rules.moveAllowance:r.rules.moveAllowance));
  for (const length of [...new Set([1,Math.min(3,budget),budget])]) for(let i=0;i<8;i++) add({x:start.x+Math.cos(i*Math.PI/4)*length,y:start.y+Math.sin(i*Math.PI/4)*length,z:start.z});
  const goals:UnitPosition[]=r.setup.board.markers.map(m=>({x:m.x+m.w/2,y:m.y+m.d/2,z:0}));
  for(const other of r.setup.units) if(other.id!==actorId&&other.position) goals.push(other.position);
  const geometry=buildSpatialGeometry(r.setup.board,r.setup.spatial??defaultSpatialConfig(r.setup.board));
  for(const surface of geometry.surfaces) for(const rect of surface.rects) if(surface.ownerId!=='board') goals.push({x:rect.x+rect.w/2,y:rect.y+rect.d/2,z:surface.z});
  for(const link of geometry.links)if(link.enabled){goals.push(link.from,link.to);}
  for(const goal of goals){
    const d=distance(start,goal),ratio=Math.min(1,budget/Math.max(d,.001));
    add({x:start.x+(goal.x-start.x)*ratio,y:start.y+(goal.y-start.y)*ratio,z:start.z+(goal.z-start.z)*ratio});
    if(d<=budget+2) for(let i=0;i<8;i++) add({x:goal.x+Math.cos(i*Math.PI/4)*(actor.baseDiameter+.25),y:goal.y+Math.sin(i*Math.PI/4)*(actor.baseDiameter+.25),z:goal.z});
  }
  const routed=routeDestination(r,actorId);if(routed)add(routed);
  return [...result.values()].sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z);
}

export function automatedCandidates(r:BattleRuntime,policy:PlayerPolicy): BattleAction[] {
  const m=r.milestone,pending=r.phase2?.pendingObjective;
  if(pending)return [{type:'objectiveInteract',...pending,resolveCheck:true}];
  if(m?.pendingInterrupt){const actorId=m.pendingInterrupt.responders[m.pendingInterrupt.index];return [{type:'interruptChoice',actorId,choice:'react'},{type:'interruptChoice',actorId,choice:'pass'}];}
  if(m?.pendingArea)return [{type:'continueArea',actorId:m.pendingArea.actorId}];
  if(r.reaction){const actorId=reactionCandidates(r)[0];return actorId?[...availableReactionWeapons(r,actorId).map(weaponId=>({type:'react' as const,actorId,...(weaponId?{weaponId}:{})})),{type:'passReaction',actorId}]:[];}
  if(m?.sequence?.status==='pending'&&m.sequenceActorId){const mechanicId=policy.checks?.sequences?.[`${m.sequence.definition.id}/${m.sequence.currentStepId}`];return mechanicId?[{type:'decisionCheck',actorId:m.sequenceActorId,kind:'sequence',mechanicId}]:[];}
  const waiting=Object.entries(m?.morale??{}).find(([id,s])=>!r.eliminated.includes(id)&&(s.pendingCheck||s.retreatPending));
  if(waiting){const [actorId,s]=waiting;return s.pendingCheck?[{type:'decisionCheck',actorId,kind:'morale',mechanicId:policy.checks!.morale!}]:[{type:'retreatMove',actorId,distance:policy.checks!.retreatDistance!}];}
  const choices:BattleAction[]=[],teamId=automatedChoiceOwner(r);
  const add=(action:BattleAction)=>{choices.push(action);if(choices.length>MAX_CANDIDATES)throw Error(`Candidate limit ${MAX_CANDIDATES} exceeded. Reduce scenario size or use manual control.`);};
  for(const actorId of activationCandidates(r))add({type:'activate',actorId});
  const scenario=r.phase2?.configuration.scenarios.find(s=>s.id===r.phase2!.configuration.activeScenarioId);
  for(const rule of scenario?.reserves??[]) if(rule.teamId===teamId) for(const unitId of rule.unitIds) if(reserveIsAvailable(r,unitId)) for(const zoneId of rule.entryZoneIds){const position=defaultReservePosition(r,unitId,zoneId);if(position)add({type:'reserveDeploy',unitId,zoneId,position});}
  if(r.activation&&!r.activation.unitIds.length){if(!choices.length)add({type:'endTurn'});return choices;}
  const actors=r.setup.units.filter(u=>u.teamId===teamId&&u.position&&!r.eliminated.includes(u.id)&&(!r.activation||r.activation.unitIds.includes(u.id)));
  for(const actor of actors){
    const actorId=actor.id;
    if(m?.morale[actorId]?.condition==='routing'){add({type:'decisionCheck',actorId,kind:'rally',mechanicId:policy.checks!.rally!});continue;}
    for(const objective of r.phase2?.configuration.objectives??[]) for(const operation of objectiveOperations(objective))add({type:'objectiveInteract',actorId,objectiveId:objective.id,operation});
    if(!r.phase2&&r.rules.objectiveId)add({type:'capture',actorId});
    for(const target of r.setup.units.filter(u=>u.position&&u.teamId!==teamId&&!r.eliminated.includes(u.id))) for(const mode of ['ranged','melee'] as const) for(const weaponId of [undefined,...(actor.profileSnapshot.loadout??[]).map(e=>e.equipmentId)])add({type:'attack',actorId,targetId:target.id,mode,...(weaponId?{weaponId}:{})});
    for(const entity of [...r.setup.board.elements,...r.setup.board.markers]){
      if(entity.type==='terminal'||entity.type==='access')add({type:'hack',actorId,terrainId:entity.id});
      if(entity.type==='doorway')for(const operation of ['open','close','unlock','lock'] as const)add({type:'interact',actorId,terrainId:entity.id,operation});
      else if(entity.type==='terminal'||entity.type==='access')add({type:'interact',actorId,terrainId:entity.id,operation:'use'});
    }
    for(const terrain of [...r.setup.board.structures,...r.setup.board.elements,...r.setup.board.markers])add({type:'demolish',actorId,terrainId:terrain.id});
    if(policy.movement==='advance')for(const destination of automatedDestinations(r,actorId)){
      add({type:'move',actorId,destination});
      for(const rule of m?.configuration.movement??[])add({type:'advancedMove',actorId,ruleId:rule.id,destination});
    }
    for(const definition of m?.system.system.actions??[]) if(!definition.template){
      add({type:'authored',actorId,actionId:definition.id});
      for(const target of r.setup.units.filter(u=>u.position))add({type:'authored',actorId,actionId:definition.id,targetId:target.id});
      for(const terrain of [...r.setup.board.markers,...r.setup.board.elements])add({type:'authored',actorId,actionId:definition.id,terrainId:terrain.id});
    }
    for(const instance of Object.values(m?.equipment.instances??{}).filter(e=>e.ownerUnitId===actorId)){
      add({type:'equipmentReload',actorId,instanceId:instance.id});add({type:'equipmentSwitch',actorId,instanceId:instance.id});
      add({type:'equipmentUse',actorId,instanceId:instance.id});
      for(const target of r.setup.units.filter(u=>u.position))add({type:'equipmentUse',actorId,instanceId:instance.id,targetId:target.id});
    }
    if(m){
      add({type:'recover',actorId});
      for(const seq of m.configuration.sequences)if(seq.steps.every(step=>policy.checks?.sequences?.[`${seq.id}/${step.id}`])){
        add({type:'sequenceStart',actorId,sequenceId:seq.id});
        for(const target of r.setup.units.filter(u=>u.position&&u.teamId!==teamId&&!r.eliminated.includes(u.id)))add({type:'sequenceStart',actorId,sequenceId:seq.id,targetId:target.id});
      }
    }
    for(const rule of m?.configuration.forcedMovement??[])for(const target of r.setup.units.filter(u=>u.position&&u.teamId!==teamId))add({type:'forcedMove',actorId,targetId:target.id,ruleId:rule.id});
  }
  add({type:'endTurn'});
  return choices;
}

function score(r:BattleRuntime,a:BattleAction,p:PlayerPolicy):{score:number;reason:string}{
  if(a.type==='decisionCheck'||a.type==='retreatMove')return {score:2000,reason:'Resolve the explicitly bound pending decision.'};
  if(a.type==='endTurn')return {score:-1000,reason:'No higher-priority useful legal action remains; end the activation.'};
  if(a.type==='activate'||a.type==='reserveDeploy')return {score:1000,reason:'Bring an eligible unit into play.'};
  if(a.type==='objectiveInteract'&&r.phase2?.objectives[a.objectiveId]?.carrierId&&a.operation==='drop')return {score:-1001,reason:'Retain the carried objective for delivery.'};
  if(a.type==='objectiveInteract'||a.type==='capture')return {score:a.type==='objectiveInteract'&&a.operation==='drop'?-500:p.objectives*10,reason:'Prioritise objective interaction and scoring.'};
  if(a.type==='react'||a.type==='interruptChoice'||a.type==='passReaction'||a.type==='continueArea'){
    const pass=a.type==='passReaction'||a.type==='interruptChoice'&&a.choice==='pass';return {score:pass?(p.reactions==='pass'?200:0):(p.reactions==='take'?200:0),reason:pass?'Decline optional reaction under the selected policy.':'Resolve the pending reaction or area target.'};
  }
  const actor='actorId' in a&&a.actorId?unit(r,a.actorId):undefined,target='targetId' in a&&a.targetId?unit(r,a.targetId):undefined;
  if(a.type==='move'||a.type==='advancedMove'){
    const goals=r.phase2?.configuration.objectives.flatMap(o=>{const live=r.phase2!.objectives[o.id];const id=live?.carrierId===actor?.id?o.deliveryMarkerId:o.markerId;const marker=r.setup.board.markers.find(m=>m.id===id);return marker?[{x:marker.x+marker.w/2,y:marker.y+marker.d/2,z:0}]:[];})??[];
    const enemies=r.setup.units.filter(u=>u.position&&u.teamId!==actor?.teamId&&!r.eliminated.includes(u.id));
    const nearest=(pos:UnitPosition,points:UnitPosition[])=>points.length?Math.min(...points.map(p=>distance(pos,p))):0;
    const gain=nearest(actor!.position!,goals)-nearest(a.destination,goals);
    const enemyGain=nearest(actor!.position!,enemies.map(e=>e.position!))-nearest(a.destination,enemies.map(e=>e.position!));
    const exposure=enemies.filter(e=>distance(e.position!,a.destination)<=r.rules.rangedRange).length;
    return {score:(isRouteDestination(r,actor!.id,a.destination)?p.objectives*4:0)+gain*p.objectives+enemyGain*p.aggression*.25-exposure*p.caution-(a.type==='advancedMove'?2:0),reason:`Movement improves objective distance by ${gain.toFixed(2)} inches; ${exposure} enemies within nominal ranged reach (a risk heuristic, not a visibility prediction).`};
  }
  if(a.type==='attack')return {score:p.aggression*8+(p.target==='weakest'?10-(target?.stats[r.rules.healthStatId]??0):-distance(actor!.position!,target!.position!)),reason:`Attack a legal enemy; target preference: ${p.target}.`};
  if(a.type==='equipmentUse'){
    const effects=r.milestone!.equipment.instances[a.instanceId].templateSnapshot.effects;
    const damages=effects.some(e=>e.key===r.rules.healthStatId&&e.operation==='add'&&e.value<0);
    if(damages)return {score:target&&target.teamId!==actor?.teamId?p.aggression*5:-1001,reason:'Use damaging equipment against an enemy only.'};
    return {score:target&&target.teamId!==actor?.teamId?-1001:2+p.caution,reason:'Use support equipment on this side.'};
  }
  if(a.type==='sequenceStart')return {score:target&&target.teamId!==actor?.teamId?p.aggression*2:-1001,reason:'Start an explicitly bound resolution sequence.'};
  if(a.type==='authored')return {score:target&&target.teamId!==actor?.teamId?p.aggression*2:p.caution,reason:'Use an eligible authored action according to target allegiance.'};
  if(a.type==='equipmentReload')return {score:3,reason:'Replenish ammunition.'};
  if(a.type==='equipmentSwitch')return {score:1,reason:'Select available equipment.'};
  if(a.type==='hack')return {score:2,reason:'Use a nearby terminal or access point.'};
  if(a.type==='interact')return {score:a.operation==='unlock'||a.operation==='open'?1:-1001,reason:'Open access for movement.'};
  if(a.type==='forcedMove')return {score:0,reason:'Displace an enemy using the authored movement rule.'};
  if(a.type==='recover')return {score:0,reason:'Use configured recovery.'};
  return {score:-1001,reason:'No useful policy priority for this optional action.'};
}

const CHECK_REQUIRED=Symbol('check-required');
/** Validation stops before drawing dice: candidate selection never sees future random outcomes. */
export async function candidateError(r:BattleRuntime,a:BattleAction):Promise<string|null>{
  if(a.type==='objectiveInteract'&&r.phase2){const error=objectiveInteractionError(r,r.phase2,a.actorId,a.objectiveId,a.operation);if(error)return error;}
  const key=actionCostKey(a);
  if(key&&'actorId' in a&&a.actorId){const template=a.type==='attack'?'attack':key;const cost=milestoneLegacyActionCost(r,template as 'move'|'attack'|'hack'|'interact'|'capture',a.actorId,actionCost(r.rules,key));if((r.actions[a.actorId]??0)<cost)return `This action needs ${cost} AP.`;if(!canAffordResources(r,a.actorId,key))return 'Insufficient action resources.';}
  try{await executeBattleAction(r,a,async()=>{throw CHECK_REQUIRED;});return null;}catch(e){return e===CHECK_REQUIRED?null:e instanceof Error?e.message:String(e);}
}

export async function stepAutomatedPlayer(input:BattleRuntime,resolver:BattleCheckResolver):Promise<BattleRuntime>{
  const r=validateBattleRuntime(input),state=r.automation;
  if(!state)throw Error('Configure automated players first.');
  if(r.status!=='playing'){state.status=r.status==='finished'?'finished':'paused';return r;}
  const teamId=automatedChoiceOwner(r),policy=state.teams[teamId];
  if(!policy){state.status='waiting';state.message=`Waiting for human team ${teamId}.`;return r;}
  if(state.steps>=state.maxSteps||r.round>state.maxRounds){state.status='capped';state.message='Automation limit reached; this is not a victory.';return r;}
  const unsupported=automationUnsupported(r);
  if(unsupported.length){state.status='unsupported';state.message=unsupported.join(' ');return r;}
  let candidates:BattleAction[];
  try{candidates=automatedCandidates(r,policy);}catch(e){state.status='capped';state.message=(e as Error).message;return r;}
  const ranked=candidates.map(action=>{const value=score(r,action,policy);const key='actionId' in action?action.actionId:'instanceId' in action?action.instanceId:action.type;return {action,...value,score:value.score+(policy.priorities?.[key]??0),reason:value.reason+` Authored priority ${policy.priorities?.[key]??0}.`};}).sort((a,b)=>b.score-a.score||compare(JSON.stringify(a.action),JSON.stringify(b.action)));
  const rejected:AutomatedDecision['rejected']=[];
  for(let i=0;i<ranked.length;i++){
    if(i%16===0)await new Promise<void>(resolve=>setTimeout(resolve,0));
    const candidate=ranked[i];
    if(candidate.score < -1000)continue;
    // Avoid free-action cycles within the current turn without banning a failed checked retry.
    const pendingChoice=!!(r.phase2?.pendingObjective||r.reaction||r.milestone?.pendingInterrupt||r.milestone?.pendingArea||r.milestone?.sequence?.status==='pending');
    const repeated=!pendingChoice&&state.history.slice(state.history.map(h=>h.action?.type).lastIndexOf('endTurn')+1).some(h=>h.action&&JSON.stringify(h.action)===JSON.stringify(candidate.action)&&h.checkIndex===r.checkIndex&&h.teamId===teamId)&&candidate.action.type!=='endTurn';
    const error=repeated?'An identical action already ran without a new check.':await candidateError(r,candidate.action);
    if(error){if(rejected.length<20)rejected.push({action:candidate.action,reason:error});continue;}
    try{
      const next=await executeBattleAction(r,candidate.action,resolver);
      const record:AutomatedDecision={step:state.steps,teamId,policy:structuredClone(policy),action:candidate.action,reason:candidate.reason,seed:r.seed,checkIndex:r.checkIndex,rejected};
      next.automation={...state,steps:state.steps+1,history:[...state.history,record].slice(-50),status:next.status==='finished'?'finished':'running',message:candidate.reason};
      if(candidate.action.type==='endTurn'){
        const key=JSON.stringify({units:next.setup.units.map(u=>[u.id,u.position,u.stats]),scores:next.scores,terrain:next.setup.spatial?.states,objectives:next.phase2?.objectives,pools:Object.values(next.milestone?.resources.pools??{}).map(p=>[p.id,p.balance]),equipment:Object.values(next.milestone?.equipment.instances??{}).map(e=>[e.id,e.charges,e.magazine,e.reserve,e.cooldownRemaining,e.disabled]),statuses:next.milestone?.statuses.statuses,morale:Object.entries(next.milestone?.morale??{}).map(([id,m])=>[id,m.condition,m.pendingCheck,m.retreatPending])});
        const previous=state.repetition;const count=previous?.key===key?previous.count+1:1;next.automation.repetition={key,count};
        if(count>=next.teamOrder.length*3&&next.status!=='finished'){next.automation.status='stalled';next.automation.message='Three full rounds without position, health, resource, terrain or score progress.';}
      }
      return next;
    }catch(e){state.status='failed';state.message=`Action could not resolve: ${(e as Error).message}. Battle state retained; retry explicitly.`;return r;}
  }
  state.status='stalled';state.message='No legal candidate is available within this policy and destination search. No victory awarded.';return r;
}
