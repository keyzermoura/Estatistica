import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { openDemoAnalysis } from './helpers';

test('VM-INT-08B • congelamento, vínculo do relatório, evidência e recusa de entradas antigas', async ({ page }) => {
  test.setTimeout(120_000);
  await openDemoAnalysis(page);
  await page.getByRole('button', { name: 'Congelar resultados' }).click();
  await expect(page.getByText(/resultado\(s\) congelado\(s\) no banco/)).toBeVisible();
  await page.getByRole('button', { name: 'Ir para o relatório' }).click();
  await page.getByRole('button', { name: 'Gerar prévia do relatório' }).click();
  await expect(page.getByText('Resultados congelados V3 vinculados (sem aceite científico)', { exact: true })).toBeVisible();
  const saved = await page.evaluate(async () => {
    const rp = '/src/lib/repository.ts', ap = '/src/lib/analysisSnapshot.ts';
    const r = await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
    const a = await import(/* @vite-ignore */ ap) as typeof import('../src/lib/analysisSnapshot');
    const study = r.listValidations().find(v => v.title === 'Validação HPLC-CAF-01 — 2026')!;
    const b = r.getBundle(study.id)!;
    const binding = a.analysisBindingForBundle(b);
    return { id: study.id, binding, reportBinding: b.report?.content.analysisBinding };
  });
  expect(saved.binding.state).toBe('frozen');
  expect(saved.binding.records.length).toBeGreaterThan(0);
  expect(saved.reportBinding).toEqual(saved.binding);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Pacote de evidências' }).click();
  const zip = await JSZip.loadAsync(await readFile(await (await pending).path()));
  const resultPath = Object.keys(zip.files).find(path => path.endsWith('/resultados.json'))!;
  const artifact = JSON.parse(await zip.file(resultPath)!.async('string'));
  expect(artifact.analysisBinding).toEqual(saved.binding);
  expect(artifact.frozenRecords).toHaveLength(saved.binding.records.length);
  expect(artifact.recalculation).toBe('live');
  const changed = await page.evaluate(async ({ id, binding }) => {
    const rp = '/src/lib/repository.ts', dp = '/src/lib/db.ts';
    const r = await import(/* @vite-ignore */ rp) as typeof import('../src/lib/repository');
    const db = await import(/* @vite-ignore */ dp) as typeof import('../src/lib/db');
    const before = r.getBundle(id)!;
    const config = before.validation.reportConfig;
    r.updateValidation({ ...before.validation, reportConfig: { ...config, guardBandFactor: (config.guardBandFactor ?? 1) + 1 } }, 'Operador teste');
    let blockedFreeze = false, blockedSign = false;
    try { r.freezeAnalyses(id, binding.snapshotHash, 'Operador teste'); }
    catch (error) { blockedFreeze = error instanceof Error && /Entradas/.test(error.message); }
    try { r.signReport(id, 'elaboration', 'Operador teste'); }
    catch (error) { blockedSign = error instanceof Error && /vínculo atual/.test(error.message); }
    await db.flush();
    return { blockedFreeze, blockedSign, active: r.getBundle(id)!.analyses.length, audit: r.verifyValidationAuditTrail(id).isValid };
  }, { id: saved.id, binding: saved.binding });
  expect(changed).toEqual({ blockedFreeze: true, blockedSign: true, active: 0, audit: true });
  await page.reload();
  await expect(page.getByText('Vínculo desatualizado — regenere a prévia')).toBeVisible();
});
