import { test, expect, type Page } from '@playwright/test';

async function failCritical(page: Page) {
  await page.goto('/');
  await expect(page.getByText('Offline · SQLite sincronizado', {exact:true})).toBeVisible();
  return page.evaluate(async () => {
    const dbPath = '/src/lib/db.ts';
    const criticalPath = '/src/lib/criticalDatabase.ts';
    const db = await import(/* @vite-ignore */ dbPath) as typeof import('../src/lib/db');
    const {criticalDatabase} = await import(/* @vite-ignore */ criticalPath) as typeof import('../src/lib/criticalDatabase');
    db.run('CREATE TABLE a2_browser_probe (value INTEGER)');
    await db.flush();
    const original = IDBObjectStore.prototype.put;
    let rejected = false;
    try {
      IDBObjectStore.prototype.put = function () { throw new DOMException('A2 injected failure','QuotaExceededError'); };
      try { await criticalDatabase.execute(() => db.run('INSERT INTO a2_browser_probe VALUES (42)')); }
      catch { rejected = true; }
    } finally { IDBObjectStore.prototype.put = original; }
    let blocked = false;
    try { db.run('INSERT INTO a2_browser_probe VALUES (99)'); } catch { blocked = true; }
    return {rejected,blocked,state:criticalDatabase.state};
  });
}
async function recover(page: Page) {
  await page.getByRole('button',{name:'Recuperar persistência sem repetir operação'}).click();
  await expect(page.getByText('Persistência pendente',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
}
async function values(page: Page) {
  return page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    return db.rows('SELECT value FROM a2_browser_probe ORDER BY value');
  });
}
test('A2-E2E-01: aviso global e bloqueio de mutação', async ({page}) => {
  expect(await failCritical(page)).toEqual({rejected:true,blocked:true,state:'pending'});
  await expect(page.getByText('Persistência pendente',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Recuperar persistência sem repetir operação'})).toBeVisible();
});
test('A2-E2E-02: recuperação pela interface sem replay', async ({page}) => {
  expect(await failCritical(page)).toEqual({rejected:true,blocked:true,state:'pending'});
  await recover(page);
  expect(await values(page)).toEqual([{value:42}]);
});
test('A2-E2E-07: reabertura após recuperação', async ({page}) => {
  expect(await failCritical(page)).toEqual({rejected:true,blocked:true,state:'pending'});
  await recover(page);
  await page.reload();
  await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
  expect(await values(page)).toEqual([{value:42}]);
});

for (const id of [3,4,5,6]) {
  test('A2-E2E-0'+id+': operação de domínio com falha de armazenamento', async ({page}) => {
    await page.goto('/');
    await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
    const result = await page.evaluate(async (id) => {
      const dp='/src/lib/db.ts', cp='/src/lib/criticalDatabase.ts', rp='/src/lib/repository.ts', fp='/e2e/fixtures/a2-study.ts';
      const db=await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
      const {criticalDatabase:c}=await import(/* @vite-ignore */ cp) as typeof import('../src/lib/criticalDatabase');
      const r=await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
      const f=await import(/* @vite-ignore */ fp) as typeof import('./fixtures/a2-study');
      const v=await c.execute(()=>{
        const m=r.saveMethod(f.makeMethod('a2-domain'));
        const v=r.createValidation(m.id,'A2 qualification','Ana');
        r.replaceMeasurements(v.id,[f.makeMeasurement(v.id,'a2-m1',1)],'Ana');
        r.saveReport(f.makeDraftReport(v.id,v.version),'Ana');
        if(id===3 || id===4) {
          r.signReport(v.id,'elaboration','Ana');
          r.signReport(v.id,'review','Bruno');
          r.signReport(v.id,'approval','Carla');
        }
        if(id===4) r.approveValidation(v.id,'Carla');
        if(id===6) r.saveAnalysis({validationId:v.id,parameterKey:'repeatability',kind:'auto',inputHash:'original',results:{value:1}});
        return v;
      });
      const before=r.getBundle(v.id)!;
      const original=IDBObjectStore.prototype.put;
      let rejected=false;
      try {
        IDBObjectStore.prototype.put=function(){throw new DOMException('A2 injected failure','QuotaExceededError');};
        await c.execute(()=>{
          if(id===3) r.approveValidation(v.id,'Carla');
          if(id===4) r.newVersion(v.id,'Nova versão','Carla');
          if(id===5) r.signReport(v.id,'elaboration','Ana');
          if(id===6) {
            r.clearAnalyses(v.id);
            r.saveAnalysis({validationId:v.id,parameterKey:'repeatability',kind:'auto',inputHash:'replacement',results:{value:2}});
            throw new Error('rollback de análise');
          }
        });
      } catch {rejected=true;}
      finally {IDBObjectStore.prototype.put=original;}
      const state=c.state;
      if(id!==6) await c.recover();
      const after=r.getBundle(v.id)!;
      const ok=id===3 ? after.validation.locked && after.versions.length===before.versions.length+1 :
        id===4 ? after.validation.version===before.validation.version+1 && after.versions.length===before.versions.length+1 :
        id===5 ? after.report?.content.signatures.filter(x=>x.signed).length===1 :
        JSON.stringify(after.analyses)===JSON.stringify(before.analyses);
      return {rejected,state,ok};
    },id);
    expect(result).toEqual({rejected:true,state:id===6?'idle':'pending',ok:true});
  });
}

test('A2-E2E-08: complete evidence archive from persisted study',async ({page})=>{
 await page.goto('/');
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 const result=await page.evaluate(async()=>{
  const dp='/src/lib/db.ts',cp='/src/lib/criticalDatabase.ts',rp='/src/lib/repository.ts',fp='/e2e/fixtures/a2-study.ts',ep='/src/lib/export.ts',ap='/src/stats/analysis.ts';
  const db=await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
  const {criticalDatabase:c}=await import(/* @vite-ignore */ cp) as typeof import('../src/lib/criticalDatabase');
  const r=await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
  const f=await import(/* @vite-ignore */ fp) as typeof import('./fixtures/a2-study');
  const e=await import(/* @vite-ignore */ ep) as typeof import('../src/lib/export');
  const a=await import(/* @vite-ignore */ ap) as typeof import('../src/stats/analysis');
  const v=await c.execute(()=>{
   const m=r.saveMethod(f.makeMethod('a2-zip'));
   const v=r.createValidation(m.id,'Evidence qualification','Ana');
   r.replaceMeasurements(v.id,[1,2,3].map(i=>f.makeMeasurement(v.id,'zip-m'+i,i)),'Ana');
   r.saveReport(f.makeDraftReport(v.id,v.version),'Ana');
   return v;
  });
  return c.readConfirmed(async()=>{
   const b=r.getBundle(v.id)!;
   const analysis=a.analyzeValidation(b.parameters,b.measurements,b.method.criteria);
   const bytes=await e.buildEvidenceZip(b,analysis,b.report!,db.exportDatabase());
   return {length:bytes.length,magic:Array.from(bytes.slice(0,4)),measurements:b.measurements.length};
  });
 });
 expect(result.length).toBeGreaterThan(0);
 expect(result.magic).toEqual([80,75,3,4]);
 expect(result.measurements).toBe(3);
});

test('A2-E2E-09: browser download of complete evidence archive',async ({page})=>{
 await page.goto('/');
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 const downloadPromise=page.waitForEvent('download');
 const result=await page.evaluate(async()=>{
  const dp='/src/lib/db.ts',cp='/src/lib/criticalDatabase.ts',rp='/src/lib/repository.ts',fp='/e2e/fixtures/a2-study.ts',ep='/src/lib/export.ts',ap='/src/stats/analysis.ts';
  const db=await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
  const {criticalDatabase:c}=await import(/* @vite-ignore */ cp) as typeof import('../src/lib/criticalDatabase');
  const r=await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
  const f=await import(/* @vite-ignore */ fp) as typeof import('./fixtures/a2-study');
  const e=await import(/* @vite-ignore */ ep) as typeof import('../src/lib/export');
  const a=await import(/* @vite-ignore */ ap) as typeof import('../src/stats/analysis');
  const v=await c.execute(()=>{
   const m=r.saveMethod(f.makeMethod('a2-zip'));
   const v=r.createValidation(m.id,'Evidence qualification','Ana');
   r.replaceMeasurements(v.id,[1,2,3].map(i=>f.makeMeasurement(v.id,'zip-m'+i,i)),'Ana');
   r.saveReport(f.makeDraftReport(v.id,v.version),'Ana');
   return v;
  });
  return c.readConfirmed(async()=>{
   const b=r.getBundle(v.id)!;
   const analysis=a.analyzeValidation(b.parameters,b.measurements,b.method.criteria);
   const bytes=await e.buildEvidenceZip(b,analysis,b.report!,db.exportDatabase());
   e.downloadEvidenceZip(bytes,b);
   return {length:bytes.length,magic:Array.from(bytes.slice(0,4)),measurements:b.measurements.length};
  });
 });
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toMatch(/-evidencias\.zip$/);
 expect(await download.failure()).toBeNull();
 const file=await download.path();
 const {readFile}=await import('node:fs/promises');
 const JSZip=(await import('jszip')).default;
 const archive=await JSZip.loadAsync(await readFile(file));
 const names=Object.keys(archive.files).filter(n=>!archive.files[n].dir).map(n=>n.split('/').pop()).sort();
 expect(names).toEqual(['MANIFESTO.txt','banco.sqlite','dados.csv','metodo.json','relatorio.docx','relatorio.pdf','resultados.json'].sort());
 expect(result.length).toBeGreaterThan(0);
 expect(result.magic).toEqual([80,75,3,4]);
 expect(result.measurements).toBe(3);
});

test('A3-E2E-01: exclusive writer lease primitive across isolated real tabs',async ({page,context})=>{
 // Test the primitive without booting the application, which now holds
 // its own lease for the entire lifetime of the database.
 await context.route('**/a3-lease.html', route=>route.fulfill({
  contentType:'text/html',body:'<!doctype html><title>A3 lease primitive</title>',
 }));
 await page.goto('/a3-lease.html');
 const second=await context.newPage();
 await second.goto('/a3-lease.html');
 const acquire=async (tab:Page)=>tab.evaluate(async()=>{
  const path='/src/lib/writerLease.ts';
  const {acquireWriterLease}=await import(/* @vite-ignore */ path) as typeof import('../src/lib/writerLease');
  const state=window as Window & {a3Lease?:import('../src/lib/writerLease').WriterLease};
  try {state.a3Lease=await acquireWriterLease(navigator.locks);return 'acquired';}
  catch(error){return (error as Error).message;}
 });
 expect(await acquire(page)).toBe('acquired');
 expect(await acquire(second)).toContain('Outra aba');
 await page.evaluate(async()=>{
  const state=window as Window & {a3Lease?:import('../src/lib/writerLease').WriterLease};
  await state.a3Lease!.release();
 });
 expect(await acquire(second)).toBe('acquired');
 await second.close();
 await expect.poll(()=>acquire(page)).toBe('acquired');
});

test('A3-E2E-02: aplicação impede segunda aba de abrir ou importar e recupera após liberação',async ({page,context})=>{
 await page.goto('/');
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 const bytes=await page.evaluate(async()=>{
  const path='/src/lib/db.ts';
  const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  db.run('CREATE TABLE a3_app_probe(value INTEGER)');
  db.run('INSERT INTO a3_app_probe VALUES (1)');
  await db.flush();
  return Array.from(db.exportDatabase());
 });
 const second=await context.newPage();
 await second.goto('/');
 await expect(second.getByText('Outra aba possui a exclusividade de escrita.',{exact:true})).toBeVisible();
 await expect(second.getByRole('heading',{name:'Validações em andamento'})).toHaveCount(0);
 const denied=await second.evaluate(async bytes=>{
  const path='/src/lib/db.ts';
  const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  try {await db.importDatabase(new Uint8Array(bytes));return 'unexpected success';}
  catch(error){return (error as Error).message;}
 },bytes);
 expect(denied).toContain('Outra aba');
 await page.evaluate(async()=>{
  const path='/src/lib/db.ts';
  const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  db.run('UPDATE a3_app_probe SET value=2');
  await db.flush();
 });
 await second.reload();
 await expect(second.getByText('Outra aba possui a exclusividade de escrita.',{exact:true})).toBeVisible();
 await page.close();
 await second.reload();
 await expect(second.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 const values=await second.evaluate(async()=>{
  const path='/src/lib/db.ts';
  const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  return db.rows('SELECT value FROM a3_app_probe');
 });
 expect(values).toEqual([{value:2}]);
});

test('A3-E2E-03: navegador sem Web Locks não abre banco gravável',async ({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'locks',{get:()=>undefined,configurable:true}));
 await page.goto('/');
 await expect(page.getByText('Exclusividade de escrita indisponível neste navegador.',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Validações em andamento'})).toHaveCount(0);
 const databases=await page.evaluate(async()=>indexedDB.databases());
 expect(databases.some(db=>db.name==='keyval-store')).toBe(false);
});
