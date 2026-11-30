import {describe,it,expect} from 'vitest';
import {spawnSync} from 'node:child_process';
import {pythonCommand} from '../../server/simulationRuntime.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {emptyBoard} from '../domain/model';
import {simulationInput} from './boardAdapter';
import {defaultMechanic,mechanicSpec} from './mechanics';
function request(operation:string,body:unknown){const {command,args}=pythonCommand();const process=spawnSync(command,[...args,'simulation/bridge.py'],{input:JSON.stringify({operation,body}),encoding:'utf8'});expect(process.status,process.stderr).toBe(0);return JSON.parse(process.stdout);}
const input=simulationInput(emptyBoard());
describe('Batch 2 bridge acceptance',()=>{
 it('preserves the legacy engine hash and numeric command',()=>{
  const spec=mechanicSpec(defaultMechanic());const response=request('check',{input,spec,seed:42});expect(response.ok).toBe(true);
  expect(response.data.engine.source_hash).toBe(createHash('sha256').update(readFileSync('simulation/vendor/sim_core/resolution.py')).digest('hex'));
  expect(response.data.commands[0].spec).toEqual(spec);
 });
 it('resolves critical rules and expiry with an immutable, repeatable sandbox',()=>{
  const mechanic=defaultMechanic();mechanic.count=3;mechanic.advanced={faces:[6,6],selection:{mode:'keep_highest',count:2},critical:{basis:'natural',op:'==',value:6},rules:[{id:'hit',name:'Critical hit',trigger:'critical',priority:0,stacking:'stack',conditions:[],costs:[{target:'actor',key:'ap',amount:1}],effects:[{target:'target',operation:'add',key:'hp',value:-2,duration:null},{target:'target',operation:'status',key:'Marked',value:1,duration:2}]}]};
  const sandboxState={actor:{ap:2},target:{hp:6}},spec=mechanicSpec(mechanic),body={input,spec,seed:42,sandboxState,elapsedTicks:1};
  const first=request('check',body);expect(first.ok,first.error).toBe(true);const audit=first.data.result.audit.advanced;
  expect(first.data.result.score).toBe(12);expect(audit.critical).toBe(true);expect(audit.stateAfter).toEqual({actor:{ap:1},target:{hp:4}});expect(audit.statuses.target.Marked).toEqual({stacks:1,remaining:1});expect(sandboxState).toEqual({actor:{ap:2},target:{hp:6}});
  const command=first.data.commands[0];const repeated=request('check',{input,...command,seed:42,expectedEngineHash:first.data.engine.source_hash});expect(repeated.ok,repeated.error).toBe(true);expect(repeated.data.result).toEqual(first.data.result);expect(repeated.data.events).toEqual(first.data.events);
 });
 it('reports a recursive face-effect limit instead of returning a partial result',()=>{
  const mechanic=defaultMechanic();mechanic.advanced={faces:[6,6],explode:{op:'==',value:6,limit:2}};
  const response=request('check',{input,spec:mechanicSpec(mechanic),seed:1});expect(response.ok).toBe(false);expect(response.error).toMatch(/limit/i);
 });
 it('reconciles sampled distributions with known dice reference probabilities',()=>{
  for(const [mode,count,target,threshold,probability] of [['sum',2,7,4,21/36],['count_successes',2,1,4,.75],['sum',1,3,4,.5]] as const){
   const m=defaultMechanic();m.mode=mode;m.count=count;m.target=target;m.poolThreshold=threshold;if(count===1)m.goal='<=';
   const body={input,spec:mechanicSpec(m),seed:42,trials:1000};const response=request('distribution',body);expect(response.ok,response.error).toBe(true);
   expect(response.data.trials).toBe(1000);expect(Math.abs(response.data.successRate-probability)).toBeLessThan(.06);expect(Object.values(response.data.histogram).reduce<number>((sum,n)=>sum+Number(n),0)).toBe(1000);
   expect(request('distribution',body).data).toEqual(response.data);
  }
 });
});
