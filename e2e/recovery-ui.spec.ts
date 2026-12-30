import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const panel = (page: Page) => page.getByRole('region', { name: 'Recuperação de dados locais' });
const synchronized = (page: Page) => expect(page.getByText('Offline · SQLite sincronizado', { exact: true })).toBeVisible();
const selectFile = (page: Page, bytes: Buffer, name = 'backup.sqlite') => panel(page).getByLabel('Arquivo SQLite para restauração').setInputFiles({ name, mimeType: 'application/x-sqlite3', buffer: bytes });
const confirm = (page: Page) => panel(page).getByRole('checkbox', { name: /Confirmo a substituição/ }).check();
const restore = (page: Page) => panel(page).getByRole('button', { name: 'Restaurar arquivo selecionado' });
async function restoreAndWait(page: Page) {
  const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame() });
  await restore(page).click();
  await navigation;
  await synchronized(page);
}
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('VM-INT-07D • falha de abertura permite resgatar bytes e restaurar sem reset silencioso', async ({ page }) => {
  await page.goto('/');
  await synchronized(page);
  const valid = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    db.run('CREATE TABLE vm07d_probe(value INTEGER)');
    db.run('INSERT INTO vm07d_probe VALUES (42)');
    await db.flush();
    const bytes = Array.from(db.exportDatabase());
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('keyval-store');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const connection = open.result;
        const tx = connection.transaction('keyval', 'readwrite');
        tx.objectStore('keyval').put(new Uint8Array(0), 'validametodo.sqlite.v1');
        tx.oncomplete = () => { connection.close(); resolve(); };
        tx.onabort = () => { connection.close(); reject(tx.error); };
      };
    });
    return bytes;
  });
  await page.reload();
  await expect(page.getByText('Backup local vazio; recuperação necessária', { exact: true })).toBeVisible();
  const pending = page.waitForEvent('download');
  await panel(page).getByRole('button', { name: 'Baixar cópia local gravada' }).click();
  const downloaded = await pending;
  const raw = await readFile(await downloaded.path());
  expect(raw.byteLength).toBe(0);
  await expect(panel(page).getByRole('status')).toContainText(hash(raw));
  await expect(panel(page).getByRole('status')).toContainText('Cópia vazia');
  await panel(page).getByRole('button', { name: 'Baixar backup anterior à migração' }).click();
  await expect(panel(page).getByRole('status')).toHaveText('Nenhuma cópia disponível neste navegador.');
  await selectFile(page, Buffer.alloc(0), 'invalid.sqlite');
  await expect(restore(page)).toBeDisabled();
  await confirm(page);
  await restore(page).click();
  await expect(panel(page).getByRole('alert')).toContainText('Falha na restauração: Arquivo de backup vazio');
  await expect(restore(page)).toBeDisabled();
  const preserved = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    return (await db.exportStoredSnapshot('current'))?.byteLength;
  });
  expect(preserved).toBe(0);
  await selectFile(page, Buffer.from(valid));
  await confirm(page);
  await restoreAndWait(page);
  const recovered = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    return { data: db.rows('SELECT value FROM vm07d_probe'), prior: (await db.exportRecoveryBackup('import'))?.byteLength };
  });
  expect(recovered).toEqual({ data: [{ value: 42 }], prior: 0 });
});

test('VM-INT-07D • Configurações: exporta backup exato, cancela e só restaura após confirmação', async ({ page }) => {
  await page.goto('/#/settings');
  await synchronized(page);
  const candidate = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    db.run('CREATE TABLE vm07d_probe(value INTEGER)');
    db.run('INSERT INTO vm07d_probe VALUES (1)');
    await db.flush();
    const original = db.exportDatabase();
    db.run('UPDATE vm07d_probe SET value=2');
    await db.flush();
    const next = db.exportDatabase();
    await db.importDatabase(original);
    return Array.from(next);
  });
  const pending = page.waitForEvent('download');
  await panel(page).getByRole('button', { name: 'Baixar backup anterior à importação' }).click();
  const bytes = await readFile(await (await pending).path());
  expect(bytes.equals(Buffer.from(candidate))).toBe(true);
  await expect(panel(page).getByRole('status')).toContainText(hash(bytes));
  await selectFile(page, bytes);
  await expect(restore(page)).toBeDisabled();
  await panel(page).getByRole('button', { name: 'Cancelar restauração' }).click();
  await expect(restore(page)).toHaveCount(0);
  const probe = () => page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    return db.rows('SELECT value FROM vm07d_probe');
  });
  expect(await probe()).toEqual([{ value: 1 }]);
  await selectFile(page, bytes);
  await confirm(page);
  await restoreAndWait(page);
  await expect(panel(page)).toBeVisible();
  expect(await probe()).toEqual([{ value: 2 }]);
});

test('VM-INT-07D • restauração de base válida e vazia não injeta demonstrações', async ({ page }) => {
  await page.goto('/#/settings');
  await synchronized(page);
  const empty = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    const original = db.exportDatabase();
    await db.resetDatabase();
    const bytes = Array.from(db.exportDatabase());
    await db.importDatabase(original);
    return bytes;
  });
  await selectFile(page, Buffer.from(empty));
  await confirm(page);
  await restoreAndWait(page);
  await expect(panel(page)).toBeVisible();
  const count = await page.evaluate(async () => {
    const path = '/src/lib/db.ts';
    const db = await import(/* @vite-ignore */ path) as typeof import('../src/lib/db');
    return { methods: db.row('SELECT COUNT(*) AS n FROM methods'), newInstallation: db.isNewInstallation() };
  });
  expect(count).toEqual({ methods: { n: 0 }, newInstallation: false });
});
