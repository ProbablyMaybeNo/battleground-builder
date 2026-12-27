import {test,expect} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';

test('draw a crossing and edit ruin storeys on the board',async({page},testInfo)=>{
  const board=emptyBoard(), errors:string[]=[];
  const ruin=makeStructure(board,'ruins',{x:12,y:21,w:5,d:5});
  board.structures.push(ruin,...[10,21].map(x=>({...makeStructure(board,'platform',{x,y:10,w:6,d:8}),height:3})));
  board.structures.push(makeStructure(board,'water',{x:15,y:9,w:6,d:14}),makeStructure(board,'woods',{x:22,y:10,w:3,d:3}));
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
  await page.getByLabel('Import board file').setInputFiles({name:'crossings.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(board))});
  await page.getByRole('button',{name:'Close Board settings',exact:true}).click();
  await page.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();
  await page.getByRole('button',{name:'Top down',exact:true}).click();
  await page.getByRole('button',{name:'Close Camera',exact:true}).click();
  const point=(x:number,y:number)=>page.locator('.ruler-label').evaluateAll((labels,{x,y})=>{
    const center=(i:number)=>{const r=labels[i].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};};
    const a=center(0),b=center(1),c=center(5),v=(y-36.85)/(6-36.85),u=(x-6+6.85*v)/6;
    return {x:a.x+u*(b.x-a.x)+v*(c.x-a.x),y:a.y+u*(b.y-a.y)+v*(c.y-a.y)};
  },{x,y});
  await page.getByRole('button',{name:'Build B',exact:true}).click();
  await page.getByRole('button',{name:/^Roads.*default height/}).click();
  await page.getByRole('button',{name:'Close Structures',exact:true}).click();
  const start=await point(5.5,13.5),end=await point(25.5,14.5);
  await page.mouse.move(start.x,start.y);await page.mouse.down({button:'right'});
  await page.mouse.move(end.x,end.y,{steps:6});await page.mouse.up({button:'right'});
  await page.getByRole('button',{name:'Select V',exact:true}).click();
  const bridge=await point(18.5,14);
  await page.mouse.click(bridge.x,bridge.y);
  await expect(page.locator('.popup-name')).toHaveText('Roads 01');
  await page.getByRole('button',{name:'Close Structure',exact:true}).click();
  // Use the placed list to select an open-topped structure in top view.
  await page.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();
  await page.getByRole('button',{name:/On board/}).click();
  await page.getByRole('button',{name:/Ruins 01/}).click();
  await page.getByRole('button',{name:'Increase floors',exact:true}).click();
  await expect(page.locator('.popup-summary')).toContainText('6″ H');
  await page.getByRole('button',{name:'Close Structure',exact:true}).click();
  await page.getByRole('button',{name:'Close Structures',exact:true}).click();
  await page.getByRole('button',{name:'Reset to isometric view',exact:true}).click();
  await page.mouse.move(720,40);
  await page.screenshot({path:testInfo.outputPath('crossing.png')});
  expect(errors).toEqual([]);
});
