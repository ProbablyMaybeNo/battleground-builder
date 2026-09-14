import type {BattleRuntime} from './battleRuntimeTypes';
import type {Phase2Configuration,Phase2RuntimeState,ObjectiveDefinition} from './phase2Completion';
import {withinReach,objectiveInteractionError} from './objectiveInteractions';

const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
export function validateObjectiveConfiguration(config:Phase2Configuration){
 if(config.objectives.length>64)throw Error('At most 64 objectives are supported.');
 for(const definition of config.objectives){
  const allowed=['id','name','markerId','kind','points','interactionRange','interactionCheckId','carrierTags','eligibleTeamIds','scoreBoundary','deliveryMarkerId','contestedBlocksScore','apCost','resourceCosts','payment'];
  if(Object.keys(definition).some(key=>!allowed.includes(key)))throw Error('Unsupported objective field.');
  if(typeof definition.contestedBlocksScore!=='boolean'||definition.interactionCheckId!==undefined&&(!definition.interactionCheckId.trim())||!Number.isInteger(definition.apCost??0)||(definition.apCost??0)<0||(definition.apCost??0)>1000||definition.payment!==undefined&&!['attempt','success'].includes(definition.payment))throw Error('Invalid objective payment or eligibility policy.');
  if(definition.resourceCosts!==undefined&&(!Array.isArray(definition.resourceCosts)||definition.resourceCosts.length>64||new Set(definition.resourceCosts.map(c=>c.statId)).size!==definition.resourceCosts.length||definition.resourceCosts.some(c=>!c.statId||!finite(c.amount)||c.amount<0)))throw Error('Invalid objective resource costs.');
 }
 const victory=config.victory;
 if(Object.keys(victory).some(key=>!['mode','threshold','elimination','survival','extraction','drawOnSimultaneous','noProgressRounds'].includes(key))||['elimination','survival','extraction','drawOnSimultaneous'].some(key=>typeof victory[key as keyof typeof victory]!=='boolean'))throw Error('Unsupported victory policy.');
 if(victory.extraction&&!config.objectives.some(o=>o.deliveryMarkerId&&['pickup','carry','deliver'].includes(o.kind)))throw Error('Extraction victory needs a delivery objective.');
}
export function validateObjectiveRuntime(runtime:BattleRuntime){
 const state=runtime.phase2;if(!state)return;
 if(!state.score||Object.keys(state.score).length!==runtime.teamOrder.length||runtime.teamOrder.some(team=>!finite(state.score[team])||state.score[team]<0)||!Array.isArray(state.scoringHistory))throw Error('Invalid scenario scores.');
 const totals=Object.fromEntries(runtime.teamOrder.map(team=>[team,0])),awards=new Set<string>();
 for(const award of state.scoringHistory){const key=`${award.objectiveId}:${award.teamId}:${award.eventKey}`;if(!state.configuration.objectives.some(o=>o.id===award.objectiveId)||!runtime.teamOrder.includes(award.teamId)||!finite(award.points)||award.points<=0||typeof award.eventKey!=='string'||!award.eventKey||awards.has(key))throw Error('Invalid or duplicate scoring history.');awards.add(key);totals[award.teamId]+=award.points;}
 if(runtime.teamOrder.some(team=>Math.abs(totals[team]-state.score[team])>1e-8))throw Error('Scenario scores do not reconcile with scoring history.');
 for(const definition of state.configuration.objectives){
  if(definition.interactionCheckId&&!runtime.milestone?.configuration.system.mechanics.some(m=>m.id===definition.interactionCheckId))throw Error(`Objective check ${definition.interactionCheckId} is missing.`);
  for(const cost of definition.resourceCosts??[]){const stat=runtime.setup.content.stats.find(s=>s.id===cost.statId);if(!stat||cost.statId===runtime.rules.healthStatId)throw Error('Objective costs must reference resource stats.');}
  const live=state.objectives[definition.id];if(live?.deliveredBy&&!runtime.teamOrder.includes(live.deliveredBy))throw Error('Invalid delivery team.');
 }
 if(state.pendingObjective){const pending=state.pendingObjective;if(!runtime.setup.units.some(u=>u.id===pending.actorId)||!state.configuration.objectives.some(o=>o.id===pending.objectiveId&&o.interactionCheckId)||!['capture','hold','contest','pickup','deliver'].includes(pending.operation))throw Error('Invalid pending objective check.');if(runtime.status==='finished'||objectiveInteractionError({...runtime,status:'playing'},state,pending.actorId,pending.objectiveId,pending.operation))throw Error('Pending objective check is not legal in this snapshot.');}
 if(state.outcome&&(typeof state.outcome.reason!=='string'||state.outcome.winner!==null&&!runtime.teamOrder.includes(state.outcome.winner)))throw Error('Invalid scenario outcome.');
}
export function reconcileObjectives(previous:BattleRuntime,runtime:BattleRuntime){
 const state=runtime.phase2;if(!state)return;
 for(const definition of state.configuration.objectives){const live=state.objectives[definition.id];
  if(live.carrierId){const carrier=runtime.setup.units.find(u=>u.id===live.carrierId);if(!carrier?.position||runtime.eliminated.includes(carrier.id)||runtime.milestone?.injuries[carrier.id]?.condition==='incapacitated'){
   const position=carrier?.position??previous.setup.units.find(u=>u.id===live.carrierId)?.position;
   if(position)live.droppedPosition={...position};live.carrierId=null;
   state.events.push({seq:state.events.length,round:runtime.round,type:'objective',summary:`${definition.name}: carrier lost; objective dropped.`,details:[]});
  }}
  if(['hold','contest'].includes(definition.kind)){
   const marker=runtime.setup.board.markers.find(m=>m.id===definition.markerId)!;
   const teams=[...new Set(runtime.setup.units.filter(u=>u.position&&!runtime.eliminated.includes(u.id)&&runtime.milestone?.injuries[u.id]?.condition!=='incapacitated'&&(!definition.eligibleTeamIds||definition.eligibleTeamIds.includes(u.teamId))&&withinReach(u,0,marker)).map(u=>u.teamId))];
   live.contested=teams.length>1;live.heldBy=teams.length===1?teams[0]:null;live.ownerId=live.heldBy;
  }else if(live.ownerId){const marker=runtime.setup.board.markers.find(m=>m.id===definition.markerId)!;live.contested=runtime.setup.units.some(u=>u.teamId!==live.ownerId&&u.position&&!runtime.eliminated.includes(u.id)&&runtime.milestone?.injuries[u.id]?.condition!=='incapacitated'&&withinReach(u,0,marker));}
 }
 const signature=JSON.stringify([runtime.setup.units.map(u=>[u.id,u.position,u.stats[runtime.rules.healthStatId]]),state.objectives,state.score]);
 if(state.progressSignature!==signature){state.progressSignature=signature;state.lastProgressRound=runtime.round;}
}
export function scoreObjectiveBoundary(runtime:BattleRuntime,boundary:ObjectiveDefinition['scoreBoundary'],key:string,teamId?:string){
 const state=runtime.phase2;if(!state)return;
 const ledger=`objective-boundary:${boundary}:${key}`;if(state.boundaryKeys.includes(ledger))return;state.boundaryKeys.push(ledger);
 for(const definition of state.configuration.objectives.filter(o=>o.scoreBoundary===boundary)){
  const live=state.objectives[definition.id],portable=['pickup','carry','deliver'].includes(definition.kind);
  const owner=live.deliveredBy??(live.carrierId?runtime.setup.units.find(u=>u.id===live.carrierId)?.teamId:live.heldBy??live.ownerId);
  if(!owner||teamId&&owner!==teamId||definition.contestedBlocksScore&&live.contested||portable&&definition.deliveryMarkerId&&!live.delivered||portable&&state.scoringHistory.some(e=>e.objectiveId===definition.id))continue;
  state.score[owner]+=definition.points;state.scoringHistory.push({objectiveId:definition.id,teamId:owner,points:definition.points,eventKey:ledger});
  state.events.push({seq:state.events.length,round:runtime.round,type:'objective',summary:`${definition.name}: ${owner} scores ${definition.points}.`,details:[`${boundary} scoring.`]});state.lastProgressRound=runtime.round;
 }
 runtime.scores={...state.score};
}
export function phase2Victory(runtime:BattleRuntime,state:Phase2RuntimeState){
 if(state.outcome)return {status:'finished' as const,winner:state.outcome.winner,tie:state.outcome.winner===null,explanation:[state.outcome.reason]};
 const policy=state.configuration.victory,scenario=state.configuration.scenarios.find(s=>s.id===state.scenarioId)!;
 const alive=runtime.teamOrder.filter(team=>runtime.setup.units.some(u=>u.teamId===team&&!runtime.eliminated.includes(u.id)));
 const limit=scenario.roundLimit>0&&runtime.round>scenario.roundLimit;
 const stalled=policy.noProgressRounds!==null&&policy.noProgressRounds>0&&runtime.round-state.lastProgressRound>=policy.noProgressRounds;
 const eligible=runtime.teamOrder.filter(team=>{const clauses:boolean[]=[];if(policy.threshold!==undefined)clauses.push(state.score[team]>=policy.threshold);if(policy.elimination)clauses.push(alive.length===1&&alive[0]===team);if(policy.survival)clauses.push(limit&&alive.includes(team));if(policy.extraction)clauses.push(Object.values(state.objectives).some(o=>o.delivered&&o.deliveredBy===team));return clauses.length>0&&(policy.mode==='all'?clauses.every(Boolean):clauses.some(Boolean));});
 const ended=eligible.length>0||limit||stalled||alive.length===0;
 let leaders=eligible;if(!leaders.length&&(limit||stalled)){const highest=Math.max(...Object.values(state.score));leaders=runtime.teamOrder.filter(t=>state.score[t]===highest);}
 const winner=leaders.length===1?leaders[0]:leaders.length&&!policy.drawOnSimultaneous?runtime.teamOrder.find(t=>leaders.includes(t))!:null;
 return {status:ended?'finished' as const:'playing' as const,winner:ended?winner:null,tie:ended&&winner===null,explanation:[ended?`${stalled?'No-progress limit':limit?'Scenario round limit':'Victory conditions'} reached. ${winner?`${winner} wins.`:'Draw.'}`:'Victory conditions remain unresolved.']};
}
export function finishPhase2(runtime:BattleRuntime,manual=false){
 const state=runtime.phase2;if(!state)return;
 runtime.scores={...state.score};let outcome=phase2Victory(runtime,state);
 if(manual||outcome.status==='finished'){
  scoreObjectiveBoundary(runtime,'battle-end','final');outcome=phase2Victory(runtime,state);
  if(manual&&outcome.status!=='finished'){const high=Math.max(...Object.values(state.score)),leaders=runtime.teamOrder.filter(t=>state.score[t]===high);const winner=leaders.length===1||!state.configuration.victory.drawOnSimultaneous?leaders[0]:null;outcome={status:'finished',winner,tie:winner===null,explanation:['Battle ended manually; final score determines result.']};}
  runtime.status='finished';runtime.winner=outcome.winner;state.outcome={reason:outcome.explanation.join(' '),winner:outcome.winner};delete runtime.reaction;delete state.pendingObjective;
 }
}
