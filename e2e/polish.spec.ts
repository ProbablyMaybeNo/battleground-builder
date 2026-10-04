import {test,expect} from '@playwright/test';
import {emptyBoard,makeStructure,snapElement} from '../src/domain/model';
import {SIDE_PANELS,closeFieldGuide,openFieldGuide} from './panels';
for(const width of [1440,1024])test(`final panel review at ${width}`,async({page:p})=>{
 await p.setViewportSize({width,height:800});const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 const b=emptyBoard();b.name='Terminal typography and panel review';const a=makeStructure(b,'building',{x:6,y:8,w:6,d:8});a.id='review-a';a.name='Communications and Operations Headquarters';a.floors=12;a.height=36;b.structures.push(a);const c=makeStructure(b,'building',{x:20,y:18,w:6,d:8});c.id='review-b';b.structures.push(c);
 await p.addInitScript(board=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board)),b);await p.goto('/');await p.evaluate(()=>document.fonts.ready);
 // Reference images must use the shipped font, not a fallback after a failed asset load.
 expect(await p.evaluate(()=>[...document.fonts].filter(f=>f.family==='JetBrains Mono').map(f=>f.status))).toEqual(['loaded','loaded']);
 const shot=async(name:string)=>{await expect(p.locator('html')).toHaveJSProperty('scrollWidth',width);await expect(p).toHaveScreenshot(`${width}-${name}.png`,{animations:'disabled',maxDiffPixelRatio:0.025});};
 for(const name of ['Board','Structures','Objects','Camera']){
  await p.getByRole('button',{name:`Toggle ${name} panel`,exact:true}).click();await shot(name.toLowerCase().replace(' ','-'));
  const content=p.locator('.side-panel .panel-content');expect(await content.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  if(name==='Camera'){await p.getByRole('switch',{name:/Selection guides/}).scrollIntoViewIfNeeded();await shot('display-controls');}
 }
 const guide=await openFieldGuide(p);await shot('field-guide');
 expect(await guide.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await closeFieldGuide(p);
 await p.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();await p.getByRole('button',{name:/On board/}).click();await p.getByRole('button',{name:/Communications and Operations/}).click();await p.getByRole('button',{name:'Close Structures',exact:true}).click();
 await shot('long-name');await p.getByRole('button',{name:'Select floor 12',exact:true}).click();await expect(p.getByRole('button',{name:'Select floor 12',exact:true})).toHaveAttribute('aria-pressed','true');
 await p.getByText('Dimensions & appearance',{exact:true}).click();await p.getByRole('spinbutton',{name:'Footprint width',exact:true}).scrollIntoViewIfNeeded();await shot('expanded-properties');
 expect(await p.locator('.inspector .panel-content').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await p.keyboard.press('Escape');await p.keyboard.press('Control+a');await expect(p.getByText(/JOIN BLOCKED/)).toBeVisible();await shot('join-warning');expect(errors).toEqual([]);
});


for(const width of [1440,1024])test(`element and marker panels at ${width}`,async({page:p})=>{
 await p.setViewportSize({width,height:800});const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 const b=emptyBoard();const s=makeStructure(b,'building',{x:6,y:8,w:6,d:8});s.id='element-parent';s.name='Communications and Operations Headquarters';b.structures=[s];const e=snapElement(s,2,0,'doorway',1);e.id='review-door';b.elements=[e];
 await p.addInitScript(board=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board)),b);await p.goto('/');await p.evaluate(()=>document.fonts.ready);
 // Reference images must use the shipped font, not a fallback after a failed asset load.
 expect(await p.evaluate(()=>[...document.fonts].filter(f=>f.family==='JetBrains Mono').map(f=>f.status))).toEqual(['loaded','loaded']);await p.keyboard.press('Control+a');await p.getByText('Attached elements',{exact:true}).click();await p.getByRole('button',{name:/Doorway.*Floor 1/}).click();
 expect((await p.locator('.scene-label').boundingBox())!.width).toBeGreaterThan(60);
 await expect(p).toHaveScreenshot(`${width}-element.png`,{animations:'disabled',maxDiffPixelRatio:.001});expect(await p.locator('.inspector .panel-content').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 const m=emptyBoard();m.markers=[{id:'review-marker',name:'Eastern deployment and reinforcement staging area',type:'deployment',x:8,y:8,w:8,d:6,color:'#68e8ee',notes:'Deployment notes remain readable and editable. The panel must scroll without hiding its fixed action buttons.'}];
 await p.getByRole('button',{name:'Toggle Board panel',exact:true}).click();await p.getByLabel('Import board file').setInputFiles({name:'markers.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(m))});await p.getByRole('button',{name:'Close Board settings',exact:true}).click();await p.keyboard.press('Control+a');await expect(p.getByLabel('Marker notes')).toHaveValue(m.markers[0].notes);await expect(p).toHaveScreenshot(`${width}-marker.png`,{animations:'disabled',maxDiffPixelRatio:.001});expect(await p.locator('.inspector .panel-content').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);expect(errors).toEqual([]);
});

