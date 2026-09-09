import {describe,it,expect} from 'vitest';
import {battleExample} from './battleExample';
import {startBattle,defaultBattleRules,executeBattleAction,validateBattleRuntime} from './battleRuntime';
import type {BattleCheckResolver,BattleRuntime} from './battleRuntimeTypes';
import type {CheckRun} from './mechanics';
import {setupFromTeams} from './deployment';
import {makeStructure} from '../domain/model';

const resolve:BattleCheckResolver=async r=>({schema:'nexus.check_run',version:1,seed:r.seed,manual:r.manualRolls,result:{rolls:r.manualRolls??[6],kept:[6],score:6,success:true,margin:2,audit:{}}} as CheckRun);
function fixture(){const setup=battleExample(),rules=defaultBattleRules(setup);rules.healthStatId='health';rules.armorStatId='armor';rules.movementStatId='move';rules.objectiveId='demo-objective';rules.objectivePoints=3;rules.roundLimit=5;return startBattle(setup,rules,42);}
function actor(r:BattleRuntime){return r.setup.units.find(u=>u.teamId===r.teamOrder[r.turnIndex])!;}
function enemy(r:BattleRuntime){return r.setup.units.find(u=>u.teamId!==r.teamOrder[r.turnIndex])!;}
describe('complete battle acceptance',()=>{
 it('applies authored set effects before base damage and dangerous terrain once per move',async()=>{
  const r=fixture(),a=actor(r),t=enemy(r);r.rules.damage=1;
  const setHealth:BattleCheckResolver=async q=>{const check=await resolve(q);check.result.audit.advanced={stateBefore:{actor:{...a.stats},target:{...t.stats}},stateAfter:{actor:{...a.stats},target:{...t.stats,health:5}},statuses:{actor:{},target:{}}};return check;};
  const attack=await executeBattleAction(r,{type:'attack',actorId:a.id,targetId:t.id,mode:'ranged'},setHealth);expect(attack.setup.units.find(u=>u.id===t.id)?.stats.health).toBe(4);
  r.setup.board.structures.push(makeStructure(r.setup.board,'woods',{x:2,y:3,w:2,d:2}));r.setup.spatial!.profiles.woods.dangerous=true;a.position={x:3,y:2,z:0};r.rules.dangerousDamage=1;
  const moved=await executeBattleAction(r,{type:'move',actorId:a.id,destination:{x:3,y:5,z:0}},resolve);expect(moved.setup.units.find(u=>u.id===a.id)?.stats.health).toBe(2);expect(moved.actions[a.id]).toBe(1);
 });
 it('uses equipped ranged and melee checks, range modifiers and finite ammunition',async()=>{
  const source=battleExample(),rules=defaultBattleRules(source);source.content.equipment=[{id:'rifle',name:'Rifle',kind:'weapon',slot:'',slotCost:0,cost:0,requiredTags:[],statModifiers:{},notes:'',weapon:{check:rules.attack,rangeBands:[{name:'Near',min:0,max:8,modifier:2}],damage:1,penetration:0,ammunition:1,targetShape:'single',areaSize:0}}];source.content.profiles[0].loadout=[{equipmentId:'rifle',quantity:1}];const setup=setupFromTeams(source.board,source.content,source.teamIds);setup.units.forEach((u,i)=>u.position=source.units[i].position);setup.spatial=source.spatial;const r=startBattle(setup,rules,42),a=actor(r),t=enemy(r);let modifier:number|undefined;
  const capture:BattleCheckResolver=async q=>{modifier=q.mechanic.modifier;return resolve(q);};
  const next=await executeBattleAction(r,{type:'attack',actorId:a.id,targetId:t.id,mode:'ranged',weaponId:'rifle'},capture);expect(modifier).toBe(2);expect(next.ammunition[`${a.id}:rifle`]).toBe(0);await expect(executeBattleAction(next,{type:'attack',actorId:a.id,targetId:t.id,mode:'ranged',weaponId:'rifle'},capture)).rejects.toThrow(/ammunition/);
  t.position={x:6.5,y:7,z:0};const melee=await executeBattleAction(r,{type:'attack',actorId:a.id,targetId:t.id,mode:'melee',weaponId:'rifle'},capture);expect(melee.setup.units.find(u=>u.id===t.id)?.stats.health).toBe(2);
 });
 it('pays for terrain damage and prevents destruction of an occupied supporting floor',async()=>{
  const r=fixture(),a=actor(r);a.position={x:13,y:10,z:0};
  const next=await executeBattleAction(r,{type:'demolish',actorId:a.id,terrainId:'demo-door'},resolve);expect(next.setup.spatial?.states['demo-door'].destroyed).toBe(true);expect(next.actions[a.id]).toBe(1);expect(next.setup.board).toEqual(r.setup.board);
  const hab=r.setup.board.structures[0];a.position={x:13,y:13,z:3};r.rules.damage=100;r.rules.interactionRange=4;
  await expect(executeBattleAction(r,{type:'demolish',actorId:a.id,terrainId:hab.id},resolve)).rejects.toThrow(/supporting/);
 });
 it('resolves custom default attacks, pays actions, applies armor/penetration, and eliminates independently',async()=>{
  const r=fixture(),a=actor(r),t=enemy(r);r.rules.damage=4;r.rules.penetration=1;t.stats.armor=2;
  const before=structuredClone(r);const next=await executeBattleAction(r,{type:'attack',actorId:a.id,targetId:t.id,mode:'ranged',manualRolls:[6]},resolve);
  expect(next.actions[a.id]).toBe(1);expect(next.setup.units.find(u=>u.id===t.id)?.stats.health).toBe(0);expect(next.eliminated).toContain(t.id);expect(next.setup.units.find(u=>u.id===t.id)?.position).toBeNull();expect(r).toEqual(before);expect(next.setup.board).toEqual(r.setup.board);expect(next.events.at(-1)?.check?.manual).toEqual([6]);expect(validateBattleRuntime(JSON.parse(JSON.stringify(next)))).toEqual(next);
 });
 it('failed hacking consumes the attempt while invalid actions and service failures remain atomic',async()=>{
  const r=fixture(),a=actor(r);a.position={x:5,y:7,z:0};const other=r.setup.units.find(u=>u.id!==a.id&&u.position?.x===5&&u.position?.y===7);if(other)other.position={x:13,y:7,z:0};
  const failed:BattleCheckResolver=async req=>{const c=await resolve(req);c.result.success=false;return c;};
  const next=await executeBattleAction(r,{type:'hack',actorId:a.id,terrainId:'demo-terminal'},failed);expect(next.actions[a.id]).toBe(1);expect(next.events.at(-1)?.check?.result.success).toBe(false);expect(next.setup.spatial?.states['demo-terminal']?.used).not.toBe(true);
  const before=structuredClone(r);await expect(executeBattleAction(r,{type:'attack',actorId:a.id,targetId:enemy(r).id,mode:'ranged'},async()=>{throw Error('Offline');})).rejects.toThrow('Offline');expect(r).toEqual(before);
 });
 it('uses movement stats and rejects opponent actions or moves beyond allowance',async()=>{
  const r=fixture(),a=actor(r);a.stats.move=1;const p=a.position!;
  await expect(executeBattleAction(r,{type:'move',actorId:a.id,destination:{...p,y:p.y+3}},resolve)).rejects.toThrow();
  await expect(executeBattleAction(r,{type:'move',actorId:enemy(r).id,destination:{x:9,y:5,z:0}},resolve)).rejects.toThrow(/turn/i);
  const next=await executeBattleAction(r,{type:'move',actorId:a.id,destination:{...p,y:p.y-.5}},resolve);expect(next.actions[a.id]).toBe(1);
 });
 it('scores one point per team turn and reaches a legitimate objective victory',async()=>{
  let r=fixture();const a=actor(r),winningTeam=a.teamId;a.position={x:9,y:9,z:0};
  r.setup.units.filter(u=>u.teamId!==a.teamId).forEach((u,i)=>{u.position={x:15,y:2+i*2,z:0};});
  r=await executeBattleAction(r,{type:'capture',actorId:a.id},resolve);expect(r.scores[a.teamId]).toBe(1);expect(r.status).toBe('playing');
  await expect(executeBattleAction(r,{type:'capture',actorId:a.id},resolve)).rejects.toThrow();
  for(let n=0;n<2;n++){r=await executeBattleAction(r,{type:'endTurn'},resolve);r=await executeBattleAction(r,{type:'endTurn'},resolve);r=await executeBattleAction(r,{type:'capture',actorId:a.id},resolve);}
  expect(r.status).toBe('finished');expect(r.winner).toBe(winningTeam);await expect(executeBattleAction(r,{type:'endTurn'},resolve)).rejects.toThrow();
 });
 it('rejects corrupted imports and preserves paused state',()=>{
  const r=fixture();r.status='paused';expect(validateBattleRuntime(JSON.parse(JSON.stringify(r))).status).toBe('paused');
  for(const patch of [{turnIndex:99},{checkIndex:-1},{rules:{...r.rules,damage:-1}},{rules:{...r.rules,healthStatId:'missing'}},{capturedThisTurn:'no'},{eliminated:['missing']}])expect(()=>validateBattleRuntime({...r,...patch})).toThrow();
 });
});
