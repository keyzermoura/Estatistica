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
