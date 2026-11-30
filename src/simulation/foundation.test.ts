import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pythonCommand} from '../../server/simulationRuntime.mjs';
import {emptyBoard,makeStructure,snapElement} from '../domain/model';
import {simulationInput,restoreSimulationBoard} from './boardAdapter';
import {defaultMechanic,mechanicSpec} from './mechanics';

export function fixture(){
 const b=emptyBoard(48,24);
 const platform=makeStructure(b,'platform',{x:2,y:3,w:12,d:12});platform.height=2;b.structures.push(platform);
 const building=makeStructure(b,'building',{x:3,y:4,w:6,d:5});building.parts.push({x:0,y:5,w:3,d:3});building.floors=2;building.height=6;b.structures.push(building);
 b.structures.push(makeStructure(b,'woods',{x:20,y:4,w:6,d:6}),makeStructure(b,'water',{x:20,y:5,w:12,d:3}),makeStructure(b,'road',{x:24,y:0,w:2,d:24}));
 b.elements.push(snapElement(building,2,0,'window',2));
 b.elements.push({id:'wall',name:'Interior',type:'wall',parentId:building.id,x:3,y:2,side:'north',floor:1,width:4,placement:'interior'});
 b.elements.push({id:'door',name:'Door',type:'doorway',parentId:building.id,x:3,y:2,side:'north',floor:1,width:1,placement:'interior',wallId:'wall'});
 b.markers.push({id:'objective',name:'Control',type:'objective',x:40,y:10,w:3,d:3,color:'#ff9867',notes:''});
 return b;
}
function request(operation:string,body:unknown){
 const {command,args}=pythonCommand();
 const run=spawnSync(command,[...args,'simulation/bridge.py'],{input:JSON.stringify({operation,body}),encoding:'utf8'});
 expect(run.status,run.stderr).toBe(0);return JSON.parse(run.stdout);
}
describe('existing board simulation contract',()=>{
 it('preserves joined footprints, circular terrain, attachments and platform elevation without mutation',()=>{
  const b=fixture(),before=JSON.stringify(b),input=simulationInput(b);
  expect(restoreSimulationBoard(JSON.parse(JSON.stringify(input)))).toEqual(b);
  expect(JSON.stringify(b)).toBe(before);
  const building=input.scene.terrain[1];expect(building.position).toEqual({x:6,y:8,z:5});
  expect(building.metadata.baseElevation).toBe(2);expect(building.metadata.parts).toHaveLength(2);
  expect(input.scene.terrain[2].metadata.shape).toBe('circle');
  expect(input.scene.terrain.find(e=>e.id==='door')?.metadata.source).toMatchObject({wallId:'wall'});
  expect(request('validate-board',{input}).data.counts).toEqual({structures:5,elements:3,markers:1});
 });
 it('loads the archived Phase 1 boards through the existing parser',()=>{
  for(const name of ['manual-board.json','audit-populated-board.json']){
   const b=JSON.parse(readFileSync('milestones/phase1-baseline/'+name,'utf8'));
   const input=simulationInput(b);expect(request('validate-board',{input}).ok).toBe(true);
   expect(restoreSimulationBoard(input)).toEqual(input.board);
  }
 });
 it('runs a generic check experiment through the board bridge',()=>{
  const body={input:simulationInput(fixture()),config:{trials:20,seed:42,phases:[{name:'Automatic success',spec:{dice:{mode:'sum',count:1,sides:6},target:{op:'>=',value:1}}}]}};
  expect(request('experiment',body).data.result.completed).toBe(20);
 });
 it('reproduces results, events and final state after a JSON save/load',()=>{
  const input=simulationInput(fixture()),m=defaultMechanic();m.count=3;m.modifier=-2;m.rerollOnes=true;m.explodeMax=true;
  const body={input,spec:mechanicSpec(m),seed:42};const a=request('check',body);
  expect(a.ok).toBe(true);expect(request('check',JSON.parse(JSON.stringify(body)))).toEqual(a);
  expect(a.data.final_state.score).toBe(a.data.result.score);
  expect(a.data.events[0].payload.result).toEqual(a.data.result);
 });
 it('rejects corrupt board snapshots and invalid mechanics instead of ignoring them',()=>{
  const input=simulationInput(fixture());input.scene.terrain.pop();
  expect(request('validate-board',{input}).ok).toBe(false);
  expect(request('check',{input:simulationInput(fixture()),spec:mechanicSpec(defaultMechanic()),seed:-1}).ok).toBe(false);
  const m=defaultMechanic();m.mode='count_successes';m.goal='<';expect(()=>mechanicSpec(m)).toThrow('at-least');
 });
 it('resolves sum, roll-under, opposed and success pools with hand-checkable results',()=>{
  const input=simulationInput(fixture());const m=defaultMechanic();m.sides=2;m.count=1;m.modifier=10;m.target=2;
  expect(request('check',{input,spec:mechanicSpec(m),seed:0}).data.result.success).toBe(true);
  m.goal='<';expect(request('check',{input,spec:mechanicSpec(m),seed:0}).data.result.success).toBe(false);
  m.goal='opposed';m.defenderSides=2;m.defenderCount=1;expect(request('check',{input,spec:mechanicSpec(m),seed:0}).data.result.success).toBe(true);
  m.mode='count_successes';m.goal='>=';m.count=5;m.poolThreshold=1;m.target=5;
  const result=request('check',{input,spec:mechanicSpec(m),seed:0}).data.result;expect(result.score).toBe(5);expect(result.success).toBe(true);
 });
});
