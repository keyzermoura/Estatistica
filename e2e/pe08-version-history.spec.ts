import { test, expect } from '@playwright/test';

test('VM-INT-08A • histórico vinculado e resultados arquivados persistem após reabertura', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Offline · SQLite sincronizado', { exact: true })).toBeVisible();
  const result = await page.evaluate(async () => {
    const rp = '/src/lib/repository.ts', dp = '/src/lib/db.ts', tp = '/src/lib/types.ts', sp = '/src/stats/design.ts';
    const repository = await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
    const db = await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
    const types = await import(/* @vite-ignore */ tp) as typeof import('../src/lib/types');
    const stats = await import(/* @vite-ignore */ sp) as typeof import('../src/stats/design');
    const base = repository.listMethods()[0];
    const method = repository.saveMethod({ ...base, id: 'vm08a-method', family: 'physical-destructive' });
    const study = repository.createValidation(method.id, 'VM08A fictício', 'Operador teste');
    const input = { ...types.DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = stats.buildDesign(input, { profileId: method.family });
    const design = { id: 'vm08a-design', validationId: study.id, input, plan, seed: input.seed, createdAt: method.createdAt };
    repository.saveDesign(design, 'Operador teste');
    const run = plan.runs[0];
    const measurement = {
      id: 'vm08a-row', validationId: study.id, plannedRunId: run.plannedRunId,
      runOrder: run.runOrder, level: run.level, analyst: run.analyst, day: run.day, equipment: run.equipment,
      lot: run.lot, sample: run.sample, replicate: run.replicate, specimen: run.specimen,
      destructive: true, value: 42, referenceValue: null, textValue: '', notes: '',
    };
    repository.replaceMeasurements(study.id, [measurement], 'Operador teste');
    repository.replaceMeasurements(study.id, [], 'Operador teste', 'Excluir coleta fictícia');
    // Representa uma linha histórica pré-V3; a coleta física incompleta não
    // seria elegível ao novo contrato de congelamento.
    const frozenId = 'vm08a-legacy-analysis';
    db.run('INSERT INTO analyses (id, validation_id, parameter_key, kind, input_hash, results_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [frozenId, study.id, 'global', 'auto', 'fixture-historica', '{"value":42}', '2026-01-10T10:00:00.000Z']);
    const next = repository.newVersion(study.id, 'Revisão de teste', 'Operador teste');
    await db.flush();
    return { id: study.id, version: next.version, frozenId, designId: design.id };
  });
  await page.reload();
  await expect(page.getByText('Offline · SQLite sincronizado', { exact: true })).toBeVisible();
  const reopened = await page.evaluate(async ({ id, frozenId }) => {
    const rp = '/src/lib/repository.ts';
    const repository = await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
    const bundle = repository.getBundle(id)!;
    let blocked = false;
    try {
      repository.saveDesign({ ...bundle.design!, seed: bundle.design!.seed + 1 }, 'Operador teste');
    } catch (error) { blocked = error instanceof Error && error.message.includes('históricas'); }
    const archived = bundle.versions.some(v => JSON.parse(v.snapshot).analyses.some((a: { id: string }) => a.id === frozenId));
    return { version: bundle.validation.version, designId: bundle.design!.id, collected: bundle.measurements.length,
      activeAnalyses: bundle.analyses.length, archived, blocked, auditValid: repository.verifyValidationAuditTrail(id).isValid };
  }, result);
  expect(reopened).toEqual({ version: result.version, designId: result.designId,
    collected: 0, activeAnalyses: 0, archived: true, blocked: true, auditValid: true });
});
