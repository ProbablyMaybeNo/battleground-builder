import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {emptyBoard,makeStructure} from '../src/domain/model';

for(const count of [8,100])test(`release editor input response with ${count} structures`,async({page},info)=>{
 const board=emptyBoard(120,120);for(let i=0;i<count;i++)board.structures.push(makeStructure(board,'building',{x:(i%10)*12,y:Math.floor(i/10)*12,w:4,d:4}));
 await page.addInitScript(b=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b)),board);await page.goto('/');await expect(page.locator('canvas')).toBeVisible();
 await page.evaluate(()=>{const times:number[]=[];Object.assign(window,{releaseClickTimes:times});document.addEventListener('click',()=>{const start=performance.now();requestAnimationFrame(()=>times.push(performance.now()-start));},true);});
 for(let i=0;i<20;i++)await page.getByRole('button',{name:'Toggle grid visibility',exact:true}).click();
 const times=await page.evaluate(()=>new Promise<number[]>(resolve=>requestAnimationFrame(()=>resolve((window as unknown as {releaseClickTimes:number[]}).releaseClickTimes))));
 expect(times).toHaveLength(20);const p95=times.sort((a,b)=>a-b)[19],budget=count===8?150:250;await writeFile(info.outputPath('editor-input.json'),JSON.stringify({structures:count,samples:times.length,p95Ms:p95,budgetMs:budget,measure:'DOM click dispatch to next animation frame'},null,2));expect(p95).toBeLessThanOrEqual(budget);
});
