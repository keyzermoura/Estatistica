import { test, expect } from '@playwright/test';
import { cardByHeading, declareTestOperator } from './helpers';

test('VM-INT • orçamento vazio e rascunho inválido não interrompem a análise', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await declareTestOperator(page);
  await page.getByRole('link', { name: 'Painel', exact: true }).click();
  await page.getByRole('main').getByRole('button', { name: 'Nova validação' }).click();
  await page.getByRole('tab', { name: 'Novo método' }).click();
  await page.getByLabel('Código').fill('VM-INT-GUM-E2E');
  await page.getByLabel('Nome do método').fill('Estudo fictício de orçamento');
  await page.getByLabel('Família de ensaio').selectOption('physical-nondestructive');
  await page.getByRole('button', { name: 'Criar método e validação' }).click();
  await expect(page.getByRole('heading', { name: 'Método e identificação' })).toBeVisible();
  await page.getByRole('button', { name: /Análise/ }).click();
  await expect(page.getByRole('heading', { name: 'Análise estatística e incerteza' })).toBeVisible();

  await page.getByRole('tab', { name: /^Incerteza GUM/ }).click();
  const budget = cardByHeading(page, 'Orçamento de incerteza (GUM)');
  await expect(budget.getByText('Nenhuma fonte de incerteza', { exact: true })).toBeVisible();
  await expect(budget.getByText('Resultado GUM', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: /^Conformidade & Regra/ }).click();
  await expect(page.getByText('Decisão de conformidade não avaliada nesta prévia')).toBeVisible();
  await page.getByRole('tab', { name: /^Incerteza GUM/ }).click();

  await budget.getByRole('button', { name: 'Fonte', exact: true }).click();
  const source = budget.locator('tbody tr').first();
  await source.getByPlaceholder('Ex.: calibração da balança').fill('Fonte fictícia de calibração');
  const value = source.locator('input[type="number"]').nth(0);
  const divisor = source.locator('input[type="number"]').nth(1);
  const save = budget.getByRole('button', { name: 'Salvar orçamento' });

  await value.fill('-0.2');
  await expect(budget.getByText('Orçamento de incerteza inválido', { exact: true })).toBeVisible();
  await expect(budget.getByText('Resultado GUM', { exact: true })).toHaveCount(0);
  await expect(save).toBeDisabled();
  await expect(budget.getByRole('button', { name: 'Simular Monte Carlo' })).toBeDisabled();

  await value.fill('0.2');
  await divisor.fill('0');
  await expect(budget.getByText('Orçamento de incerteza inválido', { exact: true })).toBeVisible();
  await expect(save).toBeDisabled();

  await divisor.fill('2');
  await expect(budget.getByText('Orçamento de incerteza inválido', { exact: true })).toHaveCount(0);
  await expect(budget.getByText('Resultado GUM', { exact: true })).toBeVisible();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText('Orçamento de incerteza salvo.', { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole('tab', { name: /^Incerteza GUM/ }).click();
  await expect(source.getByPlaceholder('Ex.: calibração da balança')).toHaveValue('Fonte fictícia de calibração');
  await expect(value).toHaveValue('0.2');
  await expect(divisor).toHaveValue('2');
  await source.getByRole('button', { name: 'Remover fonte' }).click();
  await expect(budget.getByText('Nenhuma fonte de incerteza', { exact: true })).toBeVisible();
  await expect(budget.getByText('Resultado GUM', { exact: true })).toHaveCount(0);
  await save.click();
  await expect(page.getByText('Orçamento de incerteza salvo.', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: /^Incerteza GUM/ }).click();
  await expect(budget.getByText('Nenhuma fonte de incerteza', { exact: true })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
