import {it,expect} from 'vitest';
import {executeBattleAction} from './battleRuntime';
import {createSimulationBatch,advanceSimulationRun} from './simulationRuns';
import {openReplay,replayState,applyPatches,recordFrame,type ReplayFrame} from './runReplay';

import {source,check} from '../testing/runFixtures';
it('replays every intermediate and final state without dice calls, including reversed seeks',async()=>{
  let run=createSimulationBatch(source(),{name:'Replay',seeds:[42],concurrency:1,delayMs:0,maxTimeMs:120000}).runs[0],manual=structuredClone(run.initial);
  const initial=structuredClone(run.initial),frames:ReplayFrame[]=[],states=[replayState(initial)];
  for(let i=0;i<30&&run.status!=='finished';i++){const next=await advanceSimulationRun(run,check);if(next.decision){manual=await executeBattleAction(manual,next.decision.action!,check);expect(replayState(next.record.checkpoint)).toEqual(replayState(manual));frames.push(next.frame!);states.push(replayState(next.record.checkpoint));}run=next.record;}
  expect(run.status).toBe('finished');const session=await openReplay(initial,run.checkpoint,frames,frames.length);
  for(const step of [frames.length,0,1,frames.length-1,2,0,frames.length])expect(session.seek(step)).toEqual(states[step]);
  const mutated=session.seek(0);mutated.scores.cyan=999;expect(session.seek(0)).toEqual(states[0]);
  expect(()=>session.seek(-1)).toThrow();
  await expect(openReplay(initial,run.checkpoint,frames.slice(1),frames.length)).rejects.toThrow(/incomplete/);
  const corrupt=structuredClone(frames);corrupt[0].after='tampered';await expect(openReplay(initial,run.checkpoint,corrupt,frames.length)).rejects.toThrow(/state check|corrupt/);
  await expect(openReplay(initial,run.checkpoint,[...frames].reverse(),frames.length)).rejects.toThrow(/order|corrupt/);
  const explanation=structuredClone(frames);explanation[0].decision.reason='Invented reason';await expect(openReplay(initial,run.checkpoint,explanation,frames.length)).rejects.toThrow(/metadata/);
  const wrong=structuredClone(run.checkpoint);wrong.scores.cyan++;await expect(openReplay(initial,wrong,frames,frames.length)).rejects.toThrow(/final/);
});
it('rejects unsafe paths and sparse array writes without changing the source',()=>{
  const runtime=source(),saved=structuredClone(runtime);
  for(const path of [['__proto__','polluted'],['setup','units','9999'],['missing','field']])expect(()=>applyPatches(runtime,[{path,value:1}])).toThrow();
  expect(runtime).toEqual(saved);expect(Object.hasOwn({},'polluted')).toBe(false);
});
it('opens a saved interruption and ignores runner pause metadata',async()=>{
  const run=createSimulationBatch(source(),{name:'Interrupted',seeds:[42],concurrency:1,delayMs:0,maxTimeMs:120000}).runs[0],next=await advanceSimulationRun(run,check);
  next.record.checkpoint.automation!.status='paused';next.record.checkpoint.automation!.message='Reopened';
  const replay=await openReplay(run.initial,next.record.checkpoint,[next.frame!],1);expect(replay.seek(1)).toEqual(replayState(next.record.checkpoint));
});

it('preserves frame checksums across JSON export when optional properties are undefined',async()=>{
 const initial=source(),after=structuredClone(initial);after.scores.cyan=1;
 const frame=await recordFrame(initial,after,{step:0,teamId:'cyan',policy:initial.automation!.teams.cyan!,action:{type:'attack',actorId:initial.setup.units[0].id,targetId:initial.setup.units[2].id,mode:'ranged',weaponId:undefined},seed:42,checkIndex:0,reason:'Recorded result',rejected:[]},[]);
 const session=await openReplay(initial,after,JSON.parse(JSON.stringify([frame])),1);expect(session.seek(1).scores.cyan).toBe(1);
});
