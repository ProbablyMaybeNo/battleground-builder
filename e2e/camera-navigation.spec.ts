import {test,expect,type Page} from '@playwright/test';
import {emptyBoard,makeStructure,sampleBoard} from '../src/domain/model';

async function state(page:Page){return page.evaluate(async()=>{
  const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');
  const root=_roots.get(document.querySelector('canvas')).store.getState(),c=root.camera;
  return {position:c.position.toArray(),quaternion:c.quaternion.toArray(),target:root.controls.target.toArray(),zoom:c.zoom,view:c.view,projection:c.projectionMatrix.toArray(),size:root.size,buffer:[root.gl.domElement.width,root.gl.domElement.height],orthographic:c.isOrthographicCamera,frames:root.gl.info.render.frame};
});}
async function project(page:Page,p:number[]){return page.evaluate(async(p)=>{
  const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');
  const root=_roots.get(document.querySelector('canvas')).store.getState(),v=root.camera.position.clone().set(...p).project(root.camera),r=root.gl.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};
},p);}
async function drag(page:Page,button:'right'|'left'|'middle',dx=80,dy=30){await page.mouse.move(700,420);await page.mouse.down({button});await page.mouse.move(700+dx,420+dy,{steps:8});await page.mouse.up({button});}
async function settle(page:Page){await page.waitForTimeout(100);}
async function view(page:Page,name:string){
  const cube=page.getByRole('application',{name:/Drag orientation cube/});
  const target=cube.locator(`[aria-label="View ${name}"]:visible`).first();
  const box=await target.isVisible()?await target.boundingBox():null;
  if(!box||box.width<2||box.height<2){
    await cube.press('Home');
    if(name.includes('Back')||name.includes('Left'))for(let i=0;i<12;i++)await cube.press('ArrowRight');
    if(name.includes('Bottom'))for(let i=0;i<6;i++)await cube.press('ArrowUp');
  }
  await target.click();await settle(page);
}
test.beforeEach(async({page})=>{await page.addInitScript(b=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b)),sampleBoard());await page.goto('/');await expect(page.locator('.ruler-label')).toHaveCount(10);await settle(page);});

test('preserves actual camera pose, pan, scale and projection through resize and panel switches',async({page})=>{
  await drag(page,'right');await drag(page,'middle',70,40);await page.mouse.wheel(0,-180);await settle(page);
  const before=await state(page);expect(before.orthographic).toBe(true);expect(before.view.offsetX).toBeCloseTo(-70,4);
  for(const size of [{width:1024,height:720},{width:768,height:600},{width:1440,height:900}]){
    await page.setViewportSize(size);await settle(page);const after=await state(page);
    expect(after.position).toEqual(before.position);expect(after.target).toEqual(before.target);expect(after.quaternion).toEqual(before.quaternion);expect(after.zoom).toBe(before.zoom);
    expect(after.view.offsetX).toBe(before.view.offsetX);expect(after.view.offsetY).toBe(before.view.offsetY);
    expect(after.view.fullWidth).toBe(after.size.width);expect(after.view.fullHeight).toBe(after.size.height);
    expect(Math.abs(after.buffer[0]/after.buffer[1]-after.size.width/after.size.height)).toBeLessThan(.003);
    expect(after.projection[0]*after.size.width).toBeCloseTo(after.projection[5]*after.size.height,8);
  }
  for(const name of ['Camera','Structures','Board','Camera']){await page.getByRole('button',{name:`Toggle ${name} panel`,exact:true}).click();await settle(page);const after=await state(page);expect(after.position).toEqual(before.position);expect(after.zoom).toBe(before.zoom);expect(after.view.offsetX).toBe(before.view.offsetX);}
  await page.getByRole('button',{name:'Home isometric view'}).click();await settle(page);expect((await state(page)).view?.enabled).toBeFalsy();
});

test('six exact faces, edge/corner snaps, mouse synchronization, keyboard and drag isolation',async({page})=>{
  const stored=await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
  for(const [name,expected] of [['Top',[0,1,0]],['Bottom',[0,-1,0]],['Front',[0,0,1]],['Back',[0,0,-1]],['Left',[-1,0,0]],['Right',[1,0,0]],['Top Front',[0,1,1]],['Bottom Back Left',[-1,-1,-1]]] as const){
    await view(page,name);const s=await state(page),d=s.position.map((v:number,i:number)=>v-s.target[i]),length=Math.hypot(...d),el=Math.hypot(...expected);d.forEach((v:number,i:number)=>expect(v/length).toBeCloseTo(expected[i]/el,5));
  }
  await page.getByRole('button',{name:'Home isometric view'}).click();await settle(page);
  const face=page.locator('[data-face="4"] [data-tile="4"]');await face.click();await settle(page);let s=await state(page);expect(s.position[1]-s.target[1]).toBeCloseTo(0,6);
  const cube=page.getByRole('application',{name:/Drag orientation cube/});const old=await cube.innerHTML();await drag(page,'right');await settle(page);expect(await cube.innerHTML()).not.toEqual(old);
  const before=await state(page),r=(await cube.boundingBox())!;await page.mouse.move(r.x+65,r.y+65);await page.mouse.down();await page.mouse.move(r.x+110,r.y+90,{steps:12});await page.mouse.up();await settle(page);expect((await state(page)).quaternion).not.toEqual(before.quaternion);
  await cube.press('ArrowLeft');await settle(page);expect((await state(page)).quaternion).not.toEqual(before.quaternion);
  await cube.press('Home');await settle(page);s=await state(page);expect(s.view?.enabled).toBeFalsy();
  expect(await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(stored);
  await page.screenshot({path:'verification/camera-v2/implemented-cube.png'});
});

test('picking and building use world coordinates after orbit, pan and zoom; idle rendering sleeps',async({page})=>{
  await drag(page,'right',40,-20);await drag(page,'middle',20,20);await page.mouse.wheel(0,-50);await settle(page);
  const point=await project(page,[10,6,10]);await page.mouse.click(point.x,point.y);await expect(page.getByRole('button',{name:'Select floor 2',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Select floor 2',exact:true}).click();await page.getByRole('button',{name:'Inside building',exact:true}).click();
  await page.screenshot({path:'verification/camera-v2/interior-floor-2.png'});
  await page.getByRole('button',{name:'Build B',exact:true}).click();await page.getByRole('button',{name:'Close Structures',exact:true}).click();await view(page,'Top');
  const a=await project(page,[28.2,0,4.2]),b=await project(page,[30.2,0,6.2]);await page.mouse.move(a.x,a.y);await page.mouse.down({button:'right'});await page.mouse.move(b.x,b.y,{steps:8});await page.mouse.up({button:'right'});
  const board=await page.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));expect(board.structures.at(-1)).toMatchObject({x:28,y:4,parts:[{x:0,y:0,w:3,d:3}]});
  await settle(page);const frames=(await state(page)).frames;await page.waitForTimeout(400);expect((await state(page)).frames).toBe(frames);
});

test('exact side picking remains usable and presets preserve pan and zoom',async({page})=>{
  await drag(page,'middle',45,25);await page.mouse.wheel(0,-100);await settle(page);const before=await state(page);
  await view(page,'Front');const after=await state(page);expect(after.zoom).toBe(before.zoom);expect(after.view.offsetX).toBe(before.view.offsetX);
  const point=await project(page,[10,4,14]);await page.mouse.click(point.x,point.y);await expect(page.getByRole('button',{name:'Select floor 2',exact:true})).toBeVisible();
  const board=await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+30,point.y+20,{steps:5});await page.mouse.up();
  expect(await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(board);
});

test('cube remains outside panels and inspector at desktop and compact sizes',async({page})=>{
  for(const width of [1440,1024,768]){
    await page.setViewportSize({width,height:720});await page.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await settle(page);
    const cube=(await page.getByRole('group',{name:'Orientation cube',exact:true}).boundingBox())!,panel=(await page.getByRole('complementary',{name:'Camera',exact:true}).boundingBox())!;
    expect(cube.x).toBeGreaterThanOrEqual(panel.x+panel.width);expect(cube.x+cube.width).toBeLessThanOrEqual(width);
    await page.getByRole('button',{name:'Close Camera',exact:true}).click();
    await page.getByRole('button',{name:'Home isometric view'}).click();await settle(page);const point=await project(page,[10,6,10]);await page.mouse.click(point.x,point.y);await expect(page.getByRole('button',{name:'Close Structure',exact:true})).toBeVisible();
    const c=(await page.getByRole('group',{name:'Orientation cube',exact:true}).boundingBox())!,i=(await page.locator('.inspector').boundingBox())!;expect(c.x+c.width).toBeLessThanOrEqual(i.x);expect(c.x).toBeGreaterThan(75);
    await page.screenshot({path:`verification/camera-v2/inspector-${width}.png`});
    await page.getByRole('button',{name:'Close Structure',exact:true}).click();
  }
});

test('reduced motion and high DPR retain projection scale without a settling animation',async({browser})=>{
  const context=await browser.newContext({viewport:{width:1024,height:720},deviceScaleFactor:2,reducedMotion:'reduce'});const page=await context.newPage();await page.goto('/');await page.locator('.ruler-label').first().waitFor();await settle(page);
  await view(page,'Right');const first=await state(page);await page.waitForTimeout(250);expect((await state(page)).position).toEqual(first.position);
  expect(first.buffer[0]/first.size.width).toBeCloseTo(1.5,2);expect(first.projection[0]*first.size.width).toBeCloseTo(first.projection[5]*first.size.height,6);
  await context.close();
});

test('live battle tokens remain pickable and cube gestures leave saved board data untouched',async({page})=>{
  await page.getByRole('tab',{name:'Battle',exact:true}).click();await page.getByText('Demos and saved battles',{exact:true}).click();await page.getByRole('button',{name:'Run demo battle',exact:true}).click();
  await page.getByRole('tab',{name:'Board',exact:true}).click();await expect(page.getByRole('button',{name:'Build B',exact:true})).toBeDisabled(); await page.getByRole('tab',{name:'Battle',exact:true}).click();
  const before=await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
  await page.getByRole('button',{name:'Close Battle controls',exact:true}).click();await view(page,'Top');
  const tokens=await page.evaluate(async()=>{const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');const root=_roots.get(document.querySelector('canvas')).store.getState(),points:number[][]=[];root.scene.traverse((o:any)=>{if(o.userData.battleUnitId)points.push(o.position.toArray());});return points;});expect(tokens.length).toBeGreaterThan(0);
  const p=await project(page,tokens[0]);await page.mouse.click(p.x,p.y);await expect(page.getByTestId('selected-unit-label')).toBeVisible();
  await page.getByRole('button',{name:'Close Battle controls',exact:true}).click();const cube=page.getByRole('application',{name:/Drag orientation cube/}),r=(await cube.boundingBox())!;await page.mouse.move(r.x+65,r.y+60);await page.mouse.down();await page.mouse.move(r.x+90,r.y+85,{steps:10});await page.mouse.up();await settle(page);
  expect(await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(before);await expect(page.getByTestId('selected-unit-label')).toBeVisible();
  await page.screenshot({path:'verification/camera-v2/live-battle.png'});
});
