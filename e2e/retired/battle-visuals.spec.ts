import {openLoad} from './panels';
import {test,expect} from '@playwright/test';

test('movement interpolates, target expires, ownership and feed follow live state',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/');
 await page.getByRole('tab',{name:'Battle',exact:true}).click();
 await openLoad(page,'demos');
 await page.getByRole('button',{name:'Run demo battle',exact:true}).click();
 const samples=await page.evaluate(async()=>{
  const {useCombat}=await import('/src/state/combat.ts');
  const {useBattleVisuals}=await import('/src/state/battleVisuals.ts');
  const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');
  const root=_roots.get(document.querySelector('canvas')).store.getState();
  const actor=useCombat.getState().runtime!.setup.units[0];
  const find=()=>{let token:any;root.scene.traverse((object:any)=>{if(object.userData.battleUnitId===actor.id)token=object;});return token;};
  const before=find().position.x;
  await useCombat.getState().dispatch({type:'move',actorId:actor.id,destination:{x:6,y:10,z:0}});
  const frames:number[]=[];
  for(let i=0;i<12;i++){await new Promise(resolve=>requestAnimationFrame(()=>resolve(0)));frames.push(find().position.x);}
  const visual=useBattleVisuals.getState().visual;
  await new Promise(resolve=>setTimeout(resolve,500));
  return {before,frames,end:find().position.x,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,path:visual?.movement?.path?.map(point=>point.x)??null,actual:useCombat.getState().runtime!.setup.units[0].position!.x};
 });
 expect(samples.actual,JSON.stringify(samples)).toBe(6);
 expect(samples.end,JSON.stringify(samples)).toBe(6);
 expect(samples.frames.some(x=>x>samples.before+0.05&&x<5.95),JSON.stringify(samples)).toBe(true);
 const feed=page.getByRole('complementary',{name:'Live battle feed'});
 await expect(feed).toContainText('move resolved');
 const cueSeen=await page.evaluate(async()=>{
  const {useCombat}=await import('/src/state/combat.ts');
  const {useBattleVisuals}=await import('/src/state/battleVisuals.ts');
  const appeared=new Promise<boolean>(resolve=>{
   const observer=new MutationObserver(()=>{
    if(![...document.querySelectorAll('.battle-scene-label')].some(node=>node.textContent==='Target · Raider scout'))return;
    observer.disconnect();clearTimeout(timer);resolve(true);
   });
   observer.observe(document.body,{subtree:true,childList:true,characterData:true});
   const timer=setTimeout(()=>{observer.disconnect();resolve(false);},4000);
  });
  const runtime=structuredClone(useCombat.getState().runtime!);runtime.objectiveOwner='cyan';useCombat.setState({runtime});
  useBattleVisuals.setState({visual:{battleId:runtime.id,seq:99,started:performance.now(),target:{from:{x:6,y:10,z:0},to:{x:20,y:10,z:0},name:'Raider scout'}}});
  return appeared;
 });
 await expect(feed).toContainText('Cyan Wardens');
 expect(cueSeen).toBe(true);
 await page.screenshot({path:info.outputPath('battle-effects.png')});
 await expect(page.getByText('Target · Raider scout',{exact:true})).toHaveCount(0,{timeout:4000});
 await page.getByRole('button',{name:/Battle feed · Round/}).click();
 await expect(page.getByRole('list',{name:'Recent battle actions'})).toBeHidden();
 expect(errors).toEqual([]);
});

test('reduced motion snaps units to the resolved position',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 const result=await page.evaluate(async()=>{
  const {useCombat}=await import('/src/state/combat.ts');const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');
  useCombat.getState().demo();await new Promise(resolve=>setTimeout(resolve,200));
  const actor=useCombat.getState().runtime!.setup.units[0];
  await useCombat.getState().dispatch({type:'move',actorId:actor.id,destination:{x:6,y:10,z:0}});
  await new Promise(resolve=>setTimeout(resolve,100));
  let x=0;_roots.get(document.querySelector('canvas')).store.getState().scene.traverse((object:any)=>{if(object.userData.battleUnitId===actor.id)x=object.position.x;});return x;
 });expect(result).toBe(6);
});
