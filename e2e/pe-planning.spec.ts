import { declareTestOperator } from './helpers';
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

for (const destructive of [false, true]) {
  const profile = destructive ? 'physical-destructive' : 'physical-nondestructive';
  test(`PE-01 a PE-03 • ${profile} • sorteio, CSV, reabertura e coleta`, async ({ page }) => {
    test.setTimeout(60_000);
    await declareTestOperator(page);
    await page.getByRole('link', { name: 'Painel', exact: true }).click();
    await page.getByRole('main').getByRole('button', { name: 'Nova validação' }).click();
    await page.getByRole('tab', { name: 'Novo método' }).click();
    await page.getByLabel('Código').fill('PE-03');
    await page.getByLabel('Nome do método').fill('Estudo fictício PE-03');
    await page.getByLabel('Família de ensaio').selectOption(profile);
    await page.getByRole('button', { name: 'Criar método e validação' }).click();
    await expect(page.getByRole('heading', { name: 'Método e identificação' })).toBeVisible();
    await page.getByRole('button', { name: /Delineamento/ }).click();
    const totals = page.getByTestId('physical-counts');
    await expect(totals).toBeVisible();
    const number = (name: RegExp) => page.getByRole('spinbutton', { name });
    const days = number(/^Dias/);
    await days.fill('0');
    await days.blur();
    await expect(days).toHaveValue('0');
    await expect(page.getByText('Revise os parâmetros')).toBeVisible();
    const csv = page.getByRole('button', { name: 'Exportar plano CSV' });
    await expect(csv).toBeDisabled();
    await days.fill(destructive ? '3' : '2');
    await expect(days).toHaveValue(destructive ? '3' : '2');
    await number(/^Lotes/).fill('2');
    await number(/^Operadores/).fill('3');
    await number(/^Réplicas por amostra e dia/).fill('2');
    await number(destructive ? /^Amostras por lote/ : /^Peças por lote/).fill(
      destructive ? '4' : '6',
    );
    await expect(totals).toContainText('144');
    await expect(totals).toContainText(destructive ? '48' : '72');
    await expect(csv).toBeDisabled();
    await page.getByRole('button', { name: 'Realeatorizar' }).click();
    const table = page.getByRole('table').filter({ hasText: 'ID da execução' });
    const ids = table.locator('tbody tr td:nth-child(2)');
    await expect(ids).toHaveCount(60);
    const exported = page.waitForEvent('download');
    await csv.click();
    const file = await readFile(await (await exported).path(), 'utf8');
    const rows = file.trim().split(/\r?\n/).slice(1);
    expect(rows.length).toBe(144);
    const planned = rows.map((row) => row.split(';')[1]);
    expect(new Set(planned).size).toBe(144);
    expect(await ids.allTextContents()).toEqual(planned.slice(0, 60));
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(page.getByText('Delineamento salvo.')).toBeVisible();
    await page.reload();
    await expect(ids).toHaveText(planned.slice(0, 60));
    const reexported = page.waitForEvent('download');
    await csv.click();
    expect(await readFile(await (await reexported).path(), 'utf8')).toBe(file);
    const comparison = page.getByTestId('pe04');
    const summary = comparison.locator('summary');
    await summary.press('Enter');
    const examples = comparison.getByRole('button', { name: 'Exemplos X e N' });
    await examples.press('Space');
    await expect(examples).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('pe04-crossed')).toContainText('12 peças reutilizáveis');
    await expect(page.getByTestId('pe04-nested')).toContainText('144 corpos de prova');
    const reusable = comparison.getByLabel('A peça admite novas medições');
    if (destructive) {
      await expect(reusable).toBeDisabled();
    } else {
      await expect(page.getByTestId('pe04-mixed')).toContainText('Somente estudo');
      await reusable.press('Space');
    }
    await expect(page.getByTestId('pe04-crossed')).toContainText('Inviável');
    await expect(page.getByTestId('pe04-crossed')).toContainText('reuso');
    await comparison.getByLabel('Há corpos equivalentes por origem').uncheck();
    await expect(page.getByTestId('pe04-nested')).toContainText('Inviável');
    await summary.press('Enter');
    const resources = page.getByTestId('pe05');
    await resources.locator('summary').press('Enter');
    const a = page.getByTestId('scenario-A');
    await expect(a).toContainText(/R\$\s*288,00/);
    await expect(a).toContainText('720 min');
    await resources.getByRole('button', { name: 'Duplicar cenário A' }).click();
    const b = page.getByTestId('scenario-B');
    await b.getByLabel('Dias de ensaio').fill(destructive ? '4' : '3');
    await expect(b).toContainText(destructive ? '192 corpos de prova' : '12 peças');
    await expect(b).toContainText(destructive ? /R\$\s*384,00/ : /R\$\s*432,00/);
    await b.getByLabel('Capacidade').fill('40');
    await expect(b).toContainText('Capacidade insuficiente');
    await b.getByLabel('Custo (R$/execução)').fill('');
    await expect(b).toContainText('Custo estimadoIndisponível');
    await expect(a).toContainText(/R\$\s*288,00/);
    await resources.locator('summary').press('Enter');
    await expect(ids).toHaveText(planned.slice(0, 60));
    await expect(csv).toBeEnabled();
    await page.getByRole('button', { name: 'Salvar e continuar' }).click();
    await page.getByRole('button', { name: 'Do plano' }).click();
    await page.getByRole('button', { name: /Preencher 144/ }).click();
    await expect(page.getByTestId('linked-count')).toHaveText('144 de 144 execuções vinculadas');
    await expect(page.locator('[data-col="runOrder"]').first()).toHaveAttribute(
      'title',
      planned[0],
    );
    await page.locator('[data-col="value"]').first().fill('12');
    await page.getByRole('button', { name: 'Salvar e analisar' }).click();
    await expect(page.getByRole('heading', { name: 'Resumo descritivo por dia' })).toBeVisible();
    await expect(page.getByText(/sem parecer de conformidade/)).toBeVisible();
    await expect(
      page.getByText(/precisão registrados — 1.*144 execuções planejadas/),
    ).toBeVisible();
  });
}
