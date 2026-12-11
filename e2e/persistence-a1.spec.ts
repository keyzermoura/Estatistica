import { test, expect } from '@playwright/test';

// Página vazia servida pelo Vite: evita seed e efeitos da interface.
// Importação dinâmica do módulo real, sem expor hooks no produto.
test('A1-E2E-01 a 09: SQLite/WASM e IndexedDB', async ({ page, context }) => {
  await page.route('**/a1-qualification.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>A1 qualification</title>',
  }));
  await page.goto('/a1-qualification.html');
  const result = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    const initial = db.getPersistenceStatus();
    db.run('CREATE TABLE a1_probe (value INTEGER)');
    db.run('INSERT INTO a1_probe VALUES (1)');
    await db.flush();
    const readStored = async () => {
      const bytes = await new Promise<Uint8Array>((resolve, reject) => {
        const open = indexedDB.open('keyval-store');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const connection = open.result;
          const tx = connection.transaction('keyval', 'readonly');
          const req = tx.objectStore('keyval').get('validametodo.sqlite.v1');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
          tx.oncomplete = () => connection.close();
        };
      });
      return Array.from(bytes);
    };
    const before = await readStored();
    const expected = Array.from(db.exportDatabase());
    const equal = JSON.stringify(before) === JSON.stringify(expected);
    db.run('INSERT INTO a1_probe VALUES (2)');
    const first = db.flush();
    await Promise.resolve();
    db.run('INSERT INTO a1_probe VALUES (3)');
    await Promise.all([first, db.flush()]);
    const finalEqual = JSON.stringify(await readStored()) === JSON.stringify(Array.from(db.exportDatabase()));
    try { db.transaction(() => { db.run('INSERT INTO a1_probe VALUES (99)'); throw new Error('rollback'); }); } catch { /* expected */ }
    await db.flush();
    const rolledBack = db.rows('SELECT value FROM a1_probe ORDER BY value');
    // Injeção de falha no put real; restauração imediata do método.
    const original = IDBObjectStore.prototype.put;
    let rejected = false;
    let failedStatus = '';
    try {
      IDBObjectStore.prototype.put = function () { throw new DOMException('A1 injected failure', 'QuotaExceededError'); };
      db.run('INSERT INTO a1_probe VALUES (4)');
      try { await db.flush(); } catch { rejected = true; }
      failedStatus = db.getPersistenceStatus();
    } finally { IDBObjectStore.prototype.put = original; }
    await db.flush();
    return { initial, equal, finalEqual, rolledBack, rejected, failedStatus, recovered: db.getPersistenceStatus() };
  });
  expect(result).toEqual({ initial: 'saved', equal: true, finalEqual: true, rolledBack: [{value:1},{value:2},{value:3}], rejected: true, failedStatus: 'error', recovered: 'saved' });
  const verify = async (p: typeof page) => p.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    return db.rows('SELECT value FROM a1_probe ORDER BY value');
  });
  await page.reload();
  expect(await verify(page)).toEqual([{value:1},{value:2},{value:3},{value:4}]);
  await page.close();
  const reopened = await context.newPage();
  await reopened.route('**/a1-qualification.html', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>A1 qualification</title>'}));
  await reopened.goto('/a1-qualification.html');
  expect(await verify(reopened)).toEqual([{value:1},{value:2},{value:3},{value:4}]);
});
