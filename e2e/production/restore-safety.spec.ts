import {expect,test,type Page} from '@playwright/test';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

/**
 * Regression tests for the partial-restore defect.
 *
 * The defect: a database failure during restore was caught and recorded, but
 * localStorage — the boards and settings — was replaced anyway. A failed
 * restore therefore left a workspace half from the backup and half from before
 * it, and reported success.
 *
 * These run against the production container and use disposable data only.
 */

const ORIGINAL='ORIGINAL board that must survive';
const BACKED_UP='BACKED UP board from the file';

/*
 * Fault injection sits underneath the app's session-only storage wrapper, which
 * opens every database as `__bgb_session_<tab id>__<name>`. The hooks below
 * strip that prefix before matching, and count each fault they inject so a test
 * cannot go on without one actually having happened.
 */
async function injectedFaults(page:Page){
 return page.evaluate(()=>(window as unknown as {injectedFaults?:number}).injectedFaults??0);
}

/** Fail IndexedDB writes for one database, leaving reads working. */
async function breakDatabaseWrites(page:Page,target:string){
 await page.addInitScript(name=>{
  const open=indexedDB.open.bind(indexedDB);
  // A restore opens with an explicit version; a backup read does not. Failing
  // only the versioned open simulates "this database cannot be written".
  indexedDB.open=((dbName:string,version?:number)=>{
   if(dbName.replace(/^__bgb_session_.+?__/,'')===name&&version!==undefined){
    const request=open(dbName);
    setTimeout(()=>{
     Object.defineProperty(request,'error',{value:new DOMException('simulated write failure','UnknownError'),configurable:true});
     const state=window as unknown as {injectedFaults?:number};
     state.injectedFaults=(state.injectedFaults??0)+1;
     request.onerror?.(new Event('error'));
    },0);
    return request;
   }
   return version===undefined?open(dbName):open(dbName,version);
  }) as typeof indexedDB.open;
 },target);
}

async function seedRecord(page:Page,database:string,marker:string){
 await page.evaluate(async({database,marker})=>{
  await new Promise<void>((resolve,reject)=>{
   const open=indexedDB.open(database,1);
   open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('content'))open.result.createObjectStore('content',{keyPath:'id'});};
   open.onsuccess=()=>{
    const db=open.result;const tx=db.transaction('content','readwrite');
    tx.objectStore('content').put({id:'library',marker});
    tx.oncomplete=()=>{db.close();resolve();};
    tx.onerror=()=>{db.close();reject(Error('seed failed'));};
   };
   open.onerror=()=>reject(Error('seed open failed'));
  });
 },{database,marker});
}

async function readMarker(page:Page,database:string){
 return page.evaluate(database=>new Promise<string|null>(resolve=>{
  const open=indexedDB.open(database);
  open.onsuccess=()=>{
   const db=open.result;
   if(!db.objectStoreNames.contains('content')){db.close();resolve(null);return;}
   const get=db.transaction('content').objectStore('content').get('library');
   get.onsuccess=()=>{db.close();resolve((get.result as {marker?:string}|undefined)?.marker??null);};
   get.onerror=()=>{db.close();resolve(null);};
  };
  open.onerror=()=>resolve(null);
 }),database);
}

async function saveBoard(page:Page,name:string){
 await page.getByRole('button',{name:'Toggle Board panel',exact:true}).click();
 await page.getByLabel('Board name').fill(name);
 await page.getByRole('button',{name:'Save board'}).click();
 await expect(page.locator('.status-notice')).toContainText(/saved in this browser/i);
}

/** The rail button toggles, so clicking it twice closes the panel. */
async function openDataPanel(page:Page){
 if(await page.getByRole('button',{name:'Download full backup'}).isVisible())return;
 await page.getByRole('button',{name:'Toggle Data panel',exact:true}).click();
 await expect(page.getByRole('button',{name:'Download full backup'})).toBeVisible();
}

async function downloadBackup(page:Page,prefix:string){
 await openDataPanel(page);
 const download=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'Download full backup'}).click(),
 ]).then(([event])=>event);
 const file=join(mkdtempSync(join(tmpdir(),prefix)),download.suggestedFilename());
 await download.saveAs(file);
 return file;
}

async function attemptRestore(page:Page,file:string){
 await openDataPanel(page);
 await page.getByRole('button',{name:'Restore from backup file'}).click();
 await page.getByLabel('Choose a backup file').setInputFiles(file);
 await expect(page.getByRole('alertdialog',{name:'Confirm restore'})).toBeVisible();
 await page.getByRole('button',{name:'Replace my data'}).click();
}

async function savedBoardName(page:Page){
 return page.evaluate(()=>{
  const raw=localStorage.getItem('nexus.board.saved.v1');
  return raw?(JSON.parse(raw) as {name?:string}).name??null:null;
 });
}

test('a database failure during restore leaves the existing workspace untouched',async({page})=>{
 await page.goto('/');

 // Build a backup that contains different work from what the browser will hold.
 await saveBoard(page,BACKED_UP);
 await seedRecord(page,'nexus.content.v1','FROM-BACKUP');
 const file=await downloadBackup(page,'bgb-safety-');

 // Replace the browser's contents with the work that must survive the failure.
 await saveBoard(page,ORIGINAL);
 await seedRecord(page,'nexus.content.v1','ORIGINAL-RECORD');

 await breakDatabaseWrites(page,'nexus.content.v1');
 await page.reload();

 await attemptRestore(page,file);

 // The restore must report failure, not a partial success.
 await expect(page.getByRole('alert')).toContainText(/nothing was changed|could not be fully undone/i,{timeout:20000});
 expect(await injectedFaults(page),'the simulated write failure must have fired').toBeGreaterThan(0);

 // And the original workspace must still be here, on both halves of storage.
 expect(await savedBoardName(page),'boards must not be replaced by a failed restore').toBe(ORIGINAL);
 expect(await readMarker(page,'nexus.content.v1')).toBe('ORIGINAL-RECORD');
});

test('a successful restore reports what it replaced and applies both halves',async({page})=>{
 await page.goto('/');
 await saveBoard(page,BACKED_UP);
 await seedRecord(page,'nexus.content.v1','FROM-BACKUP');
 const file=await downloadBackup(page,'bgb-ok-');

 await saveBoard(page,ORIGINAL);
 await seedRecord(page,'nexus.content.v1','ORIGINAL-RECORD');

 await attemptRestore(page,file);
 await expect(page.locator('.side-panel [role="status"]')).toContainText(/Restored/i,{timeout:20000});

 expect(await savedBoardName(page)).toBe(BACKED_UP);
 expect(await readMarker(page,'nexus.content.v1')).toBe('FROM-BACKUP');
});

test('"replace everything" removes a database the backup does not contain',async({page})=>{
 await page.goto('/');
 await saveBoard(page,BACKED_UP);
 const file=await downloadBackup(page,'bgb-surplus-');

 // A store created after the backup was taken.
 await seedRecord(page,'nexus.content.v1','CREATED-AFTER-BACKUP');
 expect(await readMarker(page,'nexus.content.v1')).toBe('CREATED-AFTER-BACKUP');

 await attemptRestore(page,file);
 await expect(page.locator('.side-panel [role="status"]')).toContainText(/Restored/i,{timeout:20000});

 // The wording promises a replacement, so the surplus store must be gone.
 expect(await readMarker(page,'nexus.content.v1'),'a store absent from the backup must not survive a replace').toBeNull();
});

test('an incompatible backup version is refused before anything is touched',async({page})=>{
 await page.goto('/');
 await saveBoard(page,ORIGINAL);

 const file=join(mkdtempSync(join(tmpdir(),'bgb-version-')),'future.json');
 writeFileSync(file,JSON.stringify({schema:'nexus.workspace_backup',version:99,createdAt:new Date().toISOString(),app:{buildId:'x',origin:'x'},local:{},databases:{}}));

 await openDataPanel(page);
 await page.getByRole('button',{name:'Restore from backup file'}).click();
 await page.getByLabel('Choose a backup file').setInputFiles(file);

 await expect(page.getByRole('alert')).toContainText(/format 99/i);
 await expect(page.getByRole('alertdialog',{name:'Confirm restore'})).toHaveCount(0);
 expect(await savedBoardName(page)).toBe(ORIGINAL);
});

test('a backup describing a store that does not exist locally still restores',async({page})=>{
 await page.goto('/');
 await saveBoard(page,BACKED_UP);
 await seedRecord(page,'nexus.content.v1','FROM-BACKUP');
 const file=await downloadBackup(page,'bgb-missing-');

 // Remove the database entirely, so the restore has to recreate it.
 await page.evaluate(()=>new Promise<void>(resolve=>{
  const request=indexedDB.deleteDatabase('nexus.content.v1');
  request.onsuccess=()=>resolve();request.onerror=()=>resolve();request.onblocked=()=>resolve();
 }));
 expect(await readMarker(page,'nexus.content.v1')).toBeNull();

 await attemptRestore(page,file);
 await expect(page.locator('.side-panel [role="status"]')).toContainText(/Restored/i,{timeout:20000});
 expect(await readMarker(page,'nexus.content.v1')).toBe('FROM-BACKUP');
});

test('an interrupted restore does not leave a half-replaced workspace',async({page})=>{
 await page.goto('/');
 await saveBoard(page,BACKED_UP);
 await seedRecord(page,'nexus.content.v1','FROM-BACKUP');
 const file=await downloadBackup(page,'bgb-interrupt-');

 await saveBoard(page,ORIGINAL);
 await seedRecord(page,'nexus.content.v1','ORIGINAL-RECORD');

 // Abort the transaction that writes the database, mid-restore.
 await page.addInitScript(()=>{
  const open=indexedDB.open.bind(indexedDB);
  indexedDB.open=((name:string,version?:number)=>{
   const request=version===undefined?open(name):open(name,version);
   if(name.replace(/^__bgb_session_.+?__/,'')==='nexus.content.v1'&&version!==undefined){
    request.addEventListener('success',()=>{
     const db=request.result;
     const transaction=db.transaction.bind(db);
     db.transaction=((stores:string|string[],mode?:IDBTransactionMode)=>{
      const tx=transaction(stores as string,mode);
      if(mode==='readwrite')setTimeout(()=>{
       try{
        tx.abort();
        const state=window as unknown as {injectedFaults?:number};
        state.injectedFaults=(state.injectedFaults??0)+1;
       }catch{/* already settled */}
      },0);
      return tx;
     }) as typeof db.transaction;
    });
   }
   return request;
  }) as typeof indexedDB.open;
 });
 await page.reload();

 await attemptRestore(page,file);
 await expect(page.getByRole('alert')).toContainText(/nothing was changed|could not be fully undone/i,{timeout:20000});
 expect(await injectedFaults(page),'the simulated interruption must have fired').toBeGreaterThan(0);

 expect(await savedBoardName(page),'an interrupted restore must not replace boards').toBe(ORIGINAL);
});
