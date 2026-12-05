import {openGameSystem,returnToBattleRules} from './panels';
import {test,expect} from '@playwright/test';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';
import {battleExample} from '../src/simulation/battleExample';
import {startBattle,defaultBattleRules} from '../src/simulation/battleRuntime';

test('authored battle uses its selected turn structure',async({page:p})=>{
 await p.goto('/');await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'setup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleExample()))});if(await p.getByRole('button',{name:'Review rules',exact:true}).isVisible())await p.getByRole('button',{name:'Review rules',exact:true}).click();
 await openGameSystem(p,battleExample().content);const mode=p.getByRole('combobox',{name:'Turn structure',exact:true});await expect(mode).toHaveCount(1);await mode.selectOption('alternating-unit');await returnToBattleRules(p);
 await p.getByRole('button',{name:'Start battle',exact:true}).click();await p.getByRole('button',{name:'Save',exact:true}).click();
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);
 expect(saved.rules.turnMode).toBe('alternating-unit');expect(saved.activation).toEqual({unitIds:[],completed:[]});expect(Object.values(saved.actions).every(v=>v===0)).toBe(true);
});

for(const mode of ['alternating-unit','alternating-squad'] as const)test(`${mode} selection, action lock, round transition and exact resume`,async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('/');await p.getByRole('tab',{name:'Battle',exact:true}).click();
 // This regression relies on the original two-model squads, not the user-facing showcase.
 const setup=battleExample();
 if(mode==='alternating-squad')for(const team of setup.content.teams){team.squads=[{id:`${team.id}-patrol`,name:'Patrol',coherency:null}];for(const member of team.units)member.squadId=`${team.id}-patrol`;for(const unit of setup.units.filter(u=>u.teamId===team.id))unit.squadId=`${team.id}-patrol`;}
 const rules={...defaultBattleRules(setup),armorStatId:'armor',movementStatId:'move',objectiveId:'demo-objective',turnMode:mode};
 await p.getByLabel('Import battle',{exact:true}).setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(startBattle(setup,rules,42)))});
 const save=async()=>{await p.getByRole('button',{name:'Save',exact:true}).click();return p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);};
 const initial=await save(),firstTeam=initial.teamOrder[0],secondTeam=initial.teamOrder[1];const first=initial.setup.units.filter(u=>u.teamId===firstTeam),second=initial.setup.units.filter(u=>u.teamId===secondTeam);
 const activate=async(id:string)=>{await p.getByLabel('Active unit',{exact:true}).selectOption(id);await p.getByRole('button',{name:mode==='alternating-unit'?'Activate unit':'Activate squad',exact:true}).click();};
 await p.getByLabel('Active unit',{exact:true}).selectOption(first[0].id);await expect(p.getByRole('button',{name:'Preview move',exact:true})).toBeDisabled();
 await activate(first[0].id);const activated=await save();expect(activated.activation?.unitIds).toHaveLength(mode==='alternating-unit'?1:2);
 if(mode==='alternating-unit'){await p.getByLabel('Active unit',{exact:true}).selectOption(first[1].id);await expect(p.getByRole('button',{name:'Preview move',exact:true})).toBeDisabled();await p.getByLabel('Active unit',{exact:true}).selectOption(first[0].id);}
 await p.getByLabel('Target',{exact:true}).selectOption(second[0].id);await p.locator('summary').filter({hasText:'Manual dice entry'}).click();await p.getByRole('textbox',{name:'Rolls',exact:true}).fill('6');await p.getByRole('textbox',{name:'Rolls',exact:true}).press('Tab');await p.getByRole('button',{name:'Ranged attack',exact:true}).click();
 await p.getByRole('button',{name:'Pause',exact:true}).click();const paused=await save();expect(paused.actions[first[0].id]).toBe(1);expect(paused.setup.units.find(u=>u.id===second[0].id)?.stats.health).toBe(2);
 await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByText('Demos and saved battles',{exact:true}).click();await p.getByRole('button',{name:'Load saved battle',exact:true}).click();expect(await save()).toEqual(paused);await p.getByRole('button',{name:'Resume',exact:true}).click();
 await p.getByRole('button',{name:'End activation',exact:true}).click();const ended=await save();expect(ended.teamOrder[ended.turnIndex]).toBe(secondTeam);expect(ended.activation?.completed).toContain(first[0].id);
 await activate(second[0].id);await p.getByRole('button',{name:'End activation',exact:true}).click();
 if(mode==='alternating-unit'){await activate(first[1].id);await p.getByRole('button',{name:'End activation',exact:true}).click();await activate(second[1].id);await p.getByRole('button',{name:'End activation',exact:true}).click();}
 const next=await save();expect(next.round).toBe(2);expect(next.activation?.completed).toEqual([]);expect(next.activation?.unitIds).toEqual([]);expect(next.setup.board).toEqual(initial.setup.board);
 await p.setViewportSize({width:1024,height:800});expect(await p.locator('.side-panel :is(.panel-content, .lib-body)').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);await p.screenshot({path:`verification/batch5-${mode}.png`});expect(errors).toEqual([]);
});
