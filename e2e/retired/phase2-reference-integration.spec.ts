import {battleInput} from './panels';
import {test,expect} from '@playwright/test';
for(const kind of ['summed-roll-over','success-pool','opposed-roll-under'] as const)test(`reference ${kind} resolves real Python checks and portable manual commands`,async({page},info)=>{
 await page.goto('/');const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const runtime=await page.evaluate(async kind=>{
 const {referenceBattle}=await import('/src/simulation/referenceBattles.ts');
 const {executeBattleAction}=await import('/src/simulation/battleRuntime.ts');
 const {activationCandidates}=await import('/src/simulation/battleActivations.ts');
 const {createPhase2Bundle,parsePhase2Bundle}=await import('/src/simulation/phase2Completion.ts');
 const {resolveBattleCheck}=await import('/src/simulation/battleCheck.ts');
 let r=referenceBattle(kind);const resolver=resolveBattleCheck;const saved=(r)=>parsePhase2Bundle(JSON.stringify(createPhase2Bundle(r.setup,r.phase2!.configuration,r))).runtime!;const actor=r.setup.units[0].id;
 const act=async(action:any)=>{r=await executeBattleAction(r,action,resolver);r=saved(r);};
 const nextActivation=async()=>{if(r.rules.turnMode==='team')return;const candidates=activationCandidates(r);await act({type:'activate',actorId:candidates[0]});};
 for(let i=0;i<8&&r.teamOrder[r.turnIndex]!=='cyan';i++){await nextActivation();await act({type:'endTurn'});}
 await act({type:'reserveDeploy',unitId:r.setup.units[1].id,zoneId:'entry',position:{x:2,y:2,z:0}});
 if(r.rules.turnMode!=='team')await act({type:'activate',actorId:actor});
 await act({type:'hack',actorId:actor,terrainId:'demo-terminal',manualRolls:kind==='summed-roll-over'?[6,6]:kind==='success-pool'?[6,6,6,6,6]:[1]});if(!r.setup.spatial!.states['demo-door'].open)throw Error('Reference hack did not open door');
 await act({type:'move',actorId:actor,destination:{x:6,y:7,z:0}});
 await act({type:'advancedMove',actorId:actor,ruleId:'jump',destination:{x:9,y:7,z:0},manualRolls:kind==='summed-roll-over'?[6,6]:kind==='success-pool'?[6,6,6,6,6]:[6,1]});
 for(let i=0;i<20&&r.milestone!.pendingInterrupt;i++){const window=r.milestone!.pendingInterrupt;await act({type:'interruptChoice',actorId:window.responders[window.index],choice:'pass'});}
 if(r.setup.units[0].stats.health!==2)throw Error('Reference hazard was not applied');
 if(kind!=='summed-roll-over'){
  await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'pickup'});
  if(r.phase2!.pendingObjective)await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'pickup',manualRolls:[6,6,6,6,6]});
  await act({type:'move',actorId:actor,destination:{x:9,y:4,z:0}});
  await act({type:'move',actorId:actor,destination:{x:3,y:4,z:0}});
  await act({type:'move',actorId:actor,destination:{x:3,y:7,z:0}});
  await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'deliver',manualRolls:kind==='success-pool'?[6,6,6,6,6]:undefined});
 }else{
  await act({type:'objectiveInteract',actorId:actor,objectiveId:'demo-objective',operation:'hold'});
  for(let i=0;i<8&&r.status==='playing';i++){if(r.rules.turnMode!=='team'&&!r.activation?.unitIds.length)await nextActivation();await act({type:'endTurn'});}
 }

 return r;
 },kind);
 expect(runtime.status).toBe('finished');expect(runtime.winner).toBe('cyan');expect(runtime.phase2.reserves[runtime.setup.units[1].id].arrived).toBe(true);
 await page.getByRole('tab',{name:'Battle',exact:true}).click();await (await battleInput(page,'Import battle')).setInputFiles({name:'reference-result.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(runtime))});
 await expect(page.getByRole('region',{name:'Scenario, terrain and objectives'})).toContainText('cyan wins');await page.screenshot({path:info.outputPath('reference-result.png')});expect(errors).toEqual([]);
});
