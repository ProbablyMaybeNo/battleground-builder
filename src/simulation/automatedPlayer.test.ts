import {describe,it,expect,vi} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules,startBattle,executeBattleAction,validateBattleRuntime} from './battleRuntime';
import {defaultMilestoneConfiguration} from './milestoneDefinitions';
import {defaultPhase2Configuration,createPhase2Bundle,parsePhase2Bundle} from './phase2Completion';
import {automatedCandidates,automatedChoiceOwner,candidateError,stepAutomatedPlayer} from './automatedPlayer';
import {createAutomation,defaultPlayerPolicy} from './automationTypes';
import {openInterrupt} from './interrupts';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
const resolver:BattleCheckResolver=async r=>({schema:'nexus.check_run',version:1,engine:{name:'test',version:'1',source_hash:'test'},seed:r.seed,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:0,successes:0},result:{rolls:[6],kept:[6],score:6,success:true,margin:1,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});
function fixture(mode:BattleRuntime['rules']['turnMode']='team'){
  const setup=battleExample(),rules=defaultBattleRules(setup);
  setup.units[0].position={x:8,y:8,z:0};setup.units[2].position={x:16,y:2,z:0};setup.units[3].position={x:16,y:4,z:0};
  rules.turnMode=mode;if(mode==='initiative-unit'){rules.initiativeStatId='move';setup.units[0].stats.move=20;}rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);rules.phase2=defaultPhase2Configuration(setup);
  rules.phase2.objectives[0].interactionCheckId='hacking';rules.phase2.objectives[0].apCost=1;
  const r=startBattle(setup,rules,42);r.automation=createAutomation(r);for(const id of r.teamOrder)r.automation.teams[id]=defaultPlayerPolicy();return r;
}
describe('automated player',()=>{
  it.each(['team','alternating-unit','alternating-squad','initiative-unit'] as const)('completes a checked objective through manual commands in %s mode',async mode=>{
    let r=fixture(mode);const original=structuredClone(r),run=vi.fn(resolver);
    for(let n=0;n<8&&r.status!=='finished';n++)r=await stepAutomatedPlayer(r,run);
    expect(r.status).toBe('finished');expect(r.winner).toBe('cyan');expect(run).toHaveBeenCalledTimes(1);
    expect(r.actions[r.setup.units[0].id]).toBe(1);expect(r.checkIndex).toBe(1);
    let manual=original;
    for(const h of r.automation!.history)manual=await executeBattleAction(manual,h.action!,resolver);
    const {automation:_,...autoState}=r;const {automation:__,...manualState}=manual;expect(autoState).toEqual(manualState);
  });
  it('does not draw dice while considering checked candidates or mutate input',async()=>{
    const r=fixture(),copy=structuredClone(r),id=r.setup.units[0].id;
    expect(await candidateError(r,{type:'objectiveInteract',actorId:id,objectiveId:'demo-objective',operation:'capture',resolveCheck:true})).toBeNull();
    expect(await candidateError(r,{type:'move',actorId:id,destination:{x:-1,y:0,z:0}})).toBeTruthy();expect(r).toEqual(copy);
  });
  it('reproduces decisions and resumes a portable pending check',async()=>{
    const r=fixture();const first=await stepAutomatedPlayer(r,resolver);expect(first.phase2!.pendingObjective).toBeTruthy();
    const saved=parsePhase2Bundle(JSON.stringify(createPhase2Bundle(first.setup,first.phase2!.configuration,first))).runtime!;
    expect(await stepAutomatedPlayer(saved,resolver)).toEqual(await stepAutomatedPlayer(first,resolver));
    expect(await stepAutomatedPlayer(r,resolver)).toEqual(first);
  });
  it('waits for a human owner without changing battle events',async()=>{
    const r=fixture();r.automation!.teams.cyan=null;const next=await stepAutomatedPlayer(r,resolver);expect(next.automation!.status).toBe('waiting');expect(next.events).toEqual(r.events);
  });
  it('uses the reaction owner rather than the active turn',async()=>{
    let r=fixture();r.rules.reactions={afterMove:true,afterAttack:true,perUnitPerRound:1};r.reactionsUsed=Object.fromEntries(r.setup.units.map(u=>[u.id,0]));
    r.reaction={triggerActorId:r.setup.units[0].id,trigger:'move',eligible:[r.setup.units[2].id],index:0};
    expect(automatedChoiceOwner(r)).toBe('amber');r.automation!.teams.amber!.reactions='pass';
    r=await stepAutomatedPlayer(r,resolver);expect(r.automation!.history.at(-1)!.action!.type).toBe('passReaction');expect(r.reaction).toBeUndefined();
  });
  it('retains state and reports resolver failure without a fabricated outcome',async()=>{
    const pending=await stepAutomatedPlayer(fixture(),resolver);const next=await stepAutomatedPlayer(pending,async()=>{throw Error('offline');});
    expect(next.automation!.status).toBe('failed');expect(next.events).toEqual(pending.events);expect(next.phase2!.pendingObjective).toEqual(pending.phase2!.pendingObjective);expect(next.checkIndex).toBe(0);
  });
  it('caps execution separately from victory',async()=>{const r=fixture();r.automation!.maxSteps=1;const next=await stepAutomatedPlayer(await stepAutomatedPlayer(r,resolver),resolver);expect(next.automation!.status).toBe('capped');expect(next.status).toBe('playing');expect(next.winner).toBeNull();});
  it('rejects invalid persisted policies and limits',()=>{const r=fixture();r.automation!.teams.cyan!.objectives=NaN;expect(()=>validateBattleRuntime(r)).toThrow(/policy/);r.automation!.teams.cyan=defaultPlayerPolicy();r.automation!.delayMs=-1;expect(()=>validateBattleRuntime(r)).toThrow(/limits/);});
  it('stops on human-adjudicated morale without declaring success',async()=>{const r=fixture();r.milestone!.morale[r.setup.units[0].id].pendingCheck={triggerId:'damage:1',trigger:'damage'};const next=await stepAutomatedPlayer(r,resolver);expect(next.automation!.status).toBe('unsupported');expect(next.events).toEqual(r.events);});
  it('generates equipment, authored, spatial and objective options',()=>{const r=fixture();const types=new Set(automatedCandidates(r,defaultPlayerPolicy()).map(a=>a.type));for(const type of ['equipmentUse','equipmentReload','equipmentSwitch','authored','advancedMove','move','attack','objectiveInteract','forcedMove','recover','endTurn'])expect(types.has(type as any)).toBe(true);});
  it('uses stable interrupt identifiers for equal original actions',()=>{const r=fixture(),rule=r.milestone!.configuration.interrupts[0],original={id:'action:4',actorId:r.setup.units[0].id,tags:['move']},candidates=[{unitId:'enemy',teamId:'amber',tags:[],eligible:true,affordable:true}];expect(openInterrupt(rule,original,candidates)).toEqual(openInterrupt(rule,original,candidates));});
});
