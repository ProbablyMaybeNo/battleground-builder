import {chromium} from 'playwright';
import fs from 'node:fs';
fs.mkdirSync('verification/audit-review',{recursive:true});
const browser=await chromium.launch({channel:'chrome'});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});const results=[];
await page.goto('http://127.0.0.1:5173/');await page.evaluate(()=>document.fonts.ready);
for(const size of [{width:1440,height:900},{width:1024,height:720},{width:768,height:480}]){
 await page.setViewportSize(size);
 for(const name of ['Board','Structures','Objects','Camera','Mechanics','Library','Battle','Field guide']){
  await page.getByRole('button',{name:name==='Field guide'?'Toggle Field guide':`Toggle ${name} panel`,exact:true}).click();
  const panel=page.locator('.side-panel');
  results.push({size,name,text:await panel.innerText(),metrics:await panel.evaluate(e=>{const c=e.querySelector('.panel-content');return {height:c.clientHeight,scrollHeight:c.scrollHeight,width:c.clientWidth,scrollWidth:c.scrollWidth,font:getComputedStyle(c).fontFamily,buttons:[...e.querySelectorAll('button')].filter(x=>x.getClientRects().length).map(x=>({text:x.innerText,label:x.getAttribute('aria-label'),color:getComputedStyle(x).color,disabled:x.disabled}))}})});
  await page.screenshot({path:`verification/audit-review/${size.width}-${name.replace(' ','-')}.png`});
 }
}
await page.setViewportSize({width:1024,height:720});await page.getByRole('button',{name:'Toggle Library panel'}).click();
for(const kind of ['Stat','Faction','Unit','Team','equipment']){
 await page.getByRole('button',{name:`New ${kind}`,exact:true}).click();const d=page.getByRole('dialog');results.push({dialog:kind,text:await d.innerText(),metrics:await d.evaluate(e=>({height:e.clientHeight,scrollHeight:e.querySelector('.authoring-body').scrollHeight,fields:e.querySelectorAll('input,select,textarea').length}))});await page.screenshot({path:`verification/audit-review/dialog-${kind}.png`});await page.keyboard.press('Escape');
}
await page.getByRole('button',{name:'Toggle Mechanics panel'}).click();await page.getByRole('button',{name:'New mechanic',exact:true}).click();results.push({dialog:'Mechanic',text:await page.getByRole('dialog').innerText()});await page.screenshot({path:'verification/audit-review/dialog-mechanic.png'});await page.keyboard.press('Escape');
await page.getByRole('button',{name:'Toggle Battle panel'}).click();await page.getByText('Demos and saved battles',{exact:true}).click();await page.getByRole('button',{name:'Run demo battle',exact:true}).click();results.push({liveBattle:true,text:await page.locator('.side-panel').innerText(),metrics:await page.locator('.side-panel .panel-content').evaluate(e=>({height:e.clientHeight,scrollHeight:e.scrollHeight}))});await page.screenshot({path:'verification/audit-review/live-battle.png'});
fs.writeFileSync('verification/audit-review/observations.json',JSON.stringify({results,errors},null,2));await browser.close();
