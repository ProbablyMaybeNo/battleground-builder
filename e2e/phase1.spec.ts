import { test, expect, type Page } from '@playwright/test';
import {topDown} from './topDown';
const data = (p:Page) => p.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
async function field(p:Page,label:string,value:string) { if (!(await p.getByRole('spinbutton',{name:label,exact:true}).isVisible()) && await p.getByText('Dimensions & appearance',{exact:true}).isVisible()) await p.getByText('Dimensions & appearance',{exact:true}).click(); await p.getByRole('spinbutton',{name:label,exact:true}).fill(value); await p.keyboard.press('Tab'); }
async function drag(p:Page,a:number[],b:number[],button:'left'|'right'|'middle'='right') { await p.mouse.move(a[0],a[1]);await p.mouse.down({button});await p.mouse.move(b[0],b[1],{steps:12});await p.mouse.up({button}); }
test('complete board workflow, persisted domain data and input separation',async({page:p})=>{
  const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.goto('/'); await expect(p.locator('canvas')).toBeVisible();
  await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
  await p.getByText('New board · dimensions',{exact:true}).click();await field(p,'Width','48');await field(p,'Depth','24');if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();
  expect(await data(p)).toMatchObject({width:48,depth:24,structures:[]});
  await field(p,'Width','36');await field(p,'Depth','36');if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();
  await p.getByRole('button',{name:'Close Board settings',exact:true}).click();let point=await topDown(p);
  for(const label of ['Toggle grid visibility','Toggle grid snapping']){await p.getByRole('button',{name:label,exact:true}).click();expect((await data(p)).grid[label.includes('visibility')?'visible':'snap']).toBe(false);await p.getByRole('button',{name:label,exact:true}).click();}
  await p.getByRole('button',{name:'Build B',exact:true}).click();
  await p.mouse.move(...point(2.5,2.5));await p.mouse.down({button:'right'});await p.mouse.move(...point(7.5,9.5),{steps:12});
  await expect(p.getByText('6 × 8″',{exact:false})).toBeVisible();await p.screenshot({path:'test-results/live-footprint.png'});await p.mouse.up({button:'right'});
  expect((await data(p)).structures[0]).toMatchObject({x:2,y:2,parts:[{x:0,y:0,w:6,d:8}]});
  for(const [name,a,b] of [['Wall',[10.5,2.5],[15.5,2.5]],['Barrier',[10.5,7.5],[13.5,7.5]],['Platform',[18.5,2.5],[21.5,4.5]],['Container',[18.5,7.5],[20.5,10.5]]] as const){await p.getByRole('button',{name:new RegExp(`^${name} .*default height`)}).click();await drag(p,point(...a),point(...b));}
  expect((await data(p)).structures).toHaveLength(5);
  await p.getByRole('button',{name:'Select V',exact:true}).click();await p.mouse.click(...point(5,5));
  await field(p,'Position X','35');await expect(p.getByRole('spinbutton',{name:'Position X',exact:true})).toHaveValue('2');
  await field(p,'Footprint width','7');await p.getByRole('button',{name:'Increase floors',exact:true}).click();
  await p.getByLabel('Structure color',{exact:true}).fill('#b088cc');await p.getByRole('slider',{name:'Opacity'}).fill('55');
  expect((await data(p)).structures[0]).toMatchObject({floors:2,height:6,color:'#b088cc',opacity:.55});
  for(const [name,x,y] of [['Doorway',9,4.5],['Window',9,6.5],['Access point',5,10],['Wall',7,10]] as const){await p.getByRole('button',{name,exact:true}).click();await p.mouse.click(...point(x,y));await expect(p.getByRole('button',{name:'Finish placing',exact:true})).toBeVisible();await p.getByRole('button',{name:'Finish placing',exact:true}).click();}
  expect((await data(p)).elements).toHaveLength(4);
  await drag(p,point(5,5),point(6,6),'left');expect((await data(p)).structures[0]).toMatchObject({x:3,y:3});
  await p.getByRole('button',{name:'Duplicate',exact:true}).click();expect((await data(p)).structures).toHaveLength(6);expect((await data(p)).elements).toHaveLength(8);
  await p.getByRole('button',{name:'Delete',exact:true}).click();expect((await data(p)).structures).toHaveLength(5);
  await p.getByRole('button',{name:'Undo',exact:true}).click();expect((await data(p)).structures).toHaveLength(6);await p.getByRole('button',{name:'Redo',exact:true}).click();
  await p.getByRole('button',{name:'Place P',exact:true}).click();
  for(const [name,x] of [['Objective',14],['Terminal',18],['Point of interest',22],['Loot cache',26]] as const){await p.getByRole('button',{name:new RegExp(`^${name} `)}).click();await p.mouse.click(...point(x+.25,15.25));}
  await p.getByRole('button',{name:/^Deployment zone \d/}).click();await drag(p,point(18.5,22.5),point(25.5,25.5),'left');expect((await data(p)).markers).toHaveLength(5);
  await p.getByRole('button',{name:'Select V',exact:true}).click();
  // Pick inside the small rings, off the central symbols, including after Undo.
  for(const [name,x,y] of [['Objective',15.5,16.5],['Terminal',18.25,15.25],['Point of interest',22.25,15.25],['Loot cache',26.25,15.25],['Deployment zone',22,24]] as const){await p.mouse.click(...point(x,y));await expect(p.getByRole('textbox',{name:'Name',exact:true})).toHaveValue(name);await p.getByRole('textbox',{name:'Name',exact:true}).fill(`${name} verified`);await p.keyboard.press('Tab');await p.getByRole('button',{name:'Delete',exact:true}).click();expect((await data(p)).markers).toHaveLength(4);await p.getByRole('button',{name:'Undo',exact:true}).click();expect((await data(p)).markers).toHaveLength(5);}
  await p.mouse.click(...point(22,24));await field(p,'Zone width','9');await field(p,'Zone depth','5');await p.getByRole('button',{name:'Close Board object',exact:true}).click();
  const populated=await data(p);await p.getByRole('button',{name:'Save board',exact:true}).click();await p.reload();expect(await data(p)).toEqual(populated);
  if(!(await p.getByRole('heading',{name:'Board settings',exact:true}).isVisible()))await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();expect((await data(p)).structures).toHaveLength(0);expect((await data(p)).elements).toHaveLength(0);expect((await data(p)).markers).toHaveLength(0);
  await p.getByText('Board files',{exact:true}).click();await p.getByRole('button',{name:'Load browser save',exact:true}).click();expect(await data(p)).toEqual(populated);
  const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Export board file',exact:true}).click();const download=await dl;await download.saveAs('test-results/phase1-board.json');
  if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByLabel('Import board file').setInputFiles('test-results/phase1-board.json');await expect.poll(()=>data(p)).toEqual(populated);
  await p.getByRole('button',{name:'Close Board settings',exact:true}).click();point=await topDown(p);await p.mouse.click(...point(6,6));await field(p,'Position X','2');expect((await data(p)).structures[0].x).toBe(2);
  await p.getByRole('button',{name:'Close Structure',exact:true}).click();await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();
  const before=await data(p);await drag(p,[884,480],[999,540]);await drag(p,[884,480],[934,500],'middle');await p.mouse.wheel(0,-180);expect(await data(p)).toEqual(before);
  await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();await p.screenshot({path:'test-results/phase1-final.png'});
  await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByRole('button',{name:'Close Board settings',exact:true}).click();point=await topDown(p);await p.getByRole('button',{name:'Build B',exact:true}).click();await drag(p,point(2.5,2.5),point(7.5,9.5));expect((await data(p)).structures).toHaveLength(1);
  expect(errors).toEqual([]);
});
