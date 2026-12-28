import { test, expect, type Page } from '@playwright/test';

async function isolated(page: Page) {
  await page.route('**/vm07-qualification.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>VM-INT-07 qualification</title>',
  }));
  await page.goto('/vm07-qualification.html');
}

test('VM-INT-07B • migração V5 no IndexedDB real: aborta, preserva e recupera', async ({ page }) => {
  await isolated(page);
  const input = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    db.run("INSERT INTO methods(id,code,name,type,created_at,updated_at) VALUES ('vm07-m','VM07','Fictício','quantitative','2026-12-28','2026-12-28')");
    db.run("INSERT INTO validations(id,method_id,title,created_at,updated_at) VALUES ('vm07-v','vm07-m','Migração fictícia','2026-12-28','2026-12-28')");
    db.run("INSERT INTO measurements(id,validation_id,value,planned_run_id) VALUES ('vm07-x','vm07-v',12.34,'vm07-run')");
    db.run('DELETE FROM schema_migrations WHERE version >= 6');
    db.run('ALTER TABLE uncertainty_items DROP COLUMN evidence_json');
    db.run('DROP TABLE resource_scenarios');
    await db.flush();
    const hash = async (bytes: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer)), b=>b.toString(16).padStart(2,'0')).join('');
    return hash(db.exportDatabase());
  });

  await page.reload();
  const result = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    const hash = async (bytes: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer)), b=>b.toString(16).padStart(2,'0')).join('');
    const stored = (key: string) => new Promise<Uint8Array | undefined>((resolve,reject) => {
      const open = indexedDB.open('keyval-store');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const connection = open.result;
        const tx = connection.transaction('keyval','readonly');
        const req = tx.objectStore('keyval').get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => connection.close();
      };
    });
    const key = 'validametodo.sqlite.v1';
    const originalPut = IDBObjectStore.prototype.put;
    let injected = false, rejected = false;
    try {
      IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
        const request = originalPut.apply(this,args);
        if (args[1] === key && !injected) {
          injected = true;
          this.transaction.abort();
        }
        return request;
      };
      try { await db.initDb(); } catch { rejected = true; }
    } finally { IDBObjectStore.prototype.put = originalPut; }
    let unpublished = false;
    try { db.exportDatabase(); } catch { unpublished = true; }
    const failedStatus = db.getPersistenceStatus();
    const durableAfterAbort = await hash((await stored(key))!);
    const backupAbsent = (await stored(key+'.pre-v7')) === undefined;
    await db.initDb();
    const original = await db.exportRecoveryBackup('migration');
    const history = db.rows<{version:number}>('SELECT version FROM schema_migrations ORDER BY version').map(r=>r.version);
    return {
      injected, rejected, unpublished, failedStatus, durableAfterAbort, backupAbsent,
      backupHash: original ? await hash(original) : null,
      history, measurement:db.rows("SELECT value,planned_run_id FROM measurements WHERE id='vm07-x'"),
      fk:db.rows('PRAGMA foreign_key_check'), status:db.getPersistenceStatus(),
    };
  });
  expect(result).toEqual({
    injected:true,rejected:true,unpublished:true,failedStatus:'error',durableAfterAbort:input,backupAbsent:true,
    backupHash:input,history:[1,2,3,4,5,6,7],measurement:[{value:12.34,planned_run_id:'vm07-run'}],
    fk:[],status:'saved',
  });

  await page.reload();
  const reopened = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    return db.rows("SELECT value,planned_run_id FROM measurements WHERE id='vm07-x'");
  });
  expect(reopened).toEqual([{value:12.34,planned_run_id:'vm07-run'}]);
});

test('VM-INT-07B • importação no IndexedDB real: aborta ambas gravações e permite retry', async ({ page }) => {
  await isolated(page);
  const result = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    const hash = async (bytes: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer)), b=>b.toString(16).padStart(2,'0')).join('');
    const stored = (key: string) => new Promise<Uint8Array>((resolve,reject) => {
      const open = indexedDB.open('keyval-store');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const connection = open.result;
        const tx = connection.transaction('keyval','readonly');
        const req = tx.objectStore('keyval').get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => connection.close();
      };
    });
    const key = 'validametodo.sqlite.v1';
    await db.initDb();
    db.run('CREATE TABLE vm07_import_probe(value INTEGER)');
    db.run('INSERT INTO vm07_import_probe VALUES (1)');
    await db.flush();
    const old = db.exportDatabase();
    db.run('UPDATE vm07_import_probe SET value=2');
    await db.flush();
    const candidate = db.exportDatabase();
    await db.importDatabase(old);

    const oldHash = await hash(await stored(key));
    const previousBackupHash = await hash(await stored(key+'.pre-import'));
    const originalPut = IDBObjectStore.prototype.put;
    let injected = false, rejected = false;
    try {
      IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
        const request = originalPut.apply(this,args);
        if (args[1] === key && !injected) {
          injected = true;
          this.transaction.abort();
        }
        return request;
      };
      try { await db.importDatabase(candidate); } catch { rejected = true; }
    } finally { IDBObjectStore.prototype.put = originalPut; }

    const activeAfterAbort = db.rows('SELECT value FROM vm07_import_probe');
    const primaryPreserved = await hash(await stored(key)) === oldHash;
    const backupPreserved = await hash(await stored(key+'.pre-import')) === previousBackupHash;
    const failedStatus = db.getPersistenceStatus();
    await db.importDatabase(candidate);
    return {injected,rejected,activeAfterAbort,primaryPreserved,backupPreserved,failedStatus,
      activeAfterRetry:db.rows('SELECT value FROM vm07_import_probe'),
      recoveryHasOriginal:await hash(await stored(key+'.pre-import')) === oldHash,
      persistedMatchesActive:await hash(await stored(key)) === await hash(db.exportDatabase()),
      status:db.getPersistenceStatus(),
    };
  });
  expect(result).toEqual({injected:true,rejected:true,activeAfterAbort:[{value:1}],primaryPreserved:true,
    backupPreserved:true,failedStatus:'error',activeAfterRetry:[{value:2}],recoveryHasOriginal:true,persistedMatchesActive:true,status:'saved'});
  await page.reload();
  const reloaded = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    return db.rows('SELECT value FROM vm07_import_probe');
  });
  expect(reloaded).toEqual([{value:2}]);
});
