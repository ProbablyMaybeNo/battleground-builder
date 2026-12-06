import {battleInput,setupStep} from './panels';
import {writeFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';
import {createDefaultLibrary} from '../src/simulation/content';
import {setupFromTeams} from '../src/simulation/deployment';
import {defaultSpatialConfig} from '../src/simulation/spatialGeometry';

test('spatial doorway movement, sight and saved interior position use the existing board',async({page:p})=>{
 const board=emptyBoard(18,18);board.name='Spatial acceptance';const building=makeStructure(board,'building',{x:5,y:3,w:4,d:4});building.floors=2;building.height=6;building.id='hab';building.name='Test habitat';board.structures.push(building);
 board.elements.push({id:'door',name:'West door',type:'doorway',parentId:'hab',x:0,y:2,side:'west',floor:1,width:2,placement:'edge'});
 const library=createDefaultLibrary();library.profiles=[{id:'scout',name:'Scout',stats:{},baseDiameter:1,silhouette:1.2,color:'#65cbd1'}];library.teams=[{id:'blue',name:'Blue',units:[{profileId:'scout',quantity:2}]}];
 const setup=setupFromTeams(board,library,['blue']);setup.units[0].position={x:3,y:5,z:0};setup.units[1].position={x:11,y:5,z:0};setup.spatial=defaultSpatialConfig(board);setup.spatial.budget=20;
 writeFileSync('verification/batch3-example-setup.json',JSON.stringify(setup,null,2));
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('/');await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await (await battleInput(p,'Import battle setup')).setInputFiles({name:'spatial.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(setup))});await setupStep(p,'Deploy').click();await p.getByRole('group',{name:'Blue roster'}).getByRole('button').first().click();await setupStep(p,'Rules').click();await p.getByRole('switch',{name:'Advanced movement and terrain checks'}).click();await expect(p.getByRole('region',{name:'Spatial gameplay'})).toBeVisible();
 const fill=async(label:string,value:string)=>{await p.getByLabel(label,{exact:true}).fill(value);await p.getByLabel(label,{exact:true}).press('Tab');};
 await fill('Destination X','6');await fill('Destination Y','5');await p.getByRole('button',{name:'Preview movement',exact:true}).click();await expect(p.getByLabel('Movement preview')).toContainText('Blocked path');
 await p.locator('summary').filter({hasText:'Interactive terrain'}).click();await p.getByLabel('Terrain item').selectOption('door');await p.getByRole('button',{name:'Open door',exact:true}).click();
 await p.getByRole('button',{name:'Preview movement',exact:true}).click();await expect(p.getByLabel('Movement preview')).toContainText('Legal path');await p.getByRole('button',{name:'Confirm movement',exact:true}).click();
 await p.locator('summary').filter({hasText:'Range and visibility'}).click();await p.getByLabel('Sight target').selectOption(setup.units[1].id);await p.getByRole('button',{name:'Check visibility',exact:true}).click();await expect(p.getByLabel('Visibility result')).toContainText('Obstructed');
 await p.locator('summary').filter({hasText:'Floor / platform access links'}).click();await fill('Access link name','Stairs');await fill('From X','6');await fill('From Y','5');await fill('To X','6');await fill('To Y','5');await p.getByRole('button',{name:'Add access link',exact:true}).click();
 await fill('Destination X','7');await fill('Destination Z','3');await p.getByRole('button',{name:'Preview movement',exact:true}).click();await expect(p.getByLabel('Movement preview')).toContainText('Legal path');await p.getByRole('button',{name:'Confirm movement',exact:true}).click();
 await p.getByText('Setup files',{exact:true}).click();await p.getByRole('button',{name:'Keep setup in session',exact:true}).click();await expect(p.getByText('Battle setup kept in this session. Save it to your account to use it later.')).toBeVisible();
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.setup.v1')!));expect(saved.units[0].position).toEqual({x:7,y:5,z:3});expect(saved.spatial.states.door.open).toBe(true);expect(saved.board).toEqual(board);
 await p.screenshot({path:'verification/batch3-spatial.png'});await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByRole('button',{name:'Resume current setup',exact:true}).click();await setupStep(p,'Deploy').click();await p.getByRole('group',{name:'Blue roster'}).getByRole('button').first().click();await setupStep(p,'Rules').click();await p.getByRole('switch',{name:'Advanced movement and terrain checks'}).click();await expect(p.getByRole('region',{name:'Spatial gameplay'})).toContainText('7, 5, height 3');expect(errors).toEqual([]);
 await p.setViewportSize({width:1024,height:768});
 await p.locator('summary').filter({hasText:'Interactive terrain'}).click();await p.getByLabel('Terrain item').selectOption('door');
 await p.getByRole('button',{name:'Open door',exact:true}).scrollIntoViewIfNeeded();
 const bounds=await p.getByRole('region',{name:'Spatial gameplay'}).boundingBox();
 for(const name of ['Open door','Close door','Lock door','Unlock door']){
  const button=await p.getByRole('button',{name,exact:true}).boundingBox();expect(button).not.toBeNull();expect(button!.x).toBeGreaterThanOrEqual(bounds!.x);expect(button!.x+button!.width).toBeLessThanOrEqual(bounds!.x+bounds!.width);
 }
 await p.screenshot({path:'verification/batch3-compact.png'});expect(errors).toEqual([]);
});
