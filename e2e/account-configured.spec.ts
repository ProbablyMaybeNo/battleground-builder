import {test,expect} from '@playwright/test';

test('configured subscribed account can save an individual cloud board',async({page})=>{
  test.skip(!process.env.VITE_SUPABASE_URL,'Set dummy VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to run the mocked provider flow.');
  const userId='12345678-1234-1234-1234-123456789abc';
  const email='pilot@example.test';
  const user={id:userId,aud:'authenticated',role:'authenticated',email,app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-01-01T00:00:00Z',email_confirmed_at:'2026-01-01T00:00:00Z'};
  const session={access_token:'test-access-token-0123456789',token_type:'bearer',expires_in:3600,expires_at:Date.now()/1000+3600,refresh_token:'test-refresh-token',user};
  let storedBoard:Record<string,unknown>|null=null;
  let storedWorkspace:Record<string,unknown>|null=null,uploadedWorkspacePath='';
  const apiOrigin=new URL(process.env.VITE_SUPABASE_URL!).origin;
  await page.route(`${apiOrigin}/**`,async route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname;
    const cors={'access-control-allow-origin':new URL(page.url()).origin,'access-control-allow-methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','access-control-allow-headers':'apikey,authorization,content-type,x-client-info,prefer','access-control-max-age':'86400'};
    if(request.method()==='OPTIONS'){await route.fulfill({status:204,headers:cors});return;}
    if(path==='/auth/v1/signup'){
      await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify({user,session:null})});return;
    }
    if(path==='/auth/v1/token'){
      await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(session)});return;
    }
    if(path==='/auth/v1/user'){
      await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(user)});return;
    }
    if(path==='/rest/v1/account_entitlements'&&request.method()==='GET'){
      await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify([{status:'active',current_period_end:'2099-01-01T00:00:00Z'}])});return;
    }
    if(path==='/rest/v1/account_saved_items'&&request.method()==='GET'){
      await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(storedBoard?[storedBoard]:[])});return;
    }
    if(path==='/rest/v1/account_workspace_saves'&&request.method()==='GET'){
      await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(storedWorkspace?[storedWorkspace]:[])});return;
    }
    if(path==='/rest/v1/account_workspace_saves'&&request.method()==='POST'){
      const body=request.postDataJSON() as Record<string,unknown>;
      storedWorkspace={...body,id:'32345678-1234-1234-1234-123456789abc',created_at:'2026-10-02T12:05:00Z'};
      await route.fulfill({status:201,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(storedWorkspace)});return;
    }
    if(path.startsWith('/storage/v1/object/account-workspaces/')&&request.method()==='POST'){
      uploadedWorkspacePath=path;await route.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify({Key:path})});return;
    }
    if(path==='/rest/v1/account_saved_items'&&request.method()==='POST'){
      const body=request.postDataJSON() as Record<string,unknown>;
      storedBoard={...body,id:'22345678-1234-1234-1234-123456789abc',created_at:'2026-10-02T12:00:00Z',updated_at:'2026-10-02T12:00:00Z'};
      await route.fulfill({status:201,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(storedBoard)});return;
    }
    await route.fulfill({status:404,headers:{...cors,'content-type':'application/json'},body:JSON.stringify({message:`Unmocked endpoint ${request.method()} ${path}`})});
  });

  await page.goto('/');
  await page.getByRole('button',{name:'Sign in or create an account'}).click();
  await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeEnabled();
  await expect(page.getByText(/Google sign-in is not set up yet/)).toBeVisible();
  await page.getByRole('button',{name:'Create an account',exact:true}).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('a-long-test-password-123');
  await page.getByRole('button',{name:'Create account'}).click();
  await expect(page.getByRole('status').filter({hasText:'Check your email'})).toBeVisible();
  await page.getByRole('button',{name:'Already have an account? Sign in'}).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('a-long-test-password-123');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button',{name:`Account: ${email}`}).click();
  await expect(page.getByRole('dialog',{name:'Your account'})).toBeVisible();
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  await expect(page.getByRole('button',{name:'Save this board'})).toBeVisible();
  await page.getByRole('button',{name:'Save this board'}).click();
  await expect(page.getByRole('status').filter({hasText:'Board saved to your account'})).toBeVisible();
  expect(storedBoard?.owner_id).toBe(userId);
  expect(storedBoard?.item_type).toBe('board');
      expect(storedBoard?.payload).toBeTruthy();
  await page.getByRole('button',{name:'SAVE EVERYTHING'}).click();
  await expect(page.getByRole('status').filter({hasText:'Everything in this session was saved'})).toBeVisible();
  expect(uploadedWorkspacePath).toContain(`/storage/v1/object/account-workspaces/${userId}/`);
  expect(storedWorkspace?.owner_id).toBe(userId);
  expect(storedWorkspace?.object_path).toBeTruthy();
});
