import {battleExample} from '../simulation/battleExample';
import {startBattle,defaultBattleRules} from '../simulation/battleRuntime';
import {createAutomation,defaultPlayerPolicy} from '../simulation/automationTypes';
import type {BattleCheckResolver} from '../simulation/battleRuntimeTypes';
export const check:BattleCheckResolver=async r=>({schema:'nexus.check_run',version:1,engine:{name:'test',version:'1',source_hash:'test'},seed:r.seed,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:0,successes:0},result:{rolls:[6],kept:[6],score:6,success:true,margin:1,audit:{}},board_hash:'board',board_counts:{structures:0,elements:0,markers:0}});
export function source(){const setup=battleExample();setup.units[0].position={x:8,y:8,z:0};const runtime=startBattle(setup,{...defaultBattleRules(setup),objectiveId:'demo-objective'},42);runtime.automation=createAutomation(runtime);for(const team of runtime.teamOrder)runtime.automation.teams[team]=defaultPlayerPolicy();return runtime;}
