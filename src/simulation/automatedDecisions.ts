import {canUnitAct} from './battleActivations';
import type {BattleRuntime,BattleAction,BattleCheckResolver} from './battleRuntimeTypes';
import type {Mechanic} from './mechanics';
import {executeMilestoneBattleAction} from './milestoneRuntime';
import {resolveForcedMovement} from './advancedMovement';
import {defaultSpatialConfig} from './spatialGeometry';

type Decision=Extract<BattleAction,{type:'decisionCheck'|'retreatMove'}>;
export function validateDecision(r:BattleRuntime,a:Decision){
  const m=r.milestone,u=r.setup.units.find(u=>u.id===a.actorId);
  if(r.status!=='playing'||!m||!u?.position||r.eliminated.includes(u.id))throw Error('Decision requires a living deployed actor in a playing battle.');
  if(r.reaction||m.pendingInterrupt||m.pendingArea||r.phase2?.pendingObjective)throw Error('Resolve the earlier pending choice first.');
  if(a.type==='retreatMove'){
    if(!m.morale[a.actorId]?.retreatPending||!Number.isFinite(a.distance)||a.distance<=0||a.distance>24)throw Error('A pending retreat and a distance from 0 to 24 inches are required.');
    return;
  }
  if(!['morale','rally','sequence'].includes(a.kind))throw Error('Unsupported decision kind.');
  const check=m.system.system.mechanics.find(x=>x.id===a.mechanicId)?.value as Mechanic|undefined;
  if(!check)throw Error('Decision check binding is missing.');
  if(a.kind==='morale'&&!m.morale[a.actorId]?.pendingCheck)throw Error('No morale check is pending.');
  if(a.kind==='rally'&&(u.teamId!==r.teamOrder[r.turnIndex]||!canUnitAct(r,a.actorId)))throw Error('Rally requires the active team and activation.');
  if(a.kind==='rally'&&(m.morale[a.actorId]?.condition!=='routing'||m.morale[a.actorId].retreatPending))throw Error('No rally is available.');
  if(a.kind==='sequence'){
    if(m.sequenceActorId!==a.actorId||m.sequence?.status!=='pending')throw Error('No sequence is pending for this actor.');
    const required=m.sequence.pendingManualDice?.required??0;
    if(required&&(check.count!==required||check.goal==='opposed'||check.explodeMax||check.rerollOnes||check.advanced))throw Error('Sequence dice require a fixed-count plain check matching the step; use a zero manual-dice step for advanced checks.');
  }
}
export async function executeDecision(input:BattleRuntime,a:Decision,resolver:BattleCheckResolver){
  let r=structuredClone(input);validateDecision(r,a);const m=r.milestone!;
  if(a.type==='retreatMove'){
    const actor=r.setup.units.find(u=>u.id===a.actorId)!;
    const enemies=r.setup.units.filter(u=>u.position&&u.teamId!==actor.teamId&&!r.eliminated.includes(u.id)).sort((x,y)=>Math.hypot(x.position!.x-actor.position!.x,x.position!.y-actor.position!.y)-Math.hypot(y.position!.x-actor.position!.x,y.position!.y-actor.position!.y)||x.id.localeCompare(y.id));
    if(!enemies.length)throw Error('Retreat has no enemy source direction.');
    const preview=resolveForcedMovement(r.setup,r.setup.spatial??defaultSpatialConfig(r.setup.board),a.actorId,enemies[0].position!,{mode:'retreat',distance:a.distance,offBoard:'stop',collision:'stop',fallDamagePerInch:0});
    if(!preview.legal||!preview.destination)throw Error(`Retreat blocked: ${preview.errors.join(' ')}`);
    actor.position=preview.destination;
    return executeMilestoneBattleAction(r,{type:'morale',actorId:a.actorId,operation:'retreat'},resolver);
  }
  const mechanic=m.system.system.mechanics.find(x=>x.id===a.mechanicId)!.value as Mechanic;
  const check=await resolver({mechanic,setup:r.setup,actorId:a.actorId,...(a.kind==='sequence'&&m.sequenceTargetId?{targetId:m.sequenceTargetId}:{}),seed:r.seed+r.checkIndex++,statuses:r.statuses});
  let action:BattleAction;
  if(a.kind==='sequence'){
    if(m.sequence!.pendingManualDice){const rolls=check.result.rolls;if(rolls.length!==m.sequence!.pendingManualDice.required)throw Error('Resolved dice do not match the sequence step.');r=(await executeMilestoneBattleAction(r,{type:'sequenceDice',actorId:a.actorId,rolls},resolver)).runtime;}
    action={type:'sequenceResolve',actorId:a.actorId,outcome:check.result.success?'success':'failure',score:check.result.score,margin:check.result.margin??0,successes:mechanic.mode==='count_successes'?check.result.score:0,damage:Math.max(0,check.result.score)};
  }else action={type:'morale',actorId:a.actorId,operation:a.kind==='rally'?(check.result.success?'rally-success':'rally-failure'):(check.result.success?'success':'failure')};
  const result=await executeMilestoneBattleAction(r,action as Extract<BattleAction,{type:'morale'|'sequenceResolve'}>,resolver);
  return {...result,check,summary:`${a.kind} check resolved.`,details:[...result.details,`Bound check ${a.mechanicId}; numerical success/failure, sequence rolled damage uses nonnegative score.`]};
}
