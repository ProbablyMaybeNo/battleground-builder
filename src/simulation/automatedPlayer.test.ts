import {referenceBattle} from './referenceBattles';
import {routeDestination} from './automatedRouting';
import {makeStructure} from '../domain/model';
import {previewMovement} from './movement';
import {describe,it,expect,vi} from 'vitest';
import {battleExample} from './battleExample';
import {defaultBattleRules,startBattle,executeBattleAction,validateBattleRuntime} from './battleRuntime';
import {defaultMilestoneConfiguration} from './milestoneDefinitions';
import {defaultPhase2Configuration,createPhase2Bundle,parsePhase2Bundle} from './phase2Completion';
import {automationUnsupported,automatedCandidates,automatedChoiceOwner,candidateError,stepAutomatedPlayer} from './automatedPlayer';
import {createAutomation,defaultPlayerPolicy} from './automationTypes';
import {openInterrupt} from './interrupts';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
const resolver:BattleCheckResolver=async r=>({schema:'nexus.check_run',version:1,engine:{name:'test',version:'1',source_hash:'test'},seed:r.seed,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:0,successes:0},result:{rolls:[6],kept:[6],score:6,success:true,margin:1,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});
function fixture(mode:BattleRuntime['rules']['turnMode']='team'){
  const setup=battleExample(),rules=defaultBattleRules(setup);
  setup.units[0].position={x:8,y:8,z:0};setup.units[2].position={x:16,y:2,z:0};setup.units[3].position={x:16,y:4,z:0};
  rules.turnMode=mode;if(mode==='initiative-unit'){rules.initiativeStatId='move';setup.units[0].stats.move=20;}rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);rules.phase2=defaultPhase2Configuration(setup);
  rules.phase2.objectives[0].interactionCheckId='hacking';rules.phase2.objectives[0].apCost=1;
  const r=startBattle(setup,rules,42);r.automation=createAutomation(r);for(const id of r.teamOrder)r.automation.teams[id]={...defaultPlayerPolicy(),checks:{morale:"hacking",rally:"hacking",retreatDistance:2}};return r;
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
  it('stops on human-adjudicated morale without declaring success',async()=>{const r=fixture();r.automation!.teams.cyan!.checks=undefined;r.milestone!.morale[r.setup.units[0].id].pendingCheck={triggerId:'damage:1',trigger:'damage'};const next=await stepAutomatedPlayer(r,resolver);expect(next.automation!.status).toBe('unsupported');expect(next.events).toEqual(r.events);});
  it('generates equipment, authored, spatial and objective options',()=>{const r=fixture();const types=new Set(automatedCandidates(r,defaultPlayerPolicy()).map(a=>a.type));for(const type of ['equipmentUse','equipmentReload','equipmentSwitch','authored','advancedMove','move','attack','objectiveInteract','forcedMove','recover','endTurn'])expect(types.has(type as any)).toBe(true);});
  it('uses stable interrupt identifiers for equal original actions',()=>{const r=fixture(),rule=r.milestone!.configuration.interrupts[0],original={id:'action:4',actorId:r.setup.units[0].id,tags:['move']},candidates=[{unitId:'enemy',teamId:'amber',tags:[],eligible:true,affordable:true}];expect(openInterrupt(rule,original,candidates)).toEqual(openInterrupt(rule,original,candidates));});
});

describe('automated decision bindings and routes',()=>{
  it('resolves an out-of-turn morale check through the shared engine exactly once',async()=>{
    const r=fixture(),id=r.setup.units[2].id;r.milestone!.morale[id].pendingCheck={triggerId:'hit',trigger:'damage'};
    expect(automatedChoiceOwner(r)).toBe('amber');const roll=vi.fn(resolver),next=await stepAutomatedPlayer(r,roll);
    expect(next.automation!.status).toBe('running');expect(next.milestone!.morale[id].pendingCheck).toBeNull();expect(next.checkIndex).toBe(1);expect(roll).toHaveBeenCalledOnce();
    const manual=await executeBattleAction(r,next.automation!.history.at(-1)!.action!,resolver);expect(next.events).toEqual(manual.events);expect(next.milestone).toEqual(manual.milestone);
  });
  it('fails morale, moves a required retreat, then checks rally without manual outcomes',async()=>{
    let r=fixture(),id=r.setup.units[0].id;r.milestone!.morale[id].pendingCheck={triggerId:'hit',trigger:'damage'};
    r=await stepAutomatedPlayer(r,async q=>{const result=await resolver(q);result.result.success=false;return result;});expect(r.milestone!.morale[id].retreatPending).toBe(true);
    const before=r.setup.units[0].position;r=await stepAutomatedPlayer(r,resolver);expect(r.automation!.history.at(-1)!.action!.type).toBe('retreatMove');expect(r.setup.units[0].position).not.toEqual(before);expect(r.milestone!.morale[id].retreatPending).toBe(false);
    r=await executeBattleAction(r,{type:'decisionCheck',actorId:id,kind:'rally',mechanicId:'hacking'},resolver);expect(r.milestone!.morale[id].condition).toBe('steady');
  });
  it('resolves all bound sequence steps with deterministic dice and rejects partial bindings up front',async()=>{
    let r=fixture(),id=r.setup.units[0].id;const seq=r.milestone!.configuration.sequences[0];
    r.automation!.teams.cyan!.checks!.sequences={[`${seq.id}/${seq.steps[0].id}`]:'hacking'};expect(automationUnsupported(r).join(' ')).toMatch(/all steps/);
    r.automation!.teams.cyan!.checks!.sequences=Object.fromEntries(seq.steps.map(s=>[`${seq.id}/${s.id}`,'hacking']));
    r=await executeBattleAction(r,{type:'sequenceStart',actorId:id,targetId:r.setup.units[2].id,sequenceId:seq.id},resolver);
    for(let i=0;i<3&&r.milestone!.sequence!.status==='pending';i++)r=await stepAutomatedPlayer(r,resolver);
    expect(r.milestone!.sequence!.status).toBe('complete');expect(r.checkIndex).toBe(2);expect(r.automation!.history.every(h=>h.action!.type==='decisionCheck')).toBe(true);
  });
  it('selects a legal detour around a blocking wall deterministically',()=>{
    const r=fixture();r.setup.units[0].position={x:3,y:8,z:0};r.setup.board.structures=[makeStructure(r.setup.board,'wall',{x:5,y:5,w:1,d:6})];
    const id=r.setup.units[0].id,dest=routeDestination(r,id);expect(dest).not.toBeNull();expect(routeDestination(structuredClone(r),id)).toEqual(dest);
    expect(previewMovement(r.setup,{...r.setup.spatial!,budget:r.rules.moveAllowance},id,dest!).legal).toBe(true);
    expect(Math.abs(dest!.y-8)).toBeGreaterThan(2);
  });
  it('reports an immobile no-progress battle as stalled, with no winner',async()=>{
    const setup=battleExample(),r=startBattle(setup,{...defaultBattleRules(setup),rangedRange:0,meleeRange:0,objectiveId:null},42);r.automation=createAutomation(r);
    for(const id of r.teamOrder)r.automation.teams[id]={...defaultPlayerPolicy(),movement:'hold',aggression:0};
    let next=r;for(let i=0;i<10&&next.automation!.status!=='stalled';i++)next=await stepAutomatedPlayer(next,resolver);
    expect(next.automation!.status).toBe('stalled');expect(next.winner).toBeNull();
  });
});

describe('complete reference-system automation',()=>{
 // A time limit, not a performance bar: summed-roll-over is CPU-bound and takes
 // 50-70 s on a CI runner (70.4 s on the latest run), so 60 s failed intermittently.
 it.each(['summed-roll-over','success-pool','opposed-roll-under'] as const)('finishes %s with its authored victory rules',async kind=>{
   let r=referenceBattle(kind);r.automation=createAutomation(r);r.automation.maxSteps=300;
   for(const id of r.teamOrder)r.automation.teams[id]={...defaultPlayerPolicy(),checks:{morale:'hacking',rally:'hacking',retreatDistance:2}};
   for(let n=0;n<300&&!['finished','stalled','capped','unsupported','failed'].includes(r.automation!.status);n++){r=await stepAutomatedPlayer(r,resolver);}
   expect(r.automation!.status,r.automation!.message).toBe('finished');expect(r.status).toBe('finished');
 },120000);
});

it('resolves every shared area target even when consecutive decisions draw no new dice',async()=>{
 let r=fixture();const actorId=r.setup.units[0].id,targets=r.setup.units.slice(1).map(u=>u.id);r.milestone!.configuration.areas['suppressive-fire'].checks='shared';r.milestone!.areaActionId='suppressive-fire';
 r.milestone!.pendingArea={actionId:'area:regression',actorId,targetIds:targets,index:0,costPaid:true,sharedCheck:true,multipliers:Object.fromEntries(targets.map(id=>[id,1])),outcomes:[]};
 for(let i=0;i<targets.length;i++)r=await stepAutomatedPlayer(r,resolver);
 expect(r.milestone!.pendingArea).toBeNull();expect(r.checkIndex).toBe(0);expect(r.automation!.steps).toBe(3);expect(r.automation!.status).toBe('running');
});

it('uses access-link costs when choosing an elevated route',()=>{
 const r=fixture();delete r.phase2;r.rules.objectiveId=null;r.setup.units[0].position={x:1,y:1,z:0};r.setup.units[1].position={x:2,y:1,z:0};r.setup.units[2].position={x:8,y:8,z:3};r.setup.units[3].position={x:9,y:8,z:3};
 const building=makeStructure(r.setup.board,'building',{x:5,y:5,w:6,d:6});building.floors=2;building.height=6;r.setup.board.structures=[building];r.setup.spatial!.links=[{id:'stairs',name:'Stairs',from:{x:1,y:1,z:0},to:{x:6,y:8,z:3},cost:2,enabled:true}];r.rules.moveAllowance=4;
 const dest=routeDestination(r,r.setup.units[0].id);expect(dest?.z).toBe(3);expect(previewMovement(r.setup,{...r.setup.spatial!,budget:4},r.setup.units[0].id,dest!).legal).toBe(true);
 const blocked=structuredClone(r);blocked.rules.moveAllowance=1;expect(routeDestination(blocked,r.setup.units[0].id)).toBeNull();
});
it('automates mandatory interrupt responders and resumes the original command',async()=>{
 let r=fixture(),actorId=r.setup.units[0].id;r.milestone!.configuration.interrupts.forEach(i=>{i.optional=false;});
 r=await executeBattleAction(r,{type:'authored',actorId,actionId:'suppressive-fire',targetId:r.setup.units[2].id},resolver);
 expect(r.milestone!.pendingInterrupt).toBeTruthy();r.automation!.teams.amber!.reactions='pass';
 const old=structuredClone(r);for(let i=0;i<4&&r.milestone!.pendingInterrupt;i++)r=await stepAutomatedPlayer(r,resolver);
 expect(r.milestone!.pendingInterrupt).toBeNull();expect(r.automation!.history.some(h=>h.action?.type==='interruptChoice'&&h.action.choice==='react')).toBe(true);
 let manual=old;for(const h of r.automation!.history)manual=await executeBattleAction(manual,h.action!,resolver);expect(r.events).toEqual(manual.events);
});

it('honors designer action priorities rather than always selecting the default objective',async()=>{const r=fixture();r.automation!.teams.cyan!.priorities={objectiveInteract:-1000,attack:500};const next=await stepAutomatedPlayer(r,resolver);expect(next.automation!.history.at(-1)!.action!.type).toBe('attack');expect(next.automation!.history.at(-1)!.reason).toContain('priority 500');});
