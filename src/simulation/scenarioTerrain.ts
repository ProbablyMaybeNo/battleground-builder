import type {BattleAction, BattleRuntime} from './battleRuntimeTypes';
import type {BattleSetup, UnitPosition} from './deployment';
import type {EnvironmentModifier, Phase2Configuration, Phase2Trigger, TerrainEffect, TerrainRuntimeState} from './phase2Completion';
import {defaultSpatialConfig} from './spatialGeometry';
import {positionErrors, previewMovement} from './movement';
import {activeHazards, scenarioPathEffects, type ScenarioSpatialEffects} from './scenarioSpatial';
import {applyStatus} from './statusEffects';
import {applyAttackDamage} from './resolutionSequences';

const clone=<T>(value:T):T=>structuredClone(value);
const finite=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
const named=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0;
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const ids=(setup:Pick<BattleSetup,'board'>)=>new Set([...setup.board.structures,...setup.board.elements,...setup.board.markers].map(entity=>entity.id));

export function validateTerrainConfiguration(config:Phase2Configuration, setup?:Pick<BattleSetup,'board'|'teamIds'>):void {
  const entities=setup&&ids(setup),hazards=new Set(config.hazards.map(hazard=>hazard.id));
  for(const [name,collection] of [['terrain links',config.terrainLinks],['hazards',config.hazards],['environment',config.environment]] as const) {
    if(collection.length>64||new Set(collection.map(item=>item.id)).size!==collection.length)throw Error(`Use at most 64 uniquely named ${name}.`);
  }
  for(const link of config.terrainLinks){
    if(link.requiresSuccess!==undefined&&typeof link.requiresSuccess!=='boolean'||link.requiredTags!==undefined&&(!Array.isArray(link.requiredTags)||link.requiredTags.some(tag=>!named(tag))))throw Error('Invalid terrain link requirements.');
    if(!Number.isInteger(link.cost??0)||(link.cost??0)>1000)throw Error('Terrain link cost must be 0–1000 AP.');
    if(['round-start','team-turn-start'].includes(link.trigger)&&((link.cost??0)>0||link.requiredTags?.length))throw Error('Boundary terrain links cannot require actor tags or AP.');
    if(!link.effects.length||link.effects.length>64)throw Error('A terrain link needs between 1 and 64 effects.');
    for(const effect of link.effects){
      if(effect.type==='hazard'){if(!hazards.has(effect.targetId)||typeof effect.enabled!=='boolean')throw Error('Hazard effects must name an existing hazard and boolean enabled state.');continue;}
      if(entities&&!entities.has(effect.targetId))throw Error(`Terrain effect references missing entity ${effect.targetId}.`);
      if(effect.type==='state'){
        if(!record(effect.patch)||!Object.keys(effect.patch).length)throw Error('Terrain state effect needs a supported patch.');
        for(const [key,value] of Object.entries(effect.patch)){
          if(['open','locked','destroyed','used','enabled'].includes(key)){if(typeof value!=='boolean')throw Error(`Terrain ${key} must be boolean.`);}
          else if(key==='ownerId'){if(value!==null&&(!named(value)||setup&&!setup.teamIds.includes(value)))throw Error('Terrain owner must be a selected team.');}
          else if(key==='durability'){if(!finite(value)||value<0||value>1e9)throw Error('Terrain durability is invalid.');}
          else throw Error(`Unsupported terrain state field ${key}.`);
        }
      }
      if(effect.type==='ownership'&&effect.ownerId!==null&&(!named(effect.ownerId)||setup&&!setup.teamIds.includes(effect.ownerId)))throw Error('Terrain owner must be a selected team.');
      if(effect.type==='enable'&&typeof effect.enabled!=='boolean')throw Error('Terrain enabled must be boolean.');
      if(effect.type==='durability'&&(!finite(effect.delta)||Math.abs(effect.delta)>1e9))throw Error('Terrain durability delta is invalid.');
    }
  }
  for(const hazard of config.hazards)if(hazard.damage>1000||hazard.movementCost>1000||Math.abs(hazard.priority)>1000||hazard.statusId!==undefined&&!named(hazard.statusId))throw Error('Hazard values or status reference are invalid.');
  for(const effect of config.environment)if(typeof effect.enabled!=='boolean'||effect.movementCostAdd<0||effect.movementCostAdd>1000||Math.abs(effect.checkModifier)>1000||effect.tags.some(tag=>!named(tag)))throw Error('Unsupported environment values: movement surcharge must be non-negative; modifiers must be bounded.');
  const high=config.environment.reduce((value,item)=>value*Math.max(1,item.sightRangeMultiplier),1),low=config.environment.reduce((value,item)=>value*Math.min(1,item.sightRangeMultiplier),1);
  if(high>1e6||low<1e-6)throw Error('Combined environment sight multipliers exceed supported bounds.');
}

export function scenarioEffects(runtime:BattleRuntime):ScenarioSpatialEffects {
  const state=runtime.phase2;
  const active=state?.configuration.environment.filter(effect=>state.environment[effect.id]?.enabled)??[];
  return {movementCostAdd:active.reduce((sum,item)=>sum+item.movementCostAdd,0),sightRangeMultiplier:active.reduce((value,item)=>value*item.sightRangeMultiplier,1),hazards:state?.configuration.hazards.filter(hazard=>state.hazardEnabled[hazard.id]!==false).map(({id,markerId,movementCost,priority,stacking})=>({id,markerId,movementCost,priority,stacking}))??[]};
}

export function scenarioCheckModifier(runtime:BattleRuntime):number {
  return runtime.phase2?.configuration.environment.reduce((sum,effect)=>sum+(runtime.phase2!.environment[effect.id]?.enabled?effect.checkModifier:0),0)??0;
}

export function syncScenarioTerrain(runtime:BattleRuntime):void {
  const state=runtime.phase2;if(!state)return;
  const spatial=runtime.setup.spatial??=defaultSpatialConfig(runtime.setup.board);
  state.terrainExecutionVersion=1;
  spatial.scenario=scenarioEffects(runtime);
  for(const [id,live] of Object.entries(spatial.states))state.terrain[id]={...state.terrain[id],...live};
}

function event(runtime:BattleRuntime,type:'terrain'|'hazard'|'environment',summary:string,details:string[]):void {
  const state=runtime.phase2!;state.events.push({seq:state.events.length,round:runtime.round,type,summary,details});
}

function effectOn(runtime:BattleRuntime,effect:TerrainEffect):boolean {
  const state=runtime.phase2!;
  if(effect.type==='hazard'){state.hazardEnabled[effect.targetId]=effect.enabled;return false;}
  const spatial=runtime.setup.spatial??=defaultSpatialConfig(runtime.setup.board),before={...spatial.states[effect.targetId]},live:TerrainRuntimeState={...before};
  if(effect.type==='state')Object.assign(live,effect.patch);
  if(effect.type==='enable')live.enabled=effect.enabled;
  if(effect.type==='ownership')live.ownerId=effect.ownerId;
  if(effect.type==='durability'){
    const entity=[...runtime.setup.board.structures,...runtime.setup.board.elements,...runtime.setup.board.markers].find(entity=>entity.id===effect.targetId)!;
    const baseline=live.durability??spatial.profiles[entity.id]?.durability??spatial.profiles[entity.type]?.durability??0;
    live.durability=Math.max(0,Math.min(1e9,baseline+effect.delta));live.destroyed=live.durability===0;
  }
  spatial.states[effect.targetId]=live;state.terrain[effect.targetId]={...live};
  return before.destroyed!==true&&live.destroyed===true||before.enabled!==false&&live.enabled===false;
}

export function executeTerrainLinks(runtime:BattleRuntime,sourceId:string,trigger:Phase2Trigger,success:boolean,actorId?:string):void {
  const state=runtime.phase2;if(!state)return;
  const queue=state.configuration.terrainLinks.filter(link=>link.sourceId===sourceId&&link.trigger===trigger),seen=new Set<string>(),details:string[]=[];
  if(!queue.length)return;
  const previouslyLegal=new Set(runtime.setup.units.filter(unit=>unit.position&&!positionErrors(runtime.setup,runtime.setup.spatial??defaultSpatialConfig(runtime.setup.board),unit.id,unit.position).length).map(unit=>unit.id));
  const actor=runtime.setup.units.find(unit=>unit.id===actorId);
  while(queue.length){
    const link=queue.shift()!;if(seen.has(link.id))continue;seen.add(link.id);
    const uses=state.linkUses?.[link.id]??state.terrain[`link:${link.id}`]?.durability??0;
    const unavailable=link.requiresSuccess&&!success?'trigger failed':link.uses!=null&&uses>=link.uses?'uses exhausted':link.requiredTags?.some(tag=>!actor?.profileSnapshot.tags?.includes(tag))?'required actor tags missing':(link.cost??0)>0&&(!actor||!actor.position||(runtime.actions[actor.id]??0)<link.cost!)?'insufficient actor AP':null;
    if(unavailable){details.push(`${link.name}: skipped (${unavailable}).`);continue;}
    if(actor)runtime.actions[actor.id]-=link.cost??0;
    for(const effect of link.effects){const supportLost=effectOn(runtime,effect);details.push(`${link.name}: ${effect.type} on ${effect.targetId}.`);if(supportLost)queue.push(...state.configuration.terrainLinks.filter(candidate=>candidate.sourceId===effect.targetId&&candidate.trigger==='support-loss'&&!seen.has(candidate.id)));}
    (state.linkUses??={})[link.id]=uses+1;
    if(link.cost)details.push(`${link.cost} AP paid by ${actor!.id}.`);
  }
  if(details.length)event(runtime,'terrain',`Terrain ${trigger} links evaluated.`,details);
  syncScenarioTerrain(runtime);
  for(const unit of runtime.setup.units)if(unit.position&&previouslyLegal.has(unit.id)&&positionErrors(runtime.setup,runtime.setup.spatial!,unit.id,unit.position).length)throw Error('Linked terrain would invalidate a unit position. Move units clear of supports or closing doors first.');
}

function harm(runtime:BattleRuntime,unitId:string,amount:number,key:string):void {
  const unit=runtime.setup.units.find(unit=>unit.id===unitId)!;
  if(runtime.milestone){const state=runtime.milestone;state.injuries[unitId]=applyAttackDamage(state.injuries[unitId],{id:key,source:'fixed',amount,armor:0,penetration:0},state.configuration.injury);unit.stats[runtime.rules.healthStatId]=state.injuries[unitId].health;}
  else unit.stats[runtime.rules.healthStatId]=Math.max(0,unit.stats[runtime.rules.healthStatId]-amount);
  if(unit.stats[runtime.rules.healthStatId]<=0||runtime.milestone?.injuries[unitId].condition==='eliminated'){
    unit.stats[runtime.rules.healthStatId]=0;unit.position=null;runtime.actions[unitId]=0;if(!runtime.eliminated.includes(unitId))runtime.eliminated.push(unitId);
    if(runtime.reaction?.triggerActorId===unitId)delete runtime.reaction;
    if(runtime.phase2?.reserves[unitId]?.reserve)Object.assign(runtime.phase2.reserves[unitId],{undeployed:false,available:false});
  }
}

export function applyScenarioHazards(runtime:BattleRuntime,unitId:string,trigger:'enter'|'end-activation'|'round-start',key:string,path?:UnitPosition[]):void {
  const state=runtime.phase2,unit=runtime.setup.units.find(unit=>unit.id===unitId);if(!state||!unit?.position||runtime.eliminated.includes(unitId))return;
  const ledger=`hazard:${trigger}:${key}:${unitId}`;if(state.boundaryKeys.includes(ledger))return;
  state.boundaryKeys.push(ledger);
  const effects=scenarioEffects(runtime);effects.hazards=effects.hazards.filter(hazard=>state.configuration.hazards.find(definition=>definition.id===hazard.id)?.trigger===trigger);
  const live=trigger==='enter'&&path?scenarioPathEffects(runtime.setup.board,{...runtime.setup.spatial!,scenario:effects},path).entered:activeHazards(runtime.setup.board,effects,unit.position).map(hazard=>hazard.id);
  const selected=state.configuration.hazards.filter(hazard=>hazard.trigger===trigger&&live.includes(hazard.id)).sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
  const details:string[]=[];
  for(const hazard of selected){
    if(runtime.eliminated.includes(unitId))break;
    if(hazard.damage)harm(runtime,unitId,hazard.damage,`${ledger}:${hazard.id}`);
    details.push(`${hazard.name}: ${hazard.damage} damage to ${unitId}.`);
    if(hazard.statusId&&!runtime.eliminated.includes(unitId)){
      const milestone=runtime.milestone,definition=milestone?.configuration.system.statuses.find(status=>status.id===hazard.statusId);
      if(!milestone||!definition)throw Error(`Hazard status ${hazard.statusId} requires an existing game-system status.`);
      const result=applyStatus(milestone.statuses,milestone.configuration.system.statuses,{definitionRef:{collection:'status',id:definition.id,version:definition.definitionVersion},affectedUnitId:unitId,sourceId:hazard.id,contributionId:`${ledger}:${hazard.id}`,magnitude:1});milestone.statuses=result.state;details.push(`${definition.name}: ${result.applied?'applied':result.reason}.`);
    }
  }
  if(details.length)event(runtime,'hazard',`${trigger} hazards resolved.`,details);
}

export function advanceTerrainBoundary(runtime:BattleRuntime,boundary:EnvironmentModifier['boundary'],key:string):BattleRuntime {
  if(!runtime.phase2)return runtime;
  const next=clone(runtime),state=next.phase2!,ledger=`terrain-boundary:${boundary}:${key}`;
  if(state.boundaryKeys.includes(ledger))return runtime;
  state.boundaryKeys.push(ledger);
  for(const definition of state.configuration.environment){
    const live=state.environment[definition.id];
    const activate=definition.boundary===boundary;
    const tick=activate||definition.boundary==='battle-start'&&boundary==='round-start'&&next.round>1;
    if(!tick)continue;
    if(!live.started&&activate){live.started=true;live.remaining=definition.duration;}
    else if(live.started&&live.remaining!==null)live.remaining=Math.max(0,live.remaining-1);
    live.enabled=definition.enabled&&!!live.started&&(live.remaining===null||live.remaining>0);
    event(next,'environment',`${definition.name}: ${live.enabled?'active':'inactive'}.`,[`${boundary}; ${live.remaining??'unlimited'} interval(s) remaining.`]);
  }
  syncScenarioTerrain(next);
  if(boundary!=='battle-start')for(const source of new Set(state.configuration.terrainLinks.filter(link=>link.trigger===boundary).map(link=>link.sourceId)))executeTerrainLinks(next,source,boundary,true);
  if(boundary==='round-start')for(const unit of next.setup.units)applyScenarioHazards(next,unit.id,'round-start',key);
  return next;
}

export function afterScenarioAction(previous:BattleRuntime,next:BattleRuntime,action:BattleAction):void {
  if(!next.phase2)return;
  const ledger=`scenario-action:${next.events.length}`;if(next.phase2.boundaryKeys.includes(ledger))return;next.phase2.boundaryKeys.push(ledger);
  syncScenarioTerrain(next);
  const resumed=action.type==='interruptChoice'&&previous.milestone?.pendingAction&&!next.milestone?.pendingAction&&next.events.at(-1)?.details.some(detail=>detail.includes('resumed without reopening'));
  const source=resumed?previous.milestone!.pendingAction!:action;
  const terrainId='terrainId' in source?source.terrainId:undefined;
  if(terrainId&&!next.milestone?.pendingAction){
    const definition='actionId' in source?next.milestone?.configuration.system.actions.find(item=>item.id===source.actionId):undefined;
    const template=definition?definition.template??(['hack','interact','damage','repair'] as const).find(trigger=>definition.tags.includes(trigger)):action.type;
    const success=next.events.at(-1)?.check?.result.success??true;
    const actorId='actorId' in source?source.actorId:undefined;
    const triggers=new Set<Phase2Trigger>();
    if(template==='hack'||template==='interact'||template==='damage'||template==='repair')triggers.add(template);
    const before=previous.setup.spatial?.states[terrainId],after=next.setup.spatial?.states[terrainId];
    if(action.type==='demolish'||(after?.durability??0)<(before?.durability??0))triggers.add('damage');
    if((after?.durability??0)>(before?.durability??0))triggers.add('repair');
    if(before?.destroyed!==true&&after?.destroyed===true||before?.enabled!==false&&after?.enabled===false)triggers.add('support-loss');
    for(const trigger of triggers)executeTerrainLinks(next,terrainId,trigger,success,actorId);
  }
  for(const unit of next.setup.units){
    if(!unit.position)continue;
    const before=previous.setup.units.find(candidate=>candidate.id===unit.id)?.position;
    if(before&&before.x===unit.position.x&&before.y===unit.position.y&&before.z===unit.position.z)continue;
    let path=before?[before,unit.position]:undefined;
    if(before&&action.type==='move'&&action.actorId===unit.id){const preview=previewMovement(previous.setup,{...previous.setup.spatial!,budget:1e9},unit.id,unit.position);if(preview.path.length)path=preview.path;}
    applyScenarioHazards(next,unit.id,'enter',`event:${next.events.length}`,path);
  }
  syncScenarioTerrain(next);
}
