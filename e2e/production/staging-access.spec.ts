import {expect,request,test} from '@playwright/test';

/**
 * Regression tests for the staging access gate.
 *
 * The defect: a missing username OR a missing password opened the site. A
 * staging deployment whose secret failed to reach the dashboard would come up
 * public, silently. The server now refuses to start on a half-configured gate,
 * and `ACCESS_MODE=protected` refuses to start without valid credentials.
 *
 * Needs a container started with ACCESS_MODE=protected. Provide:
 *   PROTECTED_BASE_URL, PROTECTED_USER, PROTECTED_PASSWORD
 */

const BASE=process.env.PROTECTED_BASE_URL ?? '';
const USER=process.env.PROTECTED_USER ?? '';
const PASSWORD=process.env.PROTECTED_PASSWORD ?? '';

test.describe('protected staging',()=>{
 test.skip(!BASE,'set PROTECTED_BASE_URL, PROTECTED_USER and PROTECTED_PASSWORD to run these');

 /** Every surface a visitor could reach. Only /healthz is deliberately open. */
 const guarded=[
  {path:'/',what:'the application page'},
  {path:'/index.html',what:'the page by filename'},
  {path:'/build-info.json',what:'the build metadata'},
  {path:'/licenses.txt',what:'a static text asset'},
  {path:'/api/version',what:'the version API'},
  {path:'/api/simulation/check',what:'the simulation API'},
  {path:'/readyz',what:'the readiness probe, which starts Python'},
  {path:'/some/deep/link',what:'a single-page-app deep link'},
  {path:'/assets/does-not-exist.js',what:'a missing asset'},
 ];

 for(const {path,what} of guarded){
  test(`refuses ${what} without credentials`,async()=>{
   const anonymous=await request.newContext({baseURL:BASE});
   try{
    const response=await anonymous.get(path);
    expect(response.status(),`${path} was reachable without credentials`).toBe(401);
    expect(response.headers()['www-authenticate']).toContain('Basic');
   }finally{await anonymous.dispose();}
  });
 }

 test('refuses a POST to the simulation API without credentials',async()=>{
  const anonymous=await request.newContext({baseURL:BASE});
  try{
   const response=await anonymous.post('/api/simulation/check',{data:{}});
   expect(response.status()).toBe(401);
  }finally{await anonymous.dispose();}
 });

 test('refuses a wrong password',async()=>{
  const wrong=await request.newContext({baseURL:BASE,httpCredentials:{username:USER,password:`${PASSWORD}-wrong`}});
  try{
   expect((await wrong.get('/')).status()).toBe(401);
  }finally{await wrong.dispose();}
 });

 test('refuses a wrong username',async()=>{
  const wrong=await request.newContext({baseURL:BASE,httpCredentials:{username:`${USER}x`,password:PASSWORD}});
  try{
   expect((await wrong.get('/')).status()).toBe(401);
  }finally{await wrong.dispose();}
 });

 test('serves everything with the right credentials',async()=>{
  const allowed=await request.newContext({baseURL:BASE,httpCredentials:{username:USER,password:PASSWORD}});
  try{
   expect((await allowed.get('/')).status()).toBe(200);
   expect((await allowed.get('/licenses.txt')).status()).toBe(200);
   const version=await allowed.get('/api/version');
   expect(version.status()).toBe(200);
   expect((await version.json()).buildId).toBeTruthy();
   const ready=await allowed.get('/readyz');
   expect(ready.status()).toBe(200);
  }finally{await allowed.dispose();}
 });

 test('leaves the liveness probe open, and it starts nothing',async()=>{
  const anonymous=await request.newContext({baseURL:BASE});
  try{
   // The one justified exemption: the platform health check must reach it, and
   // it does no work — no Python, no storage, no authentication state.
   const response=await anonymous.get('/healthz');
   expect(response.status()).toBe(200);
   const body=await response.json();
   expect(body.status).toBe('ok');
   expect(Object.keys(body).sort()).toEqual(['status','uptimeSeconds']);
  }finally{await anonymous.dispose();}
 });

 test('an unauthenticated flood of readiness probes starts no Python at all',async()=>{
  const anonymous=await request.newContext({baseURL:BASE});
  const allowed=await request.newContext({baseURL:BASE,httpCredentials:{username:USER,password:PASSWORD}});
  try{
   const before=await allowed.get('/readyz').then(r=>r.json());
   const refused=await Promise.all(Array.from({length:24},()=>anonymous.get('/readyz')));
   expect(refused.every(r=>r.status()===401)).toBe(true);

   const after=await allowed.get('/readyz').then(r=>r.json());
   // peakActive counts slots taken from the simulation gate. Refused probes
   // must not have taken any.
   expect(after.peakActive).toBeLessThanOrEqual(Math.max(1,before.peakActive));
  }finally{
   await anonymous.dispose();
   await allowed.dispose();
  }
 });
});
