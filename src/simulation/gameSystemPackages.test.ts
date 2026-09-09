import {describe,expect,it} from 'vitest';
import type {ActionDefinition,SystemReference} from './actionSystem';
import {duplicateGameSystem,exportGameSystem,freezeGameSystemSnapshot,gameSystemReferences,GameSystemValidationError,importGameSystem,preflightGameSystem,reviseGameSystem,type GameSystemPackage} from './gameSystemPackages';
import type {StatusDefinition} from './statusEffects';

const ref=(collection:SystemReference['collection'],id:string,version=1):SystemReference=>({collection,id,version});
const status:StatusDefinition={schema:'nexus.status',version:1,id:'status.focused',definitionVersion:3,name:'Focused',description:'Accurate.',tags:['mental'],priority:1,stacking:{policy:'refresh'},duration:{count:1,boundary:'end-activation'},modifiers:[],restrictions:[],ongoing:[],removeWhen:[],grantsImmunity:{statusIds:[],tags:[]}};
const action:ActionDefinition={schema:'nexus.action',version:1,id:'action.scan',definitionVersion:2,name:'Scan',description:'Check a target.',tags:['utility'],assignments:[{kind:'game-system'}],eligibility:{targets:['enemy']},cost:{ap:1,resources:[{statRef:ref('stat','energy',4),amount:1}]},checkRef:ref('mechanic','scan',2),effects:[{effectRef:ref('status','status.focused',3),when:'success',target:'actor'}],template:'hack'};

function system():GameSystemPackage{return {schema:'nexus.game_system',version:1,id:'system.alpha',revision:5,name:'Alpha',description:'Test system',stats:[{id:'energy',version:4,name:'Energy',value:{min:0,max:10}}],mechanics:[{id:'scan',version:2,name:'Scan check',value:{sides:6}}],content:[{id:'unit.scout',version:1,name:'Scout',value:{}}],effects:[],turnSettings:{id:'turns.alternate',version:1,name:'Alternating turns',value:{}},actions:[structuredClone(action)],statuses:[structuredClone(status)]};}

describe('versioned game-system packages',()=>{
 it('exports and imports an exact portable representation with stable references',()=>{
  const source=system(),restored=importGameSystem(exportGameSystem(source),{supportedTemplates:['hack']});
  expect(restored).toEqual(source);
  expect(gameSystemReferences(restored).map(reference=>`${reference.collection}:${reference.id}@${reference.version}`)).toContain('action:action.scan@2');
 });

 it('duplicates independently while keeping internal reference identities stable',()=>{
  const source=system(),copy=duplicateGameSystem(source,'system.copy','Alpha copy');
  copy.actions[0].name='Changed copy';
  expect(copy.id).toBe('system.copy');
  expect(copy.revision).toBe(1);
  expect(copy.actions[0].checkRef).toEqual(source.actions[0].checkRef);
  expect(source.actions[0].name).toBe('Scan');
 });

 it('increments package revisions without silently changing component versions',()=>{
  const source=system(),revised=reviseGameSystem(source,draft=>{draft.description='Revision six';});
  expect(revised.revision).toBe(6);
  expect(revised.mechanics[0].version).toBe(2);
  expect(source.description).toBe('Test system');
 });

 it('rejects missing references and unsupported operations before start/import',()=>{
  const candidate=system();
  candidate.actions[0].checkRef=ref('mechanic','missing',1);
  candidate.effects.push({id:'effect.teleport',version:1,name:'Teleport',operation:'teleport',value:{}});
  const issues=preflightGameSystem(candidate,{supportedTemplates:['move'],supportedEffectOperations:['damage']});
  expect(issues.some(issue=>issue.code==='missing-reference'&&issue.message.includes('mechanic:missing@1'))).toBe(true);
  expect(issues.filter(issue=>issue.code==='unsupported-operation')).toHaveLength(2);
  expect(()=>importGameSystem(JSON.stringify(candidate),{supportedTemplates:['move'],supportedEffectOperations:['damage']})).toThrow(GameSystemValidationError);
 });

 it('captures a deeply frozen battle snapshot isolated from authored edits',()=>{
  const source=system(),snapshot=freezeGameSystemSnapshot(source,'2026-09-08T00:00:00.000Z');
  source.actions[0].name='Library edit';
  expect(snapshot.source).toEqual({collection:'game-system',id:'system.alpha',version:5});
  expect(snapshot.system.actions[0].name).toBe('Scan');
  expect(Object.isFrozen(snapshot.system.actions[0])).toBe(true);
 });
});
