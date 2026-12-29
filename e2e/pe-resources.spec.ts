import { declareTestOperator } from './helpers';
import { test, expect } from '@playwright/test';
import initSqlJs from 'sql.js';
import { readFile } from 'node:fs/promises';

for (const destructive of [false, true]) {
  const profile = destructive ? 'physical-destructive' : 'physical-nondestructive';
  test(`PE-05 • ${profile} • simulação, persistência e recuperação`, async ({ page, browser }) => {
    test.setTimeout(100_000);
    page.setDefaultTimeout(10_000);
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
    const number = (name: RegExp) =>
      page
        .getByRole('spinbutton', { name })
        .and(page.locator('input:not(section[aria-label="Simulação de recursos"] input)'));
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
    const resources = page.getByRole('region', { name: 'Simulação de recursos' });
    const first = resources.getByRole('article').first();
    await first.getByLabel('Fonte das premissas').fill('=teste;"PE05"');
    await first.getByLabel('Reserva (%)').fill('10');
    await first.getByLabel('Material (R$/unidade)').fill('2');
    await first.getByLabel('Execução (R$/execução)').fill('0');
    await first.getByLabel('Preparação (min/unidade)').fill('2');
    await first.getByLabel('Medição (min/execução)').fill('5');
    await expect(first).toContainText(destructive ? '318.00' : '28.00');
    await first.getByRole('button', { name: 'Duplicar cenário' }).click();
    const second = resources.getByRole('article').nth(1);
    await second.getByLabel('Dias', { exact: true }).fill('4');
    await expect(second).toContainText(destructive ? '192' : '288');
    await expect(ids).toHaveText(planned.slice(0, 60));
    await expect(first.getByRole('button', { name: 'Salvar cenário', exact: true })).toBeEnabled();
    const download = async (button: import('@playwright/test').Locator) => {
      const file = page.waitForEvent('download', { timeout: 10000 });
      await button.click();
      return readFile(await (await file).path());
    };
    const csvBytes = await download(first.getByRole('button', { name: 'Exportar CSV' }));
    expect(csvBytes.subarray(0, 3).toString('hex')).toBe('efbbbf');
    const scenarioCsv = csvBytes.toString('utf8');
    expect(scenarioCsv).toContain('"source";"\'=teste;""PE05"""');
    expect(scenarioCsv).toContain('"runs";"144"');
    const json = JSON.parse(
      (await download(first.getByRole('button', { name: 'Exportar cenário JSON' }))).toString(),
    );
    expect(json.scenario.assumptions.source).toBe('=teste;"PE05"');
    expect(json.result.totalCost).toBe(destructive ? 318 : 28);
    expect(scenarioCsv).toContain('"studyId";"' + json.studyId + '"');
    if (destructive) {
      await page.evaluate(() => {
        const original = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function () {
          IDBObjectStore.prototype.put = original;
          throw new DOMException('Falha PE05', 'QuotaExceededError');
        };
      });
    }
    const save = first.getByRole('button', { name: 'Salvar cenário', exact: true });
    await save.click();
    if (destructive) {
      await expect(resources.getByText(/persistência pendente/i).first()).toBeVisible();
      await expect(save).toBeDisabled();
      await resources.getByRole('button', { name: 'Recuperar persistência pendente' }).click();
      await expect(resources.getByText('Persistência recuperada.')).toBeVisible();
    } else
      await expect(resources.getByText('Cenário salvo com persistência confirmada.')).toBeVisible();
    await page.reload();
    await resources.getByRole('button', { name: 'Consultar cenários salvos' }).click();
    await expect(resources.getByText(/Vinculado ao plano atual/)).toBeVisible();
    await resources.getByRole('button', { name: 'Recuperar premissas' }).click();
    await expect(resources.getByRole('article')).toHaveCount(2);
    await expect(resources.getByRole('article').nth(1).getByLabel('Reserva (%)')).toHaveValue('10');
    await expect(ids).toHaveText(planned.slice(0, 60));
    const exportedScenario = page.waitForEvent('download');
    await resources.getByRole('button', { name: 'Exportar registro' }).click();
    const snapshot = JSON.parse(await readFile(await (await exportedScenario).path(), 'utf8'));
    expect(snapshot.payload.result.runs).toBe(144);
    expect(snapshot.payload.scientificApproval).toBe(false);
    expect(snapshot.actor).toContain('Operador de teste');
    expect(snapshot.studyVersion).toBe(Number(json.studyVersion));
    expect(snapshot.designId).toBe(json.designId);
    expect(snapshot.payload.result.assumptions).toEqual(json.scenario.assumptions);
    await expect(resources.getByRole('listitem')).toHaveCount(1);
    const url = page.url();
    await page.goto('/#/settings');
    const backup = await download(page.getByRole('button', { name: /Exportar banco/ }));
    const isolated = await browser.newContext();
    try {
      const other = await isolated.newPage();
      await other.goto(new URL('/#/settings', url).href);
      const recovery = other.getByRole('region', { name: 'Recuperação de dados locais' });
      const upload = recovery.getByLabel('Arquivo SQLite para restauração');
      const confirmRestore = async () => {
        const restore = recovery.getByRole('button', { name: 'Restaurar arquivo selecionado' });
        await expect(restore).toBeDisabled();
        await recovery.getByRole('checkbox', { name: /Confirmo a substituição/ }).check();
        const navigation = other.waitForEvent('framenavigated', { predicate: frame => frame === other.mainFrame() });
        await restore.click();
        await navigation;
        await expect(other.getByText('Offline · SQLite sincronizado', { exact: true })).toBeVisible();
      };
      await upload.setInputFiles({
        name: 'teste.sqlite',
        mimeType: 'application/octet-stream',
        buffer: backup,
      });
      await confirmRestore();
      await other.goto(url);
      await other.reload();
      const section = other.getByRole('region', { name: 'Simulação de recursos' });
      await section.getByRole('button', { name: 'Consultar cenários salvos' }).click();
      await expect(section.getByText(/Vinculado ao plano atual/)).toBeVisible();
      const copied = other.waitForEvent('download', { timeout: 10000 });
      await other.getByRole('button', { name: /Exportar registro/ }).click();
      expect(JSON.parse(await readFile(await (await copied).path(), 'utf8'))).toEqual(snapshot);
      const SQL = await initSqlJs();
      await other.goto(new URL('/#/settings', url).href);
      const auditDownload = other.waitForEvent('download', { timeout: 10000 });
      await other.getByRole('button', { name: /Exportar banco/ }).click();
      const restoredBytes = await readFile(await (await auditDownload).path());
      const db = new SQL.Database(restoredBytes);
      try {
        const rows = db.exec(
          "SELECT after_json FROM audit_logs WHERE validation_id=? AND entity='resource_scenario' AND action='create'",
          [snapshot.validationId],
        )[0].values;
        expect(rows).toHaveLength(1);
        expect(JSON.parse(String(rows[0][0])).id).toBe(snapshot.id);
        if (!destructive) {
          // Fixture independente com o mesmo desenho em outro estudo e bloqueio do original.
          const otherId = 'val_pe05_isolado';
          for (const table of ['validations', 'designs']) {
            const columns = db
              .exec('PRAGMA table_info(' + table + ')')[0]
              .values.map((row) => String(row[1]));
            const fields = columns.map((c) =>
              c === 'id'
                ? table === 'validations'
                  ? "'val_pe05_isolado'"
                  : "'design_pe05_isolado'"
                : c === 'validation_id'
                  ? "'val_pe05_isolado'"
                  : '"' + c + '"',
            );
            db.run(
              'INSERT INTO ' +
                table +
                ' SELECT ' +
                fields.join(',') +
                ' FROM ' +
                table +
                ' WHERE id=?',
              [table === 'validations' ? snapshot.validationId : snapshot.designId],
            );
          }
          db.run('UPDATE validations SET locked=1 WHERE id=?', [snapshot.validationId]);
          await upload.setInputFiles({
            name: 'bloqueado.sqlite',
            mimeType: 'application/octet-stream',
            buffer: Buffer.from(db.export()),
          });
          await confirmRestore();
          await other.goto(url);
          await other.reload();
          await section.getByLabel('Fonte das premissas').fill('Teste bloqueado');
          await expect(
            section.getByRole('button', { name: 'Salvar cenário', exact: true }),
          ).toBeDisabled();
          await other.goto(url.replace(snapshot.validationId, otherId));
          await expect(section.getByLabel('Fonte das premissas')).toHaveValue('');
          await section.getByRole('button', { name: 'Consultar cenários salvos' }).click();
          await expect(section.getByText('Nenhum cenário salvo neste estudo.')).toBeVisible();
          await expect(section.getByRole('listitem')).toHaveCount(0);
        }
      } finally {
        db.close();
      }
    } finally {
      await isolated.close();
    }
    await page.goto(url);
    if (destructive) {
      const SQL = await initSqlJs();
      const legacyDb = new SQL.Database(backup);
      const [created, seed] = legacyDb.exec('SELECT created_at, seed FROM designs WHERE id=?', [
        snapshot.designId,
      ])[0].values[0];
      legacyDb.close();
      const context = {
        study: snapshot.validationId,
        version: snapshot.studyVersion,
        design: snapshot.designId,
        created,
        seed,
        baseline: json.baseline,
      };
      const key = 'vm:pe05:1:' + JSON.stringify(context);
      const raw = JSON.stringify({
        schema: 'PE05-local-1',
        context,
        savedAt: new Date().toISOString(),
        scenarios: [
          {
            ...json.scenario,
            assumptions: { ...json.scenario.assumptions, source: 'Cotação legada' },
          },
        ],
      });
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, raw]);
      await page.reload();
      await resources.getByRole('button', { name: 'Consultar cópia local anterior' }).click();
      await resources.getByRole('button', { name: 'Adicionar cenário local 1' }).click();
      await expect(second.getByLabel('Fonte das premissas')).toHaveValue('Cotação legada');
      await resources.getByRole('button', { name: 'Consultar cenários salvos' }).click();
      await expect(resources.getByRole('listitem')).toHaveCount(1);
      await second.getByRole('button', { name: 'Salvar cenário', exact: true }).click();
      await expect(resources.getByRole('listitem')).toHaveCount(2);
      await page.reload();
      await resources.getByRole('button', { name: 'Consultar cenários salvos' }).click();
      await expect(resources.getByRole('listitem')).toHaveCount(2);
      expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw);
    }
    await days.fill('5');
    await page.getByRole('button', { name: 'Realeatorizar' }).click();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(page.getByText('Delineamento salvo.')).toBeVisible();
    await resources.getByRole('button', { name: 'Consultar cenários salvos' }).click();
    await expect(resources.getByText(/Desatualizado/)).toHaveCount(destructive ? 2 : 1);
    for (const button of await resources.getByRole('button', { name: 'Recuperar premissas' }).all())
      await expect(button).toBeDisabled();
  });
}
