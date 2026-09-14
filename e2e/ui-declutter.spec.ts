import {test,expect} from '@playwright/test';

test('interface uses the loaded font, black surfaces and consistent action semantics',async({page})=>{
  await page.goto('/');await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.fonts.check('400 14px "JetBrains Mono"'))).toBe(true);
  const green='rgb(128, 255, 0)',red='rgb(255, 98, 98)',blue='rgb(130, 186, 255)';
  await expect(page.locator('.save-button')).toHaveCSS('color',green);
  await page.getByRole('button',{name:'Toggle Board panel'}).click();
  await expect(page.locator('.side-panel')).toHaveCSS('background-color','rgb(0, 0, 0)');
  await expect(page.getByRole('button',{name:'Clear board',exact:true})).toHaveCSS('color',red);
  await page.getByText('New board · dimensions',{exact:true}).click();
  await expect(page.getByRole('button',{name:'Create blank board',exact:true})).toHaveCSS('color',green);
  await expect(page.getByRole('button',{name:'Close Board settings',exact:true})).toHaveCSS('color',red);
  await expect(page.getByText('Board files',{exact:true})).toHaveCSS('color',blue);
  await page.getByRole('button',{name:'Toggle Camera panel'}).click();
  const toggle=page.getByRole('switch',{name:/Selection guides/});
  await expect(toggle.locator('.toggle')).toHaveCSS('border-top-color',red);
  await toggle.click();await expect(toggle).toHaveAttribute('aria-checked','true');
  await expect(toggle.locator('.toggle')).toHaveCSS('border-top-color',green);
  for(const panel of ['Board','Structures','Objects','Mechanics','Library','Battle','Field guide']){
    await page.getByRole('button',{name:panel==='Field guide'?'Toggle Field guide':`Toggle ${panel} panel`,exact:true}).click();
    const wrong=await page.locator('.app').evaluate(app=>Array.from(app.querySelectorAll('*')).filter(el=>el.getClientRects().length&&Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent?.trim())).filter(el=>!getComputedStyle(el).fontFamily.startsWith('"JetBrains Mono"')).map(el=>el.textContent?.slice(0,80)));
    expect(wrong,panel).toEqual([]);
  }
});

test('secondary tools stay discoverable while main tasks remain concise',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Toggle Board panel'}).click();
  await expect(page.getByRole('button',{name:'Load browser save',exact:true})).toBeHidden();
  await page.getByText('Board files',{exact:true}).click();await expect(page.getByRole('button',{name:'Load browser save',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Toggle Battle panel'}).click();
  await expect(page.getByRole('button',{name:'Open game library',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Run demo battle',exact:true})).toBeHidden();
  await page.getByText('Demos and saved battles',{exact:true}).click();await expect(page.getByRole('button',{name:'Run demo battle',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Toggle Field guide'}).click();
  await expect(page.locator('.side-panel details[open]')).toHaveCount(1);
  await page.getByText('Keyboard & camera',{exact:true}).click();await expect(page.getByText('Ctrl / ⌘ D',{exact:true})).toBeVisible();
});

test('long names wrap while editing and resize without losing the draft',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Toggle Library panel'}).click();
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
  for(const panel of ['Board','Structures','Objects','Camera','Mechanics','Library','Battle','Field guide']){
    await page.getByRole('button',{name:panel==='Field guide'?'Toggle Field guide':`Toggle ${panel} panel`,exact:true}).click();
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
