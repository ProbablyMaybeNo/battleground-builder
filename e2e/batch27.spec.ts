import {expect,test} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import {defaultBattleRules,startBattle} from '../src/simulation/battleRuntime';
import {defaultPhase2Configuration} from '../src/simulation/phase2Completion';

for(const width of [1440,1024])test(`terrain costs, hazard crossing, expiry and reload at ${width}`,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('response',response=>{if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);});
  const setup=battleExample(),rules=defaultBattleRules(setup);Object.assign(rules,{actionsPerUnit:8,moveAllowance:20,objectivePoints:100});rules.hacking.target=-100;
  setup.board.markers.push({id:'fire-zone',name:'Fire zone',type:'poi',x:7,y:6,w:1,d:2,color:'#ff0000',notes:''});
  rules.phase2=defaultPhase2Configuration(setup);rules.phase2.victory.threshold=100;
  rules.phase2.environment=[{id:'storm',name:'Storm',tags:[],enabled:true,boundary:'round-start',duration:1,movementCostAdd:1,sightRangeMultiplier:0.5,checkModifier:-2}];
  rules.phase2.hazards=[{id:'fire',name:'Fire',markerId:'fire-zone',damage:1,movementCost:2,priority:1,stacking:'highest',trigger:'enter'}];
  rules.phase2.terrainLinks[0].cost=2;rules.phase2.terrainLinks[0].uses=1;
  await page.goto('/');await expect(page.locator('vite-error-overlay')).toHaveCount(0);
  await page.getByRole('button',{name:'Toggle Battle panel'}).click();await page.getByLabel('Import battle',{exact:true}).setInputFiles({name:'terrain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(startBattle(setup,rules,42)))});
  const terrain=page.getByRole('region',{name:'Terrain and environment',exact:true});await expect(terrain).toContainText('Storm: active');await expect(terrain).toContainText('Sight range: ×0.5');
  await page.getByLabel('Active unit',{exact:true}).selectOption(setup.units[0].id);await page.getByText('Terrain and objective',{exact:true}).click();await page.getByLabel('Terrain',{exact:true}).selectOption('demo-terminal');await page.getByRole('button',{name:'Hack',exact:true}).click();
  await page.getByRole('button',{name:'Save',exact:true}).click();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!));
  let saved=await read();expect(saved.actions[setup.units[0].id]).toBe(5);expect(saved.setup.spatial.states['demo-door'].open).toBe(true);expect(saved.events.at(-1).details.join(' ')).toContain('Environment check modifier -2');
  for(const [axis,value] of [['X',9],['Y',7]] as const){const field=page.getByLabel(`Destination ${axis}`,{exact:true});await field.fill(String(value));await field.press('Tab');}
  await page.getByRole('button',{name:'Preview move',exact:true}).click();await page.getByRole('button',{name:'Commit move',exact:true}).click();await page.getByRole('button',{name:'Save',exact:true}).click();saved=await read();expect(saved.setup.units[0].stats.health).toBe(2);
  await page.reload();await page.getByRole('button',{name:'Toggle Battle panel'}).click();await page.getByText('Demos and saved battles',{exact:true}).click();await page.getByRole('button',{name:'Load saved battle',exact:true}).click();await expect(terrain).toContainText('Storm: active');
  await terrain.getByText('Hazard zones / 1',{exact:true}).click();await terrain.getByText('Terrain links / 1',{exact:true}).click();await terrain.scrollIntoViewIfNeeded();expect(await terrain.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);await page.screenshot({path:testInfo.outputPath(`terrain-${width}.png`)});
  await page.getByRole('button',{name:'End turn',exact:true}).click();await page.getByRole('button',{name:'End turn',exact:true}).click();await expect(terrain).toContainText('Storm: inactive');await expect(terrain).toContainText('Movement surcharge: 0');
  await page.getByRole('button',{name:'Save',exact:true}).click();saved=await read();expect(saved.round).toBe(2);expect(saved.setup.units[0].stats.health).toBe(2);expect(saved.phase2.linkUses[rules.phase2.terrainLinks[0].id]).toBe(1);expect(errors).toEqual([]);
});
