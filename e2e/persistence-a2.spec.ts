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

test('A3-E2E-01: exclusive writer across real tabs',async ({page,context})=>{
 await page.goto('/');
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 const second=await context.newPage();
 await second.goto('/');
 await expect(second.getByText(/Outra aba possui a exclusividade de escrita/)).toBeVisible();
 await page.close();
 await second.reload();
 await expect(second.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
});

test('A4-E2E-01: backup ZIP via interface, cancelamento e restauração',async ({page})=>{
 await page.goto('/');
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 await page.goto('/#/settings');
 await page.getByLabel('Nome completo *',{exact:true}).fill('Operador A4');
 await page.getByRole('button',{name:'Salvar configurações',exact:true}).first().click();
 await page.evaluate(async()=>{
  const path='/src/lib/db.ts'; const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  db.run('CREATE TABLE a4_ui_probe (value INTEGER)');db.run('INSERT INTO a4_ui_probe VALUES (42)');await db.flush();
 });
 const downloading=page.waitForEvent('download');
 await page.getByRole('button',{name:'Exportar backup verificável (.zip)',exact:true}).click();
 const download=await downloading;
 expect(await download.failure()).toBeNull();
 const file=await download.path();expect(file).toBeTruthy();
 await page.evaluate(async()=>{
  const path='/src/lib/db.ts';const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  db.run('UPDATE a4_ui_probe SET value=99');await db.flush();
 });
 const input=page.locator('input[type=file][accept=".zip,application/zip"]');
 await input.setInputFiles(file!);
 await expect(page.getByText('Confirmar restauração de backup',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 const value=()=>page.evaluate(async()=>{
  const path='/src/lib/db.ts';const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
  return db.row<{value:number}>('SELECT value FROM a4_ui_probe')?.value;
 });
 expect(await value()).toBe(99);
 await input.setInputFiles(file!);
 await page.getByRole('button',{name:'Restaurar e substituir dados',exact:true}).click();
 await expect(page.getByText('Backup restaurado. Dados recarregados.',{exact:true})).toBeVisible();
 expect(await value()).toBe(42);
 await page.reload();
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 expect(await value()).toBe(42);
});

for (const mode of ['tampered','quota','schema'] as const) {
 test('A4-E2E adverse: '+mode,async({page})=>{
  await page.goto('/');
  await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
  await page.goto('/#/settings');
  const bytes=await page.evaluate(async(mode)=>{
   const dp='/src/lib/db.ts',ap='/src/lib/backupArchive.ts';
   const db=await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
   const a=await import(/* @vite-ignore */ ap) as typeof import('../src/lib/backupArchive');
   db.run('CREATE TABLE a4_adverse (value INTEGER)');
   db.run('INSERT INTO a4_adverse VALUES (42)');await db.flush();
   const archive=await a.buildBackupArchive(db.exportDatabase(),{softwareVersion:'1.0.0',responsible:'Teste',schemaVersion:mode==='schema'?3:db.getActiveSchemaVersion()});
   db.run('UPDATE a4_adverse SET value=99');await db.flush();
   return Array.from(archive);
  },mode);
  let archive=Buffer.from(bytes);
  if(mode==='tampered'){
   const JSZip=(await import('jszip')).default;
   const zip=await JSZip.loadAsync(archive);
   const bank=await zip.file('banco.sqlite')!.async('uint8array');
   bank[0]^=1;zip.file('banco.sqlite',bank);
   archive=Buffer.from(await zip.generateAsync({type:'uint8array'}));
  }
  await page.locator('input[type=file][accept=".zip,application/zip"]').setInputFiles({name:'backup.zip',mimeType:'application/zip',buffer:archive});
  if(mode==='tampered'){
   await expect(page.getByText('Hash SHA-256 do backup divergente.',{exact:true})).toBeVisible();
   await expect(page.getByText('Confirmar restauração de backup',{exact:true})).not.toBeVisible();
  }else{
   await expect(page.getByText('Confirmar restauração de backup',{exact:true})).toBeVisible();
   if(mode==='quota') await page.evaluate(()=>{
    const original=IDBObjectStore.prototype.put;
    Object.assign(window,{a4OriginalPut:original});
    IDBObjectStore.prototype.put=function(){throw new DOMException('A4 quota simulada','QuotaExceededError');};
   });
   try {
    await page.getByRole('button',{name:'Restaurar e substituir dados',exact:true}).click();
    await expect(page.getByText(mode==='quota'?/A4 quota simulada/:/Versão real do esquema diverge do manifesto/).first()).toBeVisible();
   }finally{
    if(mode==='quota') await page.evaluate(()=>{
     const original=(window as Window & {a4OriginalPut?:typeof IDBObjectStore.prototype.put}).a4OriginalPut;
     if (!original) throw new Error('Função original IndexedDB ausente.');
     IDBObjectStore.prototype.put=original;
    });
   }
  }
  await expect(page.getByText('Backup restaurado. Dados recarregados.',{exact:true})).not.toBeVisible();
  await page.reload();
  await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
  expect(await page.evaluate(async()=>{
   const path='/src/lib/db.ts';const db=await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
   return db.row<{value:number}>('SELECT value FROM a4_adverse')?.value;
  })).toBe(99);
 });
}

test('A4-E2E-04: encerramento da aba com persistência pendente preserva último estado confirmado',async({page,context})=>{
 await page.goto('/');
 await expect(page.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 const pending=await page.evaluate(async()=>{
  const dp='/src/lib/db.ts',cp='/src/lib/criticalDatabase.ts';
  const db=await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
  const {criticalDatabase:c}=await import(/* @vite-ignore */ cp) as typeof import('../src/lib/criticalDatabase');
  db.run('CREATE TABLE a4_recovery (value INTEGER)');
  db.run('INSERT INTO a4_recovery VALUES (42)');await db.flush();
  IDBObjectStore.prototype.put=function(){throw new DOMException('A4 interruption fault','QuotaExceededError');};
  let rejected=false;
  try{await c.execute(()=>db.run('UPDATE a4_recovery SET value=99'));}catch{rejected=true;}
  return {rejected,state:c.state,value:db.row<{value:number}>('SELECT value FROM a4_recovery')?.value};
 });
 expect(pending).toEqual({rejected:true,state:'pending',value:99});
 await page.close({runBeforeUnload:false});
 const reopened=await context.newPage();
 await reopened.goto('/');
 await expect(reopened.getByText('Offline · SQLite sincronizado',{exact:true})).toBeVisible();
 expect(await reopened.evaluate(async()=>{
  const dp='/src/lib/db.ts';const db=await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
  return db.row<{value:number}>('SELECT value FROM a4_recovery')?.value;
 })).toBe(42);
});
