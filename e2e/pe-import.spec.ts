import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import * as XLSX from 'xlsx';
import { declareTestOperator } from './helpers';

test('PE-07 • importa o modelo, preserva a coleta em caso de erro e confirma o separador decimal', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await declareTestOperator(page);
  await page.getByRole('link', { name: 'Painel', exact: true }).click();
  await page.getByRole('main').getByRole('button', { name: 'Nova validação' }).click();
  await page.getByRole('tab', { name: 'Novo método' }).click();
  await page.getByLabel('Código').fill('PE-07');
  await page.getByLabel('Nome do método').fill('Estudo fictício de diâmetro');
  await page.getByLabel('Família de ensaio').selectOption('physical-nondestructive');
  await page.getByLabel('Unidade', { exact: true }).fill('mm');
  await page.getByRole('button', { name: 'Criar método e validação' }).click();
  await page.getByRole('button', { name: /Delineamento/ }).click();
  await page.getByRole('button', { name: 'Realeatorizar' }).click();
  await page.getByRole('button', { name: 'Salvar e continuar' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Modelo', exact: true }).click();
  const original = await readFile(await (await download).path());
  const workbook = XLSX.read(original);
  const sheet = workbook.Sheets.Coleta;
  const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
  const id = matrix[1][matrix[0].indexOf('ID da execução')];
  expect(id).toBeTruthy();
  sheet[XLSX.utils.encode_cell({ r: 1, c: matrix[0].indexOf('Valor') })] = { v: 1.234, t: 'n' };
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const hash = createHash('sha256').update(buffer).digest('hex');
  const file = page.locator('input[type="file"]');
  await file.setInputFiles({
    name: 'coleta.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  });
  const modal = page.getByRole('dialog');
  const apply = modal.getByRole('button', { name: 'Aplicar à coleta' });
  await expect(modal.getByTestId('pe08-preview')).toContainText('Ausentes: 0');
  await expect(modal).toContainText(id);
  await expect(modal).toContainText('1,234');
  await apply.click();
  const order = page.locator('[data-col="runOrder"]').first();
  await expect(order).toHaveAttribute('title', id);
  await page.getByRole('button', { name: 'Salvar dados' }).click();
  await expect(page.getByText('Dados de coleta salvos.')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('pe08-saved')).toContainText('Com valor numérico: 1');
  await page.getByText(/Última importação salva/).click();
  await expect(page.getByText(hash, { exact: false })).toBeVisible();
  const csv = async (value: string, unit: string) =>
    file.setInputFiles({
      name: 'externo.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(`Amostra;Parte;Valor;Unidade\n001;0001;${value};${unit}`),
    });
  await csv('0,25', 'cm');
  await expect(modal).toContainText('Unidade divergente');
  await expect(apply).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await expect(order).toHaveAttribute('title', id);
  await csv('3,125', 'mm');
  await expect(modal).toContainText('ambíguo');
  await expect(apply).toBeDisabled();
  await modal.getByLabel('Separador decimal').selectOption('comma');
  await expect(modal).toContainText('Sem vínculo');
  await expect(modal).toContainText('0001');
  await apply.click();
  await expect(page.locator('[data-col="value"]').first()).toHaveValue(/3[.,]125/);
  await page.reload();
  await expect(order).toHaveAttribute('title', id);
});
