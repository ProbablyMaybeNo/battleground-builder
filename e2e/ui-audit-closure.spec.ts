import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {emptyBoard,makeStructure} from '../src/domain/model';
import {SIDE_PANELS,closeFieldGuide,openFieldGuide,panelToggle} from './panels';

test('panel keyboard order, Escape, disclosure and scroll position survive navigation',async({page})=>{
  await page.setViewportSize({width:1024,height:600});await page.goto('/');
  const camera=page.getByRole('button',{name:'Toggle Camera panel',exact:true});
  await camera.focus();await page.keyboard.press('Enter');
  await expect(page.getByRole('button',{name:'Close Camera',exact:true})).toBeFocused();
  await page.keyboard.press('Tab');await expect(page.getByRole('button',{name:'Isometric',exact:true})).toBeFocused();
  await page.getByText('Guides',{exact:true}).click();
  const region=page.locator('.side-panel :is(.panel-content, .lib-body)');
  await region.evaluate(e=>e.scrollTop=e.scrollHeight);
  const scroll=await region.evaluate(e=>e.scrollTop);
  await page.getByRole('button',{name:'Toggle Objects panel'}).click();
  await camera.click();
  await expect.poll(()=>region.evaluate(e=>e.scrollTop)).toBe(scroll);
  await expect(page.locator('details').filter({has:page.getByText('Guides',{exact:true})})).not.toHaveAttribute('open');
  await page.keyboard.press('Escape');await expect(page.locator('.side-panel')).toHaveCount(0);await expect(camera).toBeFocused();
});

test('compact selection handoff preserves selected objects and avoids competing panels',async({page})=>{
  await page.setViewportSize({width:768,height:600});await page.goto('/');
  await page.getByRole('button',{name:'Toggle Structures panel'}).click();
  await page.getByRole('button',{name:/On board/}).click();
  await page.getByRole('button',{name:/Relay station/}).click();
  await expect(page.locator('.inspector')).toBeHidden();
  await page.getByRole('button',{name:/Edit selection/}).click();
  await expect(page.locator('.side-panel')).toHaveCount(0);await expect(page.locator('.inspector')).toBeVisible();
  const bounds=(await page.locator('.inspector').boundingBox())!;expect(bounds.x).toBeGreaterThan(76);expect(bounds.x+bounds.width).toBeLessThanOrEqual(768);
  await page.screenshot({path:'verification/ux-closure-selection.png',animations:'disabled'});
});

test('empty board guidance and compact information expose direct next actions',async({page})=>{
  await page.addInitScript(board=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board)),emptyBoard());
  await page.setViewportSize({width:768,height:600});await page.goto('/');
  await expect(page.getByRole('region',{name:'Start your board'})).toBeVisible();
  await page.getByText('Board info',{exact:true}).click();
  await expect(page.locator('.board-information')).toContainText('36');
  await page.keyboard.press('Escape');await expect(page.locator('.board-information')).not.toHaveAttribute('open');
  await page.getByRole('button',{name:'Set board',exact:true}).click();await expect(page.getByLabel('Board name',{exact:true})).toBeVisible();
  // The Guide opens as a modal dialog, not a complementary landmark.
  await page.getByRole('button',{name:'Open Field Guide',exact:true}).click();await expect(page.locator('.help-drawer')).toBeVisible();
});

test('many structures retain readable names, selection and list position',async({page})=>{
  const board=emptyBoard();
  board.structures=Array.from({length:100},(_,i)=>{const s=makeStructure(board,'building',{x:(i%10)*3,y:Math.floor(i/10)*3,w:2,d:2});s.name=`Structure ${String(i).padStart(3,'0')} ${'Long descriptive name '.repeat(6)}`;return s;});
  await page.addInitScript(value=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(value)),board);
  await page.setViewportSize({width:1024,height:600});await page.goto('/');
  await page.getByRole('button',{name:'Toggle Structures panel'}).click();await page.getByRole('button',{name:/On board/}).click();
  const last=page.getByRole('button',{name:/Structure 099/});await last.click();await expect(last).toHaveAttribute('aria-pressed','true');
  const content=page.locator('.side-panel :is(.panel-content, .lib-body)');expect(await content.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  const position=await content.evaluate(e=>e.scrollTop);
  await page.getByRole('button',{name:'Toggle Camera panel'}).click();await page.getByRole('button',{name:'Toggle Structures panel'}).click();
  await expect.poll(()=>content.evaluate(e=>e.scrollTop)).toBe(position);await expect(last).toHaveAttribute('aria-pressed','true');
});

for(const clean of [true,false])test(`panels and authoring dialogs pass accessibility checks in ${clean?'clean':'maximum glow'} display`,async({page})=>{
  await page.setViewportSize({width:clean?1440:1024,height:720});
  await page.addInitScript(clean=>sessionStorage.setItem('nexus.display.v1',JSON.stringify({state:{view:'solid',glow:2,texture:true,clean,guides:false},version:0})),clean);
  await page.goto('/');
  const violations:unknown[]=[];
  for(const name of SIDE_PANELS){
    await panelToggle(page,name).click();
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    violations.push(...result.violations.map(v=>({panel:name,id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
  }
  await openFieldGuide(page);
  const guideResult=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  violations.push(...guideResult.violations.map(v=>({panel:'Field guide',id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
  await closeFieldGuide(page);
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  for(const kind of ['stat','faction','unit','team','equipment']){
    await page.getByRole('tab',{name:'Library',exact:true}).click();
    await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp('^'+(kind==='equipment'?'Equipment':kind+'s'),'i')}).click();
    await page.getByRole('button',{name:`New ${kind}`,exact:true}).click();
    await expect(page.getByRole('button',{name:`Save ${kind}`,exact:true})).toBeVisible();
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    violations.push(...result.violations.map(v=>({editor:kind,id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
    // Escape on the unsaved editor opens the prompt, which is the Library's dialog now.
    await page.keyboard.press('Escape');
    const prompt=page.getByRole('dialog',{name:/^Save changes to /});await expect(prompt).toBeVisible();
    await prompt.getByRole('button',{name:'Discard',exact:true}).click();await expect(prompt).toHaveCount(0);
  }
  expect(violations).toEqual([]);
});
