import { test, expect, type Page } from '@playwright/test';
const data = (p:Page) => p.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
async function field(p:Page,label:string,value:string) { if (!(await p.getByRole('spinbutton',{name:label,exact:true}).isVisible()) && await p.getByText('Dimensions & appearance',{exact:true}).isVisible()) await p.getByText('Dimensions & appearance',{exact:true}).click(); await p.getByRole('spinbutton',{name:label,exact:true}).fill(value); await p.keyboard.press('Tab'); }
async function drag(p:Page,a:number[],b:number[],button:'left'|'right'|'middle'='right') { await p.mouse.move(a[0],a[1]);await p.mouse.down({button});await p.mouse.move(b[0],b[1],{steps:12});await p.mouse.up({button}); }
async function top(p:Page) { await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click(); }
test('complete board workflow, persisted domain data and input separation',async({page:p})=>{
  const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.goto('/'); await expect(p.locator('canvas')).toBeVisible();
  await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
  await p.getByText('New board · dimensions',{exact:true}).click();await field(p,'Width','48');await field(p,'Depth','24');if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();
  expect(await data(p)).toMatchObject({width:48,depth:24,structures:[]});
  await field(p,'Width','36');await field(p,'Depth','36');if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();
  await p.getByRole('button',{name:'Close Board settings',exact:true}).click();await top(p);
  for(const label of ['Toggle grid visibility','Toggle grid snapping']){await p.getByRole('button',{name:label,exact:true}).click();expect((await data(p)).grid[label.includes('visibility')?'visible':'snap']).toBe(false);await p.getByRole('button',{name:label,exact:true}).click();}
  await p.getByRole('button',{name:'Build B',exact:true}).click();
  await p.mouse.move(486,198);await p.mouse.down({button:'right'});await p.mouse.move(574,321,{steps:12});
  await expect(p.getByText('6 × 8″',{exact:false})).toBeVisible();await p.screenshot({path:'test-results/live-footprint.png'});await p.mouse.up({button:'right'});
  expect((await data(p)).structures[0]).toMatchObject({x:2,y:2,parts:[{x:0,y:0,w:6,d:8}]});
  for(const [name,a,b] of [['Wall',[626,198],[714,198]],['Barrier',[626,286],[679,286]],['Platform',[766,198],[819,233]],['Container',[766,286],[801,339]]] as const){await p.getByRole('button',{name:new RegExp(`^${name} .*default height`)}).click();await drag(p,[...a],[...b]);}
  expect((await data(p)).structures).toHaveLength(5);
  await p.getByRole('button',{name:'Select V',exact:true}).click();await p.mouse.click(530,251);
  await field(p,'Position X','35');await expect(p.getByRole('spinbutton',{name:'Position X',exact:true})).toHaveValue('2');
  await field(p,'Footprint width','7');await p.getByRole('button',{name:'Increase floors',exact:true}).click();
  await p.getByLabel('Structure color',{exact:true}).fill('#b088cc');await p.getByRole('slider',{name:'Opacity'}).fill('55');
  expect((await data(p)).structures[0]).toMatchObject({floors:2,height:6,color:'#b088cc',opacity:.55});
  for(const [name,x,y] of [['Doorway',600,242],['Window',600,277],['Access point',540,330],['Wall',575,330]] as const){await p.getByRole('button',{name,exact:true}).click();await p.mouse.click(x,y);await expect(p.getByRole('button',{name:'Finish placing',exact:true})).toBeVisible();await p.getByRole('button',{name:'Finish placing',exact:true}).click();}
  expect((await data(p)).elements).toHaveLength(4);
  await drag(p,[530,251],[548,269],'left');expect((await data(p)).structures[0]).toMatchObject({x:3,y:3});
  await p.getByRole('button',{name:'Duplicate',exact:true}).click();expect((await data(p)).structures).toHaveLength(6);expect((await data(p)).elements).toHaveLength(8);
  await p.getByRole('button',{name:'Delete',exact:true}).click();expect((await data(p)).structures).toHaveLength(5);
  await p.getByRole('button',{name:'Undo',exact:true}).click();expect((await data(p)).structures).toHaveLength(6);await p.getByRole('button',{name:'Redo',exact:true}).click();
  await p.getByRole('button',{name:'Place P',exact:true}).click();
  for(const [name,x] of [['Objective',696],['Terminal',766],['Point of interest',836],['Loot cache',906]] as const){await p.getByRole('button',{name:new RegExp(`^${name} `)}).click();await p.mouse.click(x,426);}
  await p.getByRole('button',{name:/^Deployment zone \d/}).click();await drag(p,[766,549],[889,601],'left');expect((await data(p)).markers).toHaveLength(5);
  await p.getByRole('button',{name:'Select V',exact:true}).click();
  for(const [name,x,y] of [['Objective',718,449],['Terminal',766,426],['Point of interest',836,426],['Loot cache',906,426],['Deployment zone',800,580]] as const){await p.mouse.click(x,y);await expect(p.getByRole('textbox',{name:'Name',exact:true})).toHaveValue(name);await p.getByRole('textbox',{name:'Name',exact:true}).fill(`${name} verified`);await p.keyboard.press('Tab');await p.getByRole('button',{name:'Delete',exact:true}).click();expect((await data(p)).markers).toHaveLength(4);await p.getByRole('button',{name:'Undo',exact:true}).click();expect((await data(p)).markers).toHaveLength(5);}
  await p.mouse.click(800,580);await field(p,'Zone width','9');await field(p,'Zone depth','5');await p.getByRole('button',{name:'Close Board object',exact:true}).click();
  const populated=await data(p);await p.getByRole('button',{name:'Save board',exact:true}).click();await p.reload();expect(await data(p)).toEqual(populated);
  if(!(await p.getByRole('heading',{name:'Board settings',exact:true}).isVisible()))await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();expect((await data(p)).structures).toHaveLength(0);expect((await data(p)).elements).toHaveLength(0);expect((await data(p)).markers).toHaveLength(0);
  await p.getByText('Board files',{exact:true}).click();await p.getByRole('button',{name:'Load browser save',exact:true}).click();expect(await data(p)).toEqual(populated);
  const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Export board file',exact:true}).click();const download=await dl;await download.saveAs('test-results/phase1-board.json');
  if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByLabel('Import board file').setInputFiles('test-results/phase1-board.json');await expect.poll(()=>data(p)).toEqual(populated);
  await p.getByRole('button',{name:'Close Board settings',exact:true}).click();await top(p);await p.mouse.click(548,269);await field(p,'Position X','2');expect((await data(p)).structures[0].x).toBe(2);
  await p.getByRole('button',{name:'Close Structure',exact:true}).click();await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();
  const before=await data(p);await drag(p,[850,480],[965,540]);await drag(p,[850,480],[900,500],'middle');await p.mouse.wheel(0,-180);expect(await data(p)).toEqual(before);
  await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();await p.screenshot({path:'test-results/phase1-final.png'});
  await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();if(!(await p.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByRole('button',{name:'Close Board settings',exact:true}).click();await top(p);await p.getByRole('button',{name:'Build B',exact:true}).click();await drag(p,[486,198],[574,321]);expect((await data(p)).structures).toHaveLength(1);
  expect(errors).toEqual([]);
});
