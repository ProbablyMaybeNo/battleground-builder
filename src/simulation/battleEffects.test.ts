import {describe,it,expect} from 'vitest';
import {applyBattleCheckEffects,advanceBattleStatuses} from './battleEffects';
import type {BattleRuntime} from './battleRuntimeTypes';
import type {CheckRun} from './mechanics';

const runtime=():BattleRuntime=>({schema:'nexus.battle',version:1,id:'r',setup:{units:[
 {id:'a',teamId:'red',stats:{hp:5},profileSnapshot:{},profileId:'p'} as never,
 {id:'b',teamId:'blue',stats:{hp:5},profileSnapshot:{},profileId:'p'} as never] ,content:{stats:[{id:'hp',name:'Health',min:0,max:10}]} as never} as never,rules:{healthStatId:'hp'} as never,seed:1,checkIndex:0,round:1,teamOrder:['red','blue'],turnIndex:0,actions:{},scores:{},eliminated:[],ammunition:{},objectiveOwner:null,capturedThisTurn:false,status:'playing',winner:null,events:[]});
const check=(stateAfter:unknown,statuses?:unknown):CheckRun=>({schema:'nexus.check_run',version:1,engine:{name:'x',version:'1',source_hash:'x'},seed:1,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:0,successes:0},board_hash:'',board_counts:{structures:0,elements:0,markers:0},result:{rolls:[1],kept:[1],score:1,success:true,margin:0,audit:{advanced:{stateBefore:{actor:{hp:5},target:{hp:5}},stateAfter, ...(statuses===undefined?{}:{statuses})}}}});

describe('battle effects',()=>{
 it('applies bounded numeric outcomes and persists statuses atomically',()=>{const next=applyBattleCheckEffects(runtime(),check({actor:{hp:0},target:{hp:5}},{actor:{stunned:{stacks:1,remaining:2}}}),'a','b');expect(next.setup.units[0].stats.hp).toBe(0);expect(next.eliminated).toEqual(['a']);expect(next.statuses?.a.stunned).toEqual({value:1,remaining:2});});
 it('rejects unknown or out of bounds outcomes without mutating input',()=>{const base=runtime();expect(()=>applyBattleCheckEffects(base,check({actor:{hp:11},target:{hp:5}}),'a','b')).toThrow(/bounds/);expect(base.setup.units[0].stats.hp).toBe(5);});
 it('expires only statuses owned by the ending team',()=>{let base=runtime();base.statuses={a:{one:{value:1,remaining:1},two:{value:1,remaining:3}},b:{one:{value:1,remaining:2}}};const next=advanceBattleStatuses(base,'red');expect(next.statuses).toEqual({a:{two:{value:1,remaining:2}},b:{one:{value:1,remaining:2}}});});
});
