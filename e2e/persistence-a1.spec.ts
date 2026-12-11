import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

async function isolated(page: Page) {
  await page.route('**/a1-qualification.html', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>A1 qualification</title>',
  }));
  await page.goto('/a1-qualification.html');
}

async function scenario(page: Page, id: number) {
  return page.evaluate(async (id) => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.initDb();
    const stored = async () => new Promise<Uint8Array>((resolve, reject) => {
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
    const equal = async () => JSON.stringify(Array.from(await stored())) === JSON.stringify(Array.from(db.exportDatabase()));
    if (id === 1) return db.getPersistenceStatus() === 'saved' && (await stored()).byteLength > 0;
    if (id === 11) return db.rows('SELECT value FROM a1_probe ORDER BY value');
    db.run('CREATE TABLE a1_probe (value INTEGER)');
    db.run('INSERT INTO a1_probe VALUES (1)');
    await db.flush();
    if (id === 2 || id === 3) return equal();
    if (id === 5) {
      for (let i=2;i<=5;i++) { db.run('INSERT INTO a1_probe VALUES (?)',[i]); await db.flush(); }
      return await equal() && db.rows('SELECT value FROM a1_probe').length === 5;
    }
    if (id === 6) {
      // Inserir a segunda alteração enquanto o primeiro put está em curso.
      const original = IDBObjectStore.prototype.put;
      let injected = false;
      try {
        IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
          const request = original.apply(this,args);
          if (!injected) { injected = true; db.run('INSERT INTO a1_probe VALUES (3)'); }
          return request;
        };
        db.run('INSERT INTO a1_probe VALUES (2)');
        await db.flush();
      } finally { IDBObjectStore.prototype.put = original; }
      await db.flush();
      return injected && await equal() && JSON.stringify(db.rows('SELECT value FROM a1_probe ORDER BY value')) === JSON.stringify([{value:1},{value:2},{value:3}]);
    }
    if (id === 9) {
      const before = Array.from(await stored());
      try { db.transaction(() => { db.run('INSERT INTO a1_probe VALUES (99)'); throw new Error('rollback'); }); } catch { /* expected */ }
      await db.flush();
      return JSON.stringify(before) === JSON.stringify(Array.from(await stored())) && JSON.stringify(db.rows('SELECT value FROM a1_probe')) === JSON.stringify([{value:1}]);
    }
    const before = Array.from(await stored());
    const original = IDBObjectStore.prototype.put;
    let rejected = false;
    try {
      IDBObjectStore.prototype.put = function () { throw new DOMException('A1 injected failure','QuotaExceededError'); };
      db.run('INSERT INTO a1_probe VALUES (2)');
      try { await db.flush(); } catch { rejected = true; }
    } finally { IDBObjectStore.prototype.put = original; }
    const failed = rejected && db.getPersistenceStatus() === 'error' && JSON.stringify(before) === JSON.stringify(Array.from(await stored()));
    if (id === 7) return failed;
    await db.flush();
    return failed && db.getPersistenceStatus() === 'saved' && await equal();
  }, id);
}

for (const [id, label] of [[1,'inicialização'],[2,'snapshot'],[5,'gravações sucessivas'],[6,'alteração durante put'],[7,'falha sem confirmação'],[8,'recuperação'],[9,'rollback']] as const) {
  test('A1-E2E-' + String(id).padStart(2,'0') + ': ' + label, async ({page}) => {
    await isolated(page);
    expect(await scenario(page,id)).toBe(true);
  });
}

test('A1-E2E-03: recarregamento', async ({page}) => {
  await isolated(page);
  expect(await scenario(page,3)).toBe(true);
  await page.reload();
  expect(await scenario(page,11)).toEqual([{value:1}]);
});

test('A1-E2E-04: encerra processo Chromium e recupera perfil persistente', async ({ baseURL }) => {
  const profile = await mkdtemp(join(tmpdir(), 'vm-a1-'));
  try {
    for (const write of [true, false]) {
      const ctx = await chromium.launchPersistentContext(profile, { headless: true });
      try {
        const page = ctx.pages()[0] ?? await ctx.newPage();
        await page.route('**/a1-qualification.html', route => route.fulfill({
          contentType: 'text/html', body: '<!doctype html><title>A1 qualification</title>',
        }));
        await page.goto(new URL('/a1-qualification.html', baseURL).href);
        const values = await page.evaluate(async (write) => {
          const path = '/src/lib/db.ts';
          const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
          await db.initDb();
          if (write) {
            db.run('CREATE TABLE a1_restart (value INTEGER)');
            db.run('INSERT INTO a1_restart VALUES (42)');
            await db.flush();
          }
          return db.rows('SELECT value FROM a1_restart');
        }, write);
        expect(values).toEqual([{value:42}]);
      } finally { await ctx.close(); }
    }
  } finally { await rm(profile, {recursive:true, force:true}); }
});

test('A1-E2E-10: indicador visual acompanha falha e recuperação', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Offline · SQLite sincronizado', {exact:true})).toBeVisible();
  await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    const original = IDBObjectStore.prototype.put;
    try {
      IDBObjectStore.prototype.put = function () { throw new DOMException('A1 injected failure', 'QuotaExceededError'); };
      db.run('CREATE TABLE a1_ui_probe (value INTEGER)');
      try { await db.flush(); } catch { /* expected */ }
    } finally { IDBObjectStore.prototype.put = original; }
  });
  await expect(page.getByText('Falha ao salvar localmente', {exact:true})).toBeVisible();
  await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    await db.flush();
  });
  await expect(page.getByText('Offline · SQLite sincronizado', {exact:true})).toBeVisible();
});
