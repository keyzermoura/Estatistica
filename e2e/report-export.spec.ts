import { createHash } from 'node:crypto';
import JSZip from 'jszip';
import initSqlJs from 'sql.js';
import { readFile, stat } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { openDemoAnalysis } from './helpers';

test('gera a prévia do relatório e exporta DOCX e pacote de evidências', async ({ page }) => {
  test.setTimeout(120_000);

  await openDemoAnalysis(page);
  await page.getByRole('button', { name: /Relatório/ }).click();
  await expect(page.getByRole('heading', { name: 'Relatório e assinaturas' })).toBeVisible();
  await expect(page.getByText('Prévia ainda não gerada')).toBeVisible();

  await page.getByRole('button', { name: 'Gerar prévia do relatório' }).click();
  await expect(page.getByRole('heading', { name: /Relatório de Validação/ })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('Hash SHA-256:')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Exportações' })).toBeVisible();

  const docxPromise = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByRole('button', { name: 'DOCX', exact: true }).click();
  const docx = await docxPromise;
  expect(docx.suggestedFilename()).toMatch(/relatorio\.docx$/);
  expect(await docx.failure()).toBeNull();
  const docxPath = await docx.path();
  expect(docxPath).not.toBeNull();
  expect((await stat(docxPath!)).size).toBeGreaterThan(1_000);

  const zipPromise = page.waitForEvent('download', { timeout: 90_000 });
  await page.getByRole('button', { name: 'Pacote de evidências' }).click();
  const zip = await zipPromise;
  expect(zip.suggestedFilename()).toMatch(/evidencias\.zip$/);
  expect(await zip.failure()).toBeNull();
  const zipPath = await zip.path();
  expect(zipPath).not.toBeNull();
  expect((await stat(zipPath!)).size).toBeGreaterThan(1_000);

  const archive = await JSZip.loadAsync(await readFile(zipPath!), { checkCRC32: true });
  const files = archive.filter((_, entry) => !entry.dir);
  const manifest = files.find((entry) => entry.name.endsWith('/MANIFESTO.txt'))!;
  const folder = archive.folder(manifest.name.split('/')[0])!;
  const text = await manifest.async('string');
  const hash = await page.getByText('Hash SHA-256:').locator('span').innerText();
  expect(hash).toMatch(/^[a-f0-9]{64}$/);
  expect(text).toContain('Hash do relatório: ' + hash);
  expect(files).toHaveLength(7);
  const names = [
    'dados.csv',
    'metodo.json',
    'resultados.json',
    'relatorio.docx',
    'relatorio.pdf',
    'banco.sqlite',
  ];
  const lines = text.split(/\r?\n/).filter((line) => /^[a-f0-9]{64}  /.test(line));
  expect(lines).toHaveLength(names.length);
  for (const name of names) {
    const bytes = await folder.file(name)!.async('nodebuffer');
    expect(bytes.length).toBeGreaterThan(0);
    expect(lines).toContain(createHash('sha256').update(bytes).digest('hex') + '  ' + name);
  }
  const SQL = await initSqlJs();
  const db = new SQL.Database(await folder.file('banco.sqlite')!.async('uint8array'));
  try {
    expect(db.exec('PRAGMA integrity_check')[0].values).toEqual([['ok']]);
    const id = page.url().split('/validation/')[1].split(/[/?#]/)[0];
    const rows = db.exec('SELECT content_json FROM reports WHERE validation_id = ?', [id])[0]
      .values;
    expect(rows).toHaveLength(1);
    expect(JSON.parse(String(rows[0][0])).auditHash).toBe(hash);
  } finally {
    db.close();
  }
});

test('NC008 bloqueia todos os formatos após editar a configuração da prévia', async ({ page }) => {
  await openDemoAnalysis(page);
  await page.getByRole('button', { name: /Relatório/ }).click();
  await page.getByRole('button', { name: 'Gerar prévia do relatório' }).click();
  await expect(page.getByText('Hash SHA-256:')).toBeVisible();
  const downloads: string[] = [];
  page.on('download', (file) => downloads.push(file.suggestedFilename()));
  await page.getByLabel('Nome do laboratório').fill('Laboratório de teste NC008');
  for (const name of [
    'Resultados JSON',
    'Dados XLSX',
    'HTML',
    'PDF',
    'DOCX',
    'Pacote de evidências',
  ]) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByText(/Configuração alterada/).last()).toBeVisible();
    expect(downloads).toEqual([]);
  }
  await page.getByRole('button', { name: 'Salvar configuração' }).click();
  await expect(page.getByText('Configuração do relatório salva.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Nome do laboratório')).toHaveValue('Laboratório de teste NC008');
  await page.getByRole('button', { name: 'Resultados JSON' }).click();
  await expect(page.getByText(/Configuração alterada/)).toBeVisible();
  expect(downloads).toEqual([]);
  await page.getByRole('button', { name: 'Regenerar prévia' }).click();
  await expect(page.getByText('Prévia do relatório gerada e registrada.')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Resultados JSON' }).click();
  expect(await (await download).failure()).toBeNull();
});

test('NC008 não confirma gravação nem exporta ZIP após falha do IndexedDB', async ({ page }) => {
  await openDemoAnalysis(page);
  await page.getByRole('button', { name: /Etapa 6 Relatório/ }).click();
  await page.getByRole('button', { name: 'Gerar prévia do relatório' }).click();
  await expect(page.getByText('Hash SHA-256:')).toBeVisible();
  const downloads: string[] = [];
  page.on('download', (file) => downloads.push(file.suggestedFilename()));
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('NC008', 'QuotaExceededError');
    };
  });
  await page.getByLabel('Nome do laboratório').fill('Teste de falha');
  await page.getByRole('button', { name: 'Salvar configuração' }).click();
  await expect(page.getByText(/persistência pendente/i).first()).toBeVisible();
  await expect(page.getByText('Configuração do relatório salva.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Pacote de evidências' }).click();
  await expect(page.getByText(/Exportação bloqueada/)).toBeVisible();
  expect(downloads).toEqual([]);
});
