import {describe,it,expect,vi,afterEach} from 'vitest';
import {resolveBattleCheck} from './battleCheck';
import type {BattleSetup} from './deployment';
import type {Mechanic} from './mechanics';
import {emptyBoard} from '../domain/model';

const mechanic=():Mechanic=>({schema:'nexus.mechanic',version:1,id:'m',name:'check',sides:6,count:1,mode:'sum',modifier:0,goal:'>=',target:4,poolThreshold:4,defenderSides:6,defenderCount:1,defenderModifier:0,ties:'defender',rerollOnes:false,explodeMax:false});
const setup=():BattleSetup=>({schema:'nexus.battle_setup',version:1,id:'s',board:emptyBoard(10,10),content:{schema:'nexus.content',version:1,id:'c',name:'c',stats:[{id:'aim',name:'Aim',min:0,max:10}],profiles:[{id:'p',name:'Profile',stats:{aim:2},baseDiameter:1,silhouette:1,color:'#123456'}],teams:[],factions:[]} as never,teamIds:[],units:[{id:'a',teamId:'t',profileId:'p',profileSnapshot:{id:'p',name:'Profile',stats:{aim:2},baseDiameter:1,silhouette:1,color:'#123456'} as never,stats:{aim:2},baseDiameter:1,silhouette:1,color:'#123456',position:null},{id:'b',teamId:'t',profileId:'p',profileSnapshot:{id:'p',name:'Profile',stats:{aim:2},baseDiameter:1,silhouette:1,color:'#123456'} as never,stats:{aim:2},baseDiameter:1,silhouette:1,color:'#123456',position:null}]});

afterEach(()=>vi.unstubAllGlobals());
describe('battle check resolver',()=>it('posts a board adapted live check and preserves manual rolls',async()=>{
 const response={schema:'nexus.check_run',version:1,engine:{name:'x',version:'1',source_hash:'h'},seed:7,initial_state:{score:0,successes:0},commands:[],events:[],final_state:{score:4,successes:1},result:{rolls:[4],kept:[4],score:4,success:true,margin:0,audit:{manualRolls:[4]}},board_hash:'b',board_counts:{structures:0,elements:0,markers:0},manual:[4]};
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify(response),{status:200,headers:{'Content-Type':'application/json'}}));vi.stubGlobal('fetch',fetch);
 await resolveBattleCheck({mechanic:mechanic(),setup:setup(),actorId:'a',targetId:'b',seed:7,manualRolls:[4]});
 const body=JSON.parse(fetch.mock.calls[0][1].body);expect(body.spec.dice.count).toBe(1);expect(body.manualRolls).toEqual([4]);expect(body.sandboxState.actor.aim).toBe(2);
}));
