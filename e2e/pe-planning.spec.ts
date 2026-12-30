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
    const comparison = page.getByTestId('pe04');
    const summary = comparison.locator('summary');
    await summary.press('Enter');
    const examples = comparison.getByRole('button', { name: 'Exemplos X e N' });
    await examples.press('Space');
    await expect(examples).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('pe04-crossed')).toContainText('12 peças reutilizáveis');
    await expect(page.getByTestId('pe04-nested')).toContainText('144 corpos de prova');
    const first = page.getByTestId('resources-0');
    await expect(first).toContainText('Indisponível');
    const price = first.getByLabel('Custo (R$/execução)');
    const money = first.locator('dl > div').filter({ hasText: 'Custo de execução' }).locator('dd');
    await expect(money).toHaveText('Indisponível');
    await price.fill('0');
    await expect(money).toHaveText('0,00');
    await price.fill('2,00');
    const capacity = first.getByLabel('Capacidade (execuções/dia)');
    await capacity.fill('40');
    await expect(first).toContainText(
      destructive ? 'Déficit de 8 execuções' : 'Déficit de 32 execuções',
    );
    await capacity.fill(destructive ? '48' : '72');
    await expect(first).toContainText('Capacidade diária suficiente.');
    await first.getByLabel('Medição (min/execução)').fill('5');
    await expect(first).toContainText('288,00');
    await expect(first).toContainText('720');
    await page.getByRole('button', { name: 'Duplicar cenário A' }).click();
    const second = page.getByTestId('resources-1');
    await second.getByLabel('Dias experimentais').fill('4');
    await expect(second.getByLabel('Dias experimentais')).toHaveValue('4');
    await expect(first.getByLabel('Dias experimentais')).toHaveValue(destructive ? '3' : '2');
    await expect(second).toContainText(destructive ? '384,00' : '576,00');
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
    if (destructive) {
      await page.getByRole('button', { name: 'Salvar dados' }).click();
      await expect(page.getByText('Dados de coleta salvos.')).toBeVisible();
      await page.getByText('Desvios por execução e histórico da coleta').click();
      await page.getByTestId('pe08-run').selectOption({ index: 2 });
      await page.getByLabel('Situação do corpo').selectOption({ label: 'Perda' });
      await page.getByLabel('Responsável pela baixa').fill('Ana');
      const retire = page.getByRole('button', { name: 'Registrar baixa' });
      await expect(retire).toBeDisabled();
      await page.getByLabel('Motivo da baixa').fill('Perda durante montagem');
      page.once('dialog', (dialog) => dialog.accept());
      await retire.click();
      await expect(page.getByText(/Ana · run:.*Perda durante montagem/)).toBeVisible();
      await page.reload();
      await page.getByText('Desvios por execução e histórico da coleta').click();
      await expect(page.getByText(/Ana · run:.*Perda durante montagem/)).toBeVisible();
      const register = page.getByRole('region', { name: 'Registro formal de desvios' });
      await expect(register.getByTestId('pe08-deviation-count')).toHaveText('1 registro(s) · 1 pendente(s) ou escalado(s)');
      await register.getByLabel('Desvio para revisão').selectOption({ index: 1 });
      await register.getByLabel(/Identificação declarada do revisor/).fill('Bia');
      await register.getByLabel(/Fundamento da revisão/).fill('Perda documentada; avaliar viabilidade do plano.');
      await register.getByRole('button', { name: 'Registrar revisão documental' }).click();
      await expect(register.getByTestId('pe08-deviation-count')).toHaveText('1 registro(s) · 0 pendente(s) ou escalado(s)');
      await page.reload();
      await expect(register.getByTestId('pe08-deviation-count')).toHaveText('1 registro(s) · 0 pendente(s) ou escalado(s)');
      await register.getByText('Consultar registros e revisões').click();
      await expect(register.getByText(/Documentado · v1 · Bia/)).toBeVisible();
    }
    await page.getByRole('button', { name: 'Salvar e analisar' }).click();
    await expect(page.getByTestId('pe08-impact')).toContainText('1 de 144 execuções');
    await expect(page.getByTestId('pe08-impact')).toContainText('Sem GL');
    const losses = page.getByTestId('pe08-loss');
    await losses.getByRole('button', { name: /Origem/ }).click();
    await expect(losses.getByRole('button', { name: /Origem/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await losses.getByText(/^Células incompletas/).click();
    await expect(losses).toContainText('Sem valor');
    const fileReady = page.waitForEvent('download');
    await losses.getByRole('button', { name: 'Exportar diagnóstico JSON' }).click();
    const audit = JSON.parse(await readFile(await (await fileReady).path(), 'utf8'));
    expect(audit.review.observed).toBe(1);
    expect(audit.review.planned).toBe(144);
    expect(audit.review.affected).toHaveLength(72);
    expect(audit.review.levels[3].rows).toHaveLength(destructive ? 24 : 12);
    if (destructive)
      expect(audit.history.some((e: { kind: string }) => e.kind === 'baixa')).toBe(true);
    await expect(page.getByTestId('pe06-projection')).toContainText('Sem contrastes residuais');
    await expect(page.getByRole('heading', { name: 'Resumo descritivo por dia' })).toBeVisible();
    await expect(page.getByText(/sem parecer de conformidade/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Congelar resultados' })).toHaveCount(0);
    await expect(page.getByTestId('pe08-impact')).toContainText('1 de 144');
    const rankTable = page.getByRole('table', { name: /Efeito das perdas/ });
    await expect(rankTable.getByRole('row').nth(1).getByRole('cell')).toHaveText(
      destructive ? ['5', '1', '4', '1', '0'] : ['4', '1', '3', '1', '0'],
    );
    if (destructive) {
      await page.getByText('Simular precisão do bootstrap adaptativo').click();
      for (const [n, hits] of [[199,10],[799,40],[1999,100]]) {
        const step = page.getByRole('group',{name:n+' tentativas acumuladas'});
        await step.getByLabel('Ajustes válidos').fill(String(n));
        await step.getByLabel('Excedências').fill(String(hits));
      }
      await expect(page.getByText(/Inconclusivo\. O intervalo ainda/)).toBeVisible();
      await page.getByLabel('Excedências').first().fill('0');
      await expect(page.getByText(/O teste rejeita a variância candidata/)).toBeVisible();
      await expect(page.getByLabel('Excedências')).toHaveCount(1);
      await page.getByRole('button',{name:'Limpar simulação'}).click();
      await expect(page.getByLabel('Ajustes válidos')).toHaveValue('');
      const protocol = page.getByLabel('Protocolo de precisão');
      await protocol.selectOption('extended');
      for (const [n,hits] of [[49,2],[199,10],[799,40],[1999,100],[4999,250]]) {
        const step = page.getByRole('group',{name:n+' tentativas acumuladas',exact:true});
        await step.getByLabel('Ajustes válidos').fill(String(n));
        await step.getByLabel('Excedências').fill(String(hits));
      }
      await expect(protocol).toBeDisabled();
      await expect(page.getByText(/Inconclusivo.*4\.999/)).toBeVisible();
      await page.getByRole('button',{name:'Limpar simulação'}).click();
      await expect(protocol).toBeEnabled();
    }
    const diagnostic = page.waitForEvent('download', { timeout: 10000 });
    await page.getByRole('button', { name: 'Exportar diagnóstico JSON' }).click();
    const exportedReview = JSON.parse(await readFile(await (await diagnostic).path(), 'utf8'));
    await expect(page.getByTestId('pe08-loss')).toContainText('seleção pelo resultado');
    expect(exportedReview.review.messages.join()).toContain('seleção pelo resultado');
    await expect(page.getByRole('table',{name:'Matriz de elegibilidade estatística'})).toContainText('sem suporte');
    await page.getByText('Potência para efeito pequeno · PE-09 v17').click();
    const precision = page.getByRole('region',{name:'Precisão externa e inconclusivos'});
    await expect(precision.getByRole('article')).toHaveCount(2);
    await expect(precision).toContainText('295 rejeições em 350 estudos');
    await expect(precision).toContainText('189 rejeições em 200 estudos');
    const treatment = precision.getByRole('combobox');
    await treatment.selectOption('independent');
    await expect(precision.getByRole('status')).toContainText('4.999 novos sorteios');
    await treatment.selectOption('upper');
    await expect(precision.getByRole('status')).toContainText('Cenário hipotético');
    await treatment.selectOption('primary');
    await expect(precision.getByRole('status')).toContainText('Resultado principal');
    const adaptive = page.getByRole('region',{name:'Confirmação por bootstrap adaptativo'});
    await expect(adaptive.getByRole('article')).toHaveCount(4);
    await expect(adaptive).toContainText('24 × 120');
    await expect(adaptive).toContainText('24 × 165');
    const confirmation = page.getByRole('table',{name:/Duas calibrações independentes/});
    await expect(confirmation.locator('tbody tr')).toHaveCount(8);
    await expect(confirmation).toContainText('24 × 165');
    const matrix = page.getByRole('table',{name:'Metas de potência por desenho'});
    await expect(matrix.locator('tbody tr')).toHaveCount(12);
    await expect(matrix).toContainText('16 × 270');
    for (const rate of ['20','10','5']) {
      await page.getByLabel('Censura simulada').selectOption(rate);
      await expect(precision).toHaveCount(0);
      await expect(adaptive.getByRole('article')).toHaveCount(2);
      await expect(adaptive).toContainText('censura de '+rate+'%');
      await expect(adaptive).toContainText('32 × 95');
      await expect(adaptive).toContainText('32 × 130');
      await expect(adaptive).not.toContainText('24 × 120');
    }
    await expect(confirmation).toHaveCount(0);
    await expect(matrix.locator('tbody tr')).toHaveCount(6);
    await expect(matrix).not.toContainText('16 × 270');
    expect(exportedReview.review.eligibility).toMatchObject({unusable:143,scientificApproval:false});
    expect(exportedReview.review.eligibility.lossPercent).toBeCloseTo(100*143/144);
    await expect(page.getByRole('table',{name:'Maior perda dentro de cada fator'})).toContainText('100%');
    expect(exportedReview.review.eligibility.joint.retainedRank).toBe(1);
    if (destructive) {
      await page.getByText('Origens por analista e lote',{exact:true}).click();
      await expect(page.getByRole('columnheader',{name:'GL internos'})).toBeVisible();
      expect(exportedReview.review.eligibility.nested.state).toBe('sem suporte');
    } else expect(exportedReview.review.eligibility.nested).toBeNull();
    expect(exportedReview.review.eligibility.concentration.map((r:{peak:number})=>r.peak)).toEqual([100,100,100]);
    expect(exportedReview.review.pairs[0]).toMatchObject({
      retainedRank: 1,
      lostRank: destructive ? 4 : 3,
      residualDf: 0,
    });
    await expect(
      page.getByText(/precisão registrados — 1.*144 execuções planejadas/),
    ).toBeVisible();
  });
}
for (const changed of [false, true])
  test(
    'PE-08 • plano simples • ' + (changed ? 'bloqueia troca de corpo' : 'aceita rótulo biunívoco'),
    async ({ page }) => {
      const profile = changed ? 'physical-destructive' : 'physical-nondestructive';
      page.setDefaultTimeout(10000);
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

      await number(/^Dias/).fill('1');
      await number(/^Lotes/).fill('1');
      await number(/^Operadores/).fill('2');
      await number(/^Réplicas por amostra e dia/).fill('2');
      await number(changed ? /^Amostras por lote/ : /^Peças por lote/).fill('2');
      await page.getByRole('button', { name: 'Realeatorizar' }).click();
      await page.getByRole('button', { name: 'Salvar', exact: true }).click();
      await expect(page.getByText('Delineamento salvo.')).toBeVisible();
      const resourcePanel = page.getByRole('region', { name: 'Simulação de recursos' });
      await resourcePanel.getByLabel('Fonte das premissas').fill('Homologação PE05 e PE08');
      await resourcePanel.getByRole('button', { name: 'Salvar cenário', exact: true }).click();
      await expect(
        resourcePanel.getByText('Cenário salvo com persistência confirmada.'),
      ).toBeVisible();
      await page.reload();
      await resourcePanel.getByRole('button', { name: 'Consultar cenários salvos' }).click();
      await resourcePanel.getByRole('button', { name: 'Recuperar premissas' }).click();
      await expect(resourcePanel.getByLabel('Fonte das premissas').last()).toHaveValue(
        'Homologação PE05 e PE08',
      );
      await resourcePanel.getByRole('article').last().getByLabel('Dias', { exact: true }).fill('4');
      await expect(number(/^Dias/)).toHaveValue('1');
      await page.getByRole('button', { name: 'Salvar e continuar' }).click();
      await page.getByRole('button', { name: 'Do plano' }).click();
      await page.getByRole('button', { name: /Preencher 8/ }).click();
      if (changed) await page.locator('[data-col="specimen"]').first().fill('CP-ALTERNATIVO');
      else
        for (const field of await page.locator('[data-col="analyst"]').all()) {
          if ((await field.inputValue()) === 'Op1') await field.fill('Ana');
        }
      for (let i = 0; i < 8; i++)
        await page
          .locator('[data-col="value"]')
          .nth(i)
          .fill(String(i + 1));
      await page.getByRole('button', { name: 'Salvar e analisar' }).click();
      await page.getByRole('button', { name: 'Congelar resultados' }).click();
      await expect(
        page.getByText(
          changed ? /Reconciliação experimental com pendências/ : /congelado\(s\) no banco/,
        ),
      ).toBeVisible();
    },
  );
