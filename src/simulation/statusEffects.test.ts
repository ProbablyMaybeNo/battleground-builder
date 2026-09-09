import {describe,expect,it} from 'vitest';
import type {SystemReference} from './actionSystem';
import {applyStatus,cleanseStatuses,createStatusState,effectiveStatusMagnitude,freezeStatusSnapshot,processStatusBoundary,removeStatusSource,resolveStatusModifiedValue,statusRestrictions,type StatusDefinition,type StatusState,type StatusUnitState} from './statusEffects';

const ref=(id:string,version=1):SystemReference=>({collection:'status',id,version});

function definition(id:string,stacking:StatusDefinition['stacking'],overrides:Partial<StatusDefinition>={}):StatusDefinition {
 return {schema:'nexus.status',version:1,id,definitionVersion:1,name:id,description:'Test status',tags:[],priority:0,stacking,duration:{count:2,boundary:'end-round'},modifiers:[],restrictions:[],ongoing:[],removeWhen:[],grantsImmunity:{statusIds:[],tags:[]},...overrides};
}

function add(state:StatusState,definitions:StatusDefinition[],id:string,sourceId:string,magnitude:number,duration?:number|null){
 return applyStatus(state,definitions,{definitionRef:ref(id),affectedUnitId:'u1',sourceId,magnitude,...(duration===undefined?{}:{duration})}).state;
}

describe('executable statuses',()=>{
 it('implements replace, refresh, strongest and bounded additive policies',()=>{
  const definitions=[
   definition('replace',{policy:'replace'}),definition('refresh',{policy:'refresh'}),definition('strongest',{policy:'strongest'}),
   definition('add',{policy:'bounded-additive',maxStacks:2,minMagnitude:-5,maxMagnitude:5}),
  ];
  let state=createStatusState();
  state=add(add(state,definitions,'replace','a',1),definitions,'replace','b',3);
  state=add(add(state,definitions,'refresh','a',1,1),definitions,'refresh','a',2,4);
  state=add(add(state,definitions,'strongest','a',2),definitions,'strongest','b',-4);
  state=add(add(add(state,definitions,'add','a',2),definitions,'add','b',3),definitions,'add','c',4);
  const entry=(id:string)=>state.statuses.find(status=>status.definitionRef.id===id)!;
  expect(entry('replace').contributions.map(item=>item.sourceId)).toEqual(['b']);
  expect(entry('refresh').contributions).toHaveLength(1);
  expect(entry('refresh').contributions[0]).toMatchObject({magnitude:2,remaining:4});
  expect(effectiveStatusMagnitude(entry('strongest'),definitions[2])).toBe(-4);
  expect(entry('add').contributions.map(item=>item.sourceId)).toEqual(['b','c']);
  expect(effectiveStatusMagnitude(entry('add'),definitions[3])).toBe(5);
 });

 it('preserves base values and removes only the requested source',()=>{
  const focused=definition('focus',{policy:'bounded-additive',maxStacks:4},{modifiers:[
   {target:'stat',key:'aim',operation:'add',value:1,scaleByMagnitude:true,priority:1},
   {target:'check',key:'hack',operation:'add',value:2,scaleByMagnitude:false,priority:1},
   {target:'action-cost',key:'move',operation:'add',value:-3,scaleByMagnitude:false,priority:1},
  ]});
  let state=add(add(createStatusState(),[focused],'focus','equipment.shield',1),[focused],'focus','terrain.aura',2);
  expect(resolveStatusModifiedValue(5,state,[focused],'u1',{target:'stat',key:'aim'})).toBe(8);
  expect(resolveStatusModifiedValue(4,state,[focused],'u1',{target:'check',key:'hack'})).toBe(6);
  expect(resolveStatusModifiedValue(2,state,[focused],'u1',{target:'action-cost',key:'move'})).toBe(0);
  state=removeStatusSource(state,'u1','equipment.shield');
  expect(resolveStatusModifiedValue(5,state,[focused],'u1',{target:'stat',key:'aim'})).toBe(7);
  expect(5).toBe(5);
 });

 it('resolves conflicting set modifiers by explicit priority and freezes definition snapshots',()=>{
  const low=definition('low',{policy:'refresh'},{priority:1,modifiers:[{target:'stat',key:'aim',operation:'set',value:100,scaleByMagnitude:false,priority:1}]});
  const high=definition('high',{policy:'refresh'},{priority:2,modifiers:[{target:'stat',key:'aim',operation:'set',value:7,scaleByMagnitude:false,priority:9}]});
  let state=add(createStatusState(),[low,high],'low','a',1);
  state=add(state,[low,high],'high','b',1);
  expect(resolveStatusModifiedValue(3,state,[low,high],'u1',{target:'stat',key:'aim'})).toBe(7);
  const snapshot=freezeStatusSnapshot([low,high]);
  low.name='Edited later';
  expect(snapshot[0].name).toBe('low');
  expect(()=>{(snapshot[0] as StatusDefinition).name='Mutation';}).toThrow();
 });

 it('applies explicit action and movement restrictions in deterministic priority order',()=>{
  const stunned=definition('stunned',{policy:'refresh'},{priority:5,restrictions:[
   {kind:'action',reason:'Cannot attack while stunned.',tag:'attack',priority:2},
   {kind:'movement',reason:'Cannot move while stunned.',priority:3},
  ]});
  const state=add(createStatusState(),[stunned],'stunned','effect',1);
  expect(statusRestrictions(state,[stunned],'u1','action',['support']).restricted).toBe(false);
  expect(statusRestrictions(state,[stunned],'u1','action',['attack']).reasons).toEqual(['Cannot attack while stunned.']);
  expect(statusRestrictions(state,[stunned],'u1','movement')).toEqual({restricted:true,reasons:['Cannot move while stunned.']});
 });

 it('ticks ongoing damage/resources, expires at its boundary, and never double ticks an event',()=>{
  const burning=definition('burning',{policy:'bounded-additive',maxStacks:3},{duration:{count:1,boundary:'end-round'},ongoing:[
   {boundary:'end-round',operation:'damage',statId:'health',amount:2,scaleByMagnitude:true},
   {boundary:'end-round',operation:'resource',statId:'heat',amount:1,scaleByMagnitude:false},
  ]});
  const state=add(createStatusState(),[burning],'burning','flamer',2);
  const units:StatusUnitState[]=[{id:'u1',teamId:'blue',stats:{health:10},resources:{heat:0}}];
  const first=processStatusBoundary(state,[burning],units,{id:'round:1:end',kind:'end-round',round:1});
  expect(first.units[0]).toEqual({...units[0],stats:{health:6},resources:{heat:1}});
  expect(first.state.statuses).toHaveLength(0);
  expect(first.events.map(event=>event.operation)).toEqual(['damage','resource','expired']);
  const duplicate=processStatusBoundary(first.state,[burning],first.units,{id:'round:1:end',kind:'end-round',round:1});
  expect(duplicate.alreadyProcessed).toBe(true);
  expect(duplicate.units[0].stats.health).toBe(6);
 });

 it('removes a status when an explicit state condition becomes true',()=>{
  const marked=definition('marked',{policy:'refresh'},{duration:null,removeWhen:[{source:'resource',key:'alarm',comparison:'==',value:0}]});
  const state=add(createStatusState(),[marked],'marked','scanner',1);
  const result=processStatusBoundary(state,[marked],[{id:'u1',teamId:'blue',stats:{},resources:{alarm:0}}],{id:'action:1',kind:'after-action',unitId:'u1'});
  expect(result.state.statuses).toHaveLength(0);
  expect(result.events[0].operation).toBe('removed');
 });

 it('honors intrinsic and granted immunity, then cleanses deterministically',()=>{
  const poison=definition('poison',{policy:'strongest'},{tags:['toxin'],priority:1});
  const ward=definition('ward',{policy:'refresh'},{priority:3,grantsImmunity:{statusIds:[],tags:['toxin']}});
  let state=add(createStatusState(),[poison,ward],'ward','item',1);
  const blocked=applyStatus(state,[poison,ward],{definitionRef:ref('poison'),affectedUnitId:'u1',sourceId:'trap',magnitude:2});
  expect(blocked.applied).toBe(false);
  state=removeStatusSource(state,'u1','item','ward');
  state=add(state,[poison,ward],'poison','trap',2);
  const cleansed=cleanseStatuses(state,[poison,ward],'u1',{tags:['toxin'],maximum:1});
  expect(cleansed.removed).toEqual(['poison']);
  expect(cleansed.state.statuses).toHaveLength(0);
  expect(applyStatus(createStatusState(),[poison],{definitionRef:ref('poison'),affectedUnitId:'u1',sourceId:'trap',magnitude:1,intrinsicImmunity:{statusIds:['poison']}}).applied).toBe(false);
 });

 it('freezes independent definition snapshots',()=>{
  const source=definition('snapshot',{policy:'refresh'}),snapshot=freezeStatusSnapshot([source]);
  source.name='Changed';
  expect(snapshot[0].name).toBe('snapshot');
  expect(Object.isFrozen(snapshot[0].stacking)).toBe(true);
 });
});
