import {chromium} from '@playwright/test';
import {mkdir, writeFile} from 'node:fs/promises';
import {emptyBoard, sampleBoard, makeStructure, snapElement} from '../src/domain/model.ts';

// Isolated Chrome profile and synthetic fixtures; never touches the user's saves.
const baseURL=process.env.CAMERA_URL??'http://127.0.0.1:5184';
const label=process.env.CAMERA_LABEL??'before';
const output=new URL('../verification/camera-v2/',import.meta.url);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:process.env.HEADLESS==='1'});
const system=await browser.newBrowserCDPSession();
const gpu=await system.send('SystemInfo.getInfo');
const complex=emptyBoard(80,80);
for(let z=4;z<68;z+=9)for(let x=4;x<68;x+=9){const s=makeStructure(complex,'building',{x,y:z,w:5,d:6});s.floors=1+(x+z)%4;s.height=s.floors*3;complex.structures.push(s);complex.elements.push(snapElement(s,2,6,'doorway'),snapElement(s,5,3,'window'));}
const results=[];
for(const [name,board] of [['empty',emptyBoard()],['default',sampleBoard()],['complex',complex]])for(const clean of [false,true]){
 const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:Number(process.env.DPR??1)});
 await context.addInitScript(({board,clean})=>{
  localStorage.setItem('nexus.board.draft.v1',JSON.stringify(board));
  localStorage.setItem('nexus.display.v1',JSON.stringify({state:{clean,glow:1,texture:true,guides:false,view:'solid'},version:0}));
  const m=window.__cameraProfile={frames:[],refresh:[],commits:0,draws:0,longTasks:[],events:[],responses:[],submissions:[],pendingInput:null,active:false};
  for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const original=WebGL2RenderingContext.prototype[key];WebGL2RenderingContext.prototype[key]=function(...args){m.draws++;if(m.active&&m.pendingInput!==null){m.submissions.push(performance.now()-m.pendingInput);m.pendingInput=null;}return original.apply(this,args);};}
  document.addEventListener('pointermove',e=>{if(m.active&&e.buttons&&e.target instanceof HTMLCanvasElement&&m.pendingInput===null)m.pendingInput=performance.now();},true);
  new PerformanceObserver(list=>{if(m.active)m.longTasks.push(...list.getEntries().map(e=>e.duration));}).observe({type:'longtask',buffered:true});
  new PerformanceObserver(list=>{if(m.active)m.events.push(...list.getEntries().map(e=>({name:e.name,duration:e.duration,inputDelay:e.processingStart-e.startTime,processing:e.processingEnd-e.processingStart})));}).observe({type:'event',durationThreshold:16,buffered:true});
  let renderer=0;window.__REACT_DEVTOOLS_GLOBAL_HOOK__={supportsFiber:true,inject:()=>++renderer,onCommitFiberRoot:()=>{if(m.active)m.commits++;},onCommitFiberUnmount:()=>{}};
  let last=0,draws=0;
  const frame=t=>{if(m.active)m.refresh.push(t-last);if(m.active&&draws!==m.draws)m.frames.push({dt:t-last,draws:m.draws-draws});last=t;draws=m.draws;requestAnimationFrame(frame);};requestAnimationFrame(frame);
  // Event arrival to a changed projected ruler, then the following RAF. This is
  // a render-response proxy, not photon latency or automation round-trip time.
  let pending=false;
  document.addEventListener('pointermove',e=>{if(!m.active||!e.buttons||pending||!(e.target instanceof HTMLCanvasElement))return;const node=document.querySelector('.ruler-label')?.parentElement;if(!node)return;const rect=node.getBoundingClientRect(),before=[rect.x,rect.y].join(','),start=performance.now();pending=true;let tries=0;const check=()=>{if([node.getBoundingClientRect().x,node.getBoundingClientRect().y].join(',')!==before){requestAnimationFrame(()=>{m.responses.push(performance.now()-start);pending=false;});}else if(++tries<60)requestAnimationFrame(check);else pending=false;};requestAnimationFrame(check);},true);
 },{board,clean});
 const page=await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto(baseURL,{waitUntil:'domcontentloaded'});await page.locator('.ruler-label').first().waitFor({state:'attached'}).catch(async error=>{console.log(name,clean,errors,await page.locator('body').innerText());await browser.close();throw error;});await page.waitForTimeout(1800);
 const readouts=await page.locator('.terminal-readouts').innerText();if(!readouts.includes(String(board.structures.length).padStart(2,'0')))throw Error('Fixture did not load: '+readouts);
 const glInfo=await page.evaluate(()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2'),d=g.getExtension('WEBGL_debug_renderer_info'),r=c.getBoundingClientRect();return {dpr:devicePixelRatio,buffer:[c.width,c.height],display:[r.width,r.height],transform:getComputedStyle(c).transform,renderer:d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)};});
 const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
 const before=(await cdp.send('Performance.getMetrics')).metrics;
 const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));
 await page.evaluate(()=>{window.__cameraProfile.active=true;});
 for(let j=0;j<3;j++){await page.mouse.move(700,430);await page.mouse.down({button:'right'});for(let i=1;i<=40;i++){await page.mouse.move(700+i*4,430+Math.sin(i/10)*45);}await page.mouse.up({button:'right'});}
 const orbit=await page.evaluate(()=>{const m=window.__cameraProfile;m.active=false;return structuredClone(m);});
 const after=(await cdp.send('Performance.getMetrics')).metrics;
 await page.evaluate(()=>{const m=window.__cameraProfile;m.frames=[];m.refresh=[];m.longTasks=[];m.events=[];m.active=true;});
 for(let j=0;j<3;j++)for(const name of ['Camera','Structures','Board'])await page.getByRole('button',{name:`Toggle ${name} panel`,exact:true}).click();
 await page.waitForTimeout(300);
 const panels=await page.evaluate(()=>{window.__cameraProfile.active=false;return structuredClone(window.__cameraProfile);});
 await page.evaluate(()=>{const m=window.__cameraProfile;m.frames=[];m.active=true;});await page.waitForTimeout(1000);
 const idle=await page.evaluate(()=>{window.__cameraProfile.active=false;return window.__cameraProfile.frames.length;});
 const stats=xs=>{const sorted=[...xs].sort((a,b)=>a-b);return {n:xs.length,p50:sorted[Math.floor(xs.length*.5)]??null,p95:sorted[Math.floor(xs.length*.95)]??null,max:sorted.at(-1)??null};};
 const metrics=Object.fromEntries(after.filter(m=>/Duration|Count/.test(m.name)).map(m=>[m.name,m.value-(before.find(b=>b.name===m.name)?.value??0)]));
 const result={name,structures:board.structures.length,clean,glInfo,orbit:{renderedFrames:orbit.frames.length,reactCommits:orbit.commits,refreshIntervalsMs:stats(orbit.refresh),missed60HzRafSlots:orbit.refresh.reduce((n,dt)=>n+Math.max(0,Math.round(dt/16.667)-1),0),drawsPerFrame:stats(orbit.frames.map(f=>f.draws)),inputToDrawSubmissionMs:stats(orbit.submissions),responseProxyMs:stats(orbit.responses),longTasks:orbit.longTasks,metrics},panels:{events:panels.events,longTasks:panels.longTasks},idleRenderedFramesPerSecond:idle,requests,errors};results.push(result);console.log(JSON.stringify({name,clean,orbit:result.orbit,idle,errors}));
 await page.screenshot({path:new URL(`${label}-${name}-${clean?'clean':'effects'}.png`,output).pathname.replace(/^\/([A-Z]:)/,'$1')});
 await context.close();
}
await writeFile(new URL(`${label}.json`,output),JSON.stringify({label,baseURL,browser:browser.version(),headless:process.env.HEADLESS==='1',gpu:gpu.gpu,results},null,2));
await browser.close();
