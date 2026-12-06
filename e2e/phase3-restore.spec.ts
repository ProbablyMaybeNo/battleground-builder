import {battleInput} from './panels';
import {test,expect} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import {defaultBattleRules,startBattle} from '../src/simulation/battleRuntime';
import {defaultMilestoneConfiguration} from '../src/simulation/milestoneDefinitions';

test('loading a different portable battle clears targets from the previous game',async({page})=>{
 const setup=battleExample(),rules=defaultBattleRules(setup);rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
 const first=startBattle(setup,rules,42);const other=structuredClone(setup);other.id='different-game';other.teamIds=other.teamIds.map(id=>'other:'+id);for(const team of other.content.teams)team.id='other:'+team.id;for(const unit of other.units){unit.id='other:'+unit.id;unit.teamId='other:'+unit.teamId;}
 const otherRules=defaultBattleRules(other);otherRules.milestone=defaultMilestoneConfiguration(other,otherRules.attack,otherRules.hacking);
 const next=startBattle(other,otherRules,42),errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');await page.getByRole('tab',{name:'Battle',exact:true}).click();
 const importBattle=async(value:typeof first)=>(await battleInput(page,'Import battle')).setInputFiles({name:'battle.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
 await importBattle(next);await page.getByText('Battle files and examples',{exact:true}).click();await page.getByText('Portable saves and recovery',{exact:true}).click();
 await page.getByRole('button',{name:'Save portable battle',exact:true}).click();await expect(page.getByText('Portable battle saved in the local database with its previous copy.',{exact:true})).toBeVisible();
 await importBattle(first);await page.getByLabel('Target',{exact:true}).selectOption(first.setup.units.find(unit=>unit.teamId!==first.teamOrder[first.turnIndex])!.id);
 await page.getByText('Battle files and examples',{exact:true}).click();await page.getByText('Portable saves and recovery',{exact:true}).click();await page.getByRole('button',{name:'Load portable battle',exact:true}).click();
 await expect(page.getByLabel('Target',{exact:true})).toHaveValue('');await expect(page.getByRole('region',{name:'Combat controls',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Save',exact:true}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!).id)).toBe(next.id);expect(errors).toEqual([]);
});


test('eliminating the selected enemy keeps the battle controls usable',async({page})=>{
 const setup=battleExample(),rules=defaultBattleRules(setup);rules.damage=99;rules.milestone=defaultMilestoneConfiguration(setup,rules.attack,rules.hacking);
 const runtime=startBattle(setup,rules,42),enemy=runtime.setup.units.find(unit=>unit.teamId!==runtime.teamOrder[runtime.turnIndex])!,errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');await page.getByRole('tab',{name:'Battle',exact:true}).click();await (await battleInput(page,'Import battle')).setInputFiles({name:'battle.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(runtime))});
 await page.getByLabel('Target',{exact:true}).selectOption(enemy.id);await page.getByText('Manual dice entry',{exact:true}).click();await page.getByLabel('Rolls',{exact:true}).fill('6');await page.getByRole('button',{name:'Ranged attack',exact:true}).click();
 await expect(page.getByRole('region',{name:'Combat controls',exact:true})).toBeVisible();await page.getByRole('button',{name:'Save',exact:true}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!).eliminated)).toContain(enemy.id);expect(errors).toEqual([]);
});
