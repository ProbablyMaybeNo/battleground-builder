import {expect,test} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import type {BattleRuntime} from '../src/simulation/battleRuntimeTypes';
import {sampleBoard} from '../src/domain/model';
import {defaultPackage} from '../src/simulation/gameSystem';

/** The same stats and board as the relay example, with different teams. */
function secondBattle(){
 const setup=battleExample();
 setup.id='team-pools-b';
 const rename:Record<string,string>={cyan:'violet',amber:'olive'};
 setup.content.teams=setup.content.teams.map(team=>({...team,id:rename[team.id],name:rename[team.id]==='violet'?'Violet':'Olive'}));
 setup.teamIds=setup.teamIds.map(id=>rename[id]);
 setup.units=setup.units.map(unit=>({...unit,teamId:rename[unit.teamId]}));
 return setup;
}

test('a game system edited from one setup still gives the next battle its own team pools',async({page})=>{
 const first=battleExample();
 const edited=defaultPackage(first.content,sampleBoard(),first);
 edited.pools[0].name='Shared command';
 await page.addInitScript(value=>localStorage.setItem('nexus.game-system.v1',value),JSON.stringify({version:1,rules:{},package:edited}));
 await page.goto('/');
 await page.getByRole('tab',{name:'Battle',exact:true}).click();
 await page.getByLabel('Import battle setup',{exact:true}).setInputFiles({name:'second.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(secondBattle()))});
 const review=page.getByRole('button',{name:'Review rules',exact:true});
 if(await review.isVisible())await review.click();
 await page.getByRole('button',{name:'Start battle',exact:true}).click();
 await expect(page.getByRole('region',{name:'Shared resource pools'})).toBeVisible();
 await page.getByRole('button',{name:'Save',exact:true}).click();
 const runtime=await page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);
 const names=runtime.milestone!.configuration.pools.map(pool=>pool.name);
 expect(names).toEqual(['Shared command','Amber command','Violet command','Olive command']);
});
