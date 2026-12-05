import {test,expect} from '@playwright/test';
import {SIDE_PANELS,closeFieldGuide,openFieldGuide,panelToggle} from './panels';

test('interface uses the loaded font, black surfaces and consistent action semantics',async({page})=>{
  await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.fonts.check('400 14px "JetBrains Mono"'))).toBe(true);
  // Chrome tokens (src/ui/tokens.css): lime primary with black text, red only for destructive actions, cyan tertiary.
  const lime='rgb(201, 255, 0)',black='rgb(0, 0, 0)',white='rgb(255, 255, 255)',red='rgb(255, 31, 53)',cyan='rgb(0, 236, 255)',green='rgb(0, 255, 113)',control='rgb(110, 110, 110)';
  await expect(page.locator('.save-button')).toHaveCSS('color',black);
  await expect(page.locator('.save-button')).toHaveCSS('background-color',lime);
  await page.getByRole('button',{name:'Toggle Board panel'}).click();
  await expect(page.locator('.side-panel')).toHaveCSS('background-color','rgb(0, 0, 0)');
  await expect(page.getByRole('button',{name:'Clear board',exact:true})).toHaveCSS('color',red);
  await page.getByText('New board · dimensions',{exact:true}).click();
  await expect(page.getByRole('button',{name:'Create blank board',exact:true})).toHaveCSS('background-color',lime);
  await expect(page.getByRole('button',{name:'Close Board settings',exact:true})).toHaveCSS('color',white);
  await expect(page.getByText('Board files',{exact:true})).toHaveCSS('color',cyan);
  await page.getByRole('button',{name:'Toggle Camera panel'}).click();
  const toggle=page.getByRole('switch',{name:/Selection guides/});
  await expect(toggle.locator('.toggle')).toHaveCSS('border-top-color',control);
  await toggle.click();await expect(toggle).toHaveAttribute('aria-checked','true');
  await expect(toggle.locator('.toggle')).toHaveCSS('border-top-color',green);
  for(const panel of ['Board','Structures','Objects','Mechanics','Library','Battle']){
    await panelToggle(page,panel).click();
    const wrong=await page.locator('.app').evaluate(app=>Array.from(app.querySelectorAll('*')).filter(el=>el.getClientRects().length&&Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent?.trim())).filter(el=>!/^"(JetBrains Mono|IBM Plex Sans)"/.test(getComputedStyle(el).fontFamily)).map(el=>el.textContent?.slice(0,80)));
    expect(wrong,panel).toEqual([]);
  }
});

test('error messages are outlined in the danger colour',async({page})=>{
  await page.goto('/');await page.getByRole('tab',{name:'Mechanics',exact:true}).click();
  await page.getByRole('button',{name:/new mechanic/i}).first().click();
  const dialog=page.getByRole('dialog');await dialog.getByLabel(/mechanic name|^name/i).first().fill('');
  await dialog.getByRole('button',{name:/save mechanic in this browser/i}).click();
  const error=dialog.locator('.hazard-note[role=alert]');
  for(const side of ['top','left'])await expect(error).toHaveCSS(`border-${side}-color`,'rgb(255, 31, 53)');
  await expect(error).toHaveCSS('border-left-width','3px');
});

test('structure icons turn black on lime selected rows',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();
  const types=page.locator('.side-panel .catalog-pick');
  await expect(types).toHaveCount(11);
  for(const row of await types.all()){
    await row.click();await expect(row).toHaveAttribute('aria-pressed','true');
    await expect(row.locator('svg')).toHaveCSS('stroke','rgb(0, 0, 0)');
  }
});

test('secondary tools stay discoverable while main tasks remain concise',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Toggle Board panel'}).click();
  await expect(page.getByRole('button',{name:'Load browser save',exact:true})).toBeHidden();
  await page.getByText('Board files',{exact:true}).click();await expect(page.getByRole('button',{name:'Load browser save',exact:true})).toBeVisible();
  await page.getByRole('tab',{name:'Battle',exact:true}).click();
  await expect(page.getByRole('button',{name:'Open game library',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Run demo battle',exact:true})).toBeHidden();
  await page.getByText('Demos and saved battles',{exact:true}).click();await expect(page.getByRole('button',{name:'Run demo battle',exact:true})).toBeVisible();
  // The Guide is a Help drawer, and its content is split into a reference view
  // and a getting-started view rather than a "Keyboard & camera" disclosure.
  // The point of this check is unchanged: the shortcut reference is reachable
  // without hunting for it.
  const guide=await openFieldGuide(page);
  await guide.getByRole('tab',{name:'Guide reference',exact:true}).click();
  await expect(guide.locator('details[open]')).toHaveCount(1);
  await guide.getByText('Shortcuts, terms, and troubleshooting',{exact:true}).click();
  const shortcuts=guide.locator('.guide-shortcuts');
  await shortcuts.scrollIntoViewIfNeeded();
  await expect(shortcuts.getByRole('heading',{name:'Shortcuts',exact:true})).toBeVisible();
  await expect(shortcuts.getByText('Ctrl/⌘ Z',{exact:true})).toBeVisible();
  await closeFieldGuide(page);
});

test('a long name in the Library editor survives resizing and Escape without widening the layout',async({page})=>{
  await page.goto('/');await page.getByRole('tab',{name:'Library',exact:true}).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();await page.getByRole('button',{name:'New unit',exact:true}).click();
  const name=page.getByLabel('Profile name',{exact:true});
  const draft='Communications and reinforcement operations headquarters '.repeat(3);
  await name.fill(draft);
  for(const width of [1440,768,600]){
    await page.setViewportSize({width,height:600});
    await expect.poll(()=>page.locator('.side-panel :is(.lib-body, .lib-body .ui-panel, .lib-scroll, .lib-footer)').evaluateAll(nodes=>nodes.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className))).toEqual([]);
    await expect(name).toHaveValue(draft);
  }
  await name.press('Escape');await page.getByRole('dialog',{name:/^Save changes to /}).getByRole('button',{name:'Keep editing',exact:true}).click();await expect(name).toHaveValue(draft);
});

// Not yet rewritten, so this fails on M2: wrapping while editing has no M2 equivalent, because the
// Library name field is now a single-line input.
test('long names wrap while editing and resize without losing the draft',async({page})=>{
  await page.goto('/');await page.getByRole('tab',{name:'Library',exact:true}).click();
  await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:/^Units/}).click();await page.getByRole('button',{name:'New Unit',exact:true}).click();
  const name=page.getByRole('dialog').getByLabel('Profile name',{exact:true});
  const draft='Communications and reinforcement operations headquarters '.repeat(3);
  await name.fill(draft);
  for(const width of [1440,768,600]){
    await page.setViewportSize({width,height:600});
    await expect.poll(()=>name.evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1)).toBe(true);
    await expect(name).toHaveValue(draft);
  }
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'New Unit',exact:true}).click();await expect(name).toHaveValue(draft);
});

for(const width of [1440,1024,768])test(`control labels fit without horizontal clipping at ${width}`,async({page})=>{
  await page.setViewportSize({width,height:600});await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  for(const panel of SIDE_PANELS){
    await panelToggle(page,panel).click();
    const clipped=await page.locator('.app').evaluate(app=>{
      const failures:string[]=[];
      for(const el of app.querySelectorAll('button,summary')){
        if(!el.getClientRects().length)continue;
        const owner=el.getBoundingClientRect();if(!owner.width)continue;
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node:Node|null;
        while((node=walker.nextNode())){
          if(!node.textContent?.trim())continue;
          const range=document.createRange();range.selectNodeContents(node);
          for(const rect of range.getClientRects())if(rect.width&& (rect.left<owner.left-1||rect.right>owner.right+1)){failures.push(el.textContent?.trim().slice(0,100)??'');break;}
        }
      }
      return [...new Set(failures)];
    });
    expect(clipped,panel).toEqual([]);
    await page.screenshot({path:`verification/declutter-${width}-${panel.replace(' ','-')}.png`});
  }
  expect(errors).toEqual([]);
});
