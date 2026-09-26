import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:false});
try {
 for(const [label,url] of [['before','http://127.0.0.1:5184'],['after','http://127.0.0.1:5186']]){
  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('.ruler-label').first().waitFor();
  await page.mouse.move(700,420);await page.mouse.down({button:'right'});await page.mouse.move(825,485,{steps:20});await page.mouse.up({button:'right'});await page.waitForTimeout(700);
  await page.mouse.move(700,420);await page.mouse.down({button:'middle'});await page.mouse.move(765,460,{steps:10});await page.mouse.up({button:'middle'});await page.mouse.wheel(0,-160);await page.waitForTimeout(200);
  const points=()=>page.locator('.ruler-label').evaluateAll(nodes=>{const c=document.querySelector('canvas').getBoundingClientRect();return nodes.map(n=>{const r=n.getBoundingClientRect();return [r.x+r.width/2-c.x-c.width/2,r.y+r.height/2-c.y-c.height/2];});});
  const before=await points();await page.setViewportSize({width:1024,height:720});await page.waitForTimeout(300);const after=await points();
  const result={label,before,after,maxPixelDisplacement:Math.max(...before.map((p,i)=>Math.hypot(p[0]-after[i][0],p[1]-after[i][1]))),measure:'Projected ground ruler positions relative to viewport centre; unchanged means pose, pixel scale and pan preserved.'};
  await writeFile(`verification/camera-v2/resize-${label}.json`,JSON.stringify(result,null,2));console.log(result);await context.close();
 }
}finally{await browser.close();}
