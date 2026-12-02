import { resolve } from 'node:path';
import initSqlJs, { type Database } from 'sql.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addMeasurement,
  approveValidation,
  createValidation,
  createDimensionalPart,
  importHistoricalMeasurements,
  listDimensionalParts,
  listHistoricalImportBatches,
  resolveLegacyMeasurement,
  verifyLegacyDimensionalPart,
  deleteMeasurement,
  deleteValidation,
  getBundle,
  getLatestReport,
  getMethod,
  getValidation,
  listAudit,
  replaceMeasurements,
  replaceUncertainty,
  saveDesign,
  saveMethod,
  saveParameters,
  saveReport,
  signReport,
  updateValidation,
  updateMeasurement,
  verifyValidationAuditTrail,
} from '../repository';
import { composeReport } from '../report';
import { seedSutureVerification } from '../seed';
import { setDatabaseForTests, transaction } from '../db';
import { initializeSchema } from '../schema';
import {
  DEFAULT_DESIGN_INPUT,
  DEFAULT_REPORT_CONFIG,
  type DesignRecord,
  type Measurement,
  type Method,
  type ReportRecord,
} from '../types';
import { analyzeValidation } from '../../stats/analysis';
import { buildDesign } from '../../stats/design';

async function openMemoryDb(): Promise<Database> {
  const SQL = await initSqlJs({
    locateFile: (file) => resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  initializeSchema(db);
  return db;
}

function makeMethod(id: string): Method {
  const now = '2026-01-10T10:00:00.000Z';
  return {
    id,
    code: `M-${id}`,
    name: `Método ${id}`,
    type: 'quantitative',
    family: 'analytical',
    unit: 'mg/L',
    rangeMin: 1,
    rangeMax: 100,
    lsl: null,
    usl: null,
    resolution: null,
    measurand: '',
    toleranceUnit: '',
    equipment: 'HPLC',
    referenceNorm: 'ICH Q2(R2)',
    validationType: 'full',
    description: 'Método teste',
    criteria: [],
    createdAt: now,
    updatedAt: now,
  };
}

function makeMeasurement(validationId: string, id: string, runOrder: number): Measurement {
  return {
    id,
    validationId,
    runOrder,
    level: '10',
    analyst: 'Ana',
    day: 'D1',
    equipment: 'HPLC',
    lot: 'L1',
    sample: 'S1',
    replicate: runOrder,
    value: 10 + runOrder * 0.1,
    referenceValue: 10,
    textValue: '',
    notes: '',
  };
}

function makeDraftReport(validationId: string, version: number): ReportRecord {
  const now = '2026-01-10T12:00:00.000Z';
  return {
    id: `rep-${validationId}-v${version}`,
    validationId,
    version,
    status: 'draft',
    content: {
      title: 'Relatório de Teste',
      subtitle: 'Validação teste',
      laboratory: {
        name: DEFAULT_REPORT_CONFIG.laboratoryName,
        address: DEFAULT_REPORT_CONFIG.laboratoryAddress,
        accreditation: DEFAULT_REPORT_CONFIG.accreditation,
        logoDataUrl: '',
      },
      method: {
        name: 'Método 1',
        code: 'M-1',
        type: 'quantitative',
        unit: 'mg/L',
        range: '1 – 100 mg/L',
        equipment: 'HPLC',
        referenceNorm: 'ICH Q2(R2)',
        validationType: 'full',
      },
      objective: 'Objetivo',
      scope: 'Escopo',
      designSummary: 'Resumo',
      dataSummary: 'Dados',
      parameterResults: [],
      uncertainty: null,
      conclusion: 'Conclusão',
      limitations: [],
      assumptions: [],
      references: [],
      signatures: [
        { role: 'elaboration', name: 'Ana', date: null, signed: false },
        { role: 'review', name: 'Bruno', date: null, signed: false },
        { role: 'approval', name: 'Carla', date: null, signed: false },
      ],
      generatedAt: now,
      version: String(version),
      auditHash: 'hash-teste',
    },
    elaboratedBy: 'Ana',
    reviewedBy: '',
    approvedBy: '',
    elaboratedAt: null,
    reviewedAt: null,
    approvedAt: null,
    locked: false,
    createdAt: now,
    updatedAt: now,
  };
}

describe('repositório e persistência SQLite', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openMemoryDb();
    setDatabaseForTests(db);
  });

  afterEach(() => {
    setDatabaseForTests(null);
    db.close();
  });

  it('gera códigos únicos de peça vinculados à validação dimensional', () => {
    const method = saveMethod({ ...makeMethod('m-dim-parts'), family: 'dimensional' });
    const validation = createValidation(method.id, 'Dimensional', 'Ana');
    const first = createDimensionalPart(validation.id, 'Ana');
    const second = createDimensionalPart(validation.id, 'Ana');
    expect(first.code).toBe('P-001');
    expect(second.code).toBe('P-002');
    expect(first.id).not.toBe(second.id);
    expect(listDimensionalParts(validation.id)).toHaveLength(2);
  });

  it('importa histórico com metadados e preserva réplica ausente como NULL/incomplete_legacy', () => {
    const method = saveMethod({ ...makeMethod('m-dim-hist'), family: 'dimensional' });
    const validation = createValidation(method.id, 'Histórico dimensional', 'Ana');
    const source = { ...makeMeasurement(validation.id, 'hist-row-1', 1), partId: 'P-OLD' };
    const batch = importHistoricalMeasurements(
      validation.id,
      {
        sourceName: 'planilha-legada.xlsx',
        sourceSha256: 'a'.repeat(64),
        justification: 'Transcrição de registro histórico físico.',
        declaredBy: 'Ana',
      },
      [{ ...source, analyst: '', replicate: null }],
      'Ana',
    );
    expect(batch.rowCount).toBe(1);
    expect(listHistoricalImportBatches(validation.id)).toHaveLength(1);
    const imported = getBundle(validation.id)!.measurements[0];
    expect(imported.replicate).toBeNull();
    expect(imported.analyst).toBe('');
    expect(imported.integrityStatus).toBe('incomplete_legacy');
    expect(imported.legacyImportBatchId).toBe(batch.id);
    expect(imported.partRecordId).toBeTruthy();

    replaceMeasurements(validation.id, [imported], 'Ana', 'preservar histórico');
    const preserved = getBundle(validation.id)!.measurements[0];
    expect(preserved.replicate).toBeNull();
    expect(preserved.integrityStatus).toBe('incomplete_legacy');
    expect(preserved.legacyImportBatchId).toBe(batch.id);
  });

  it('reconcilia legado somente com peça verificada, dados explícitos e justificativa auditada', () => {
    const method = saveMethod({ ...makeMethod('m-dim-hist-reconcile'), family: 'dimensional' });
    const validation = createValidation(method.id, 'Histórico dimensional', 'Ana');
    const source = { ...makeMeasurement(validation.id, 'hist-row-reconcile', 1), partId: 'P-LEG' };
    const batch = importHistoricalMeasurements(
      validation.id,
      {
        sourceName: 'registro-antigo.csv',
        sourceSha256: 'b'.repeat(64),
        justification: 'Importação de registro físico antigo.',
        declaredBy: 'Ana',
      },
      [{ ...source, analyst: '', replicate: null }],
      'Ana',
    );
    const imported = getBundle(validation.id)!.measurements[0];
    expect(() =>
      resolveLegacyMeasurement(
        validation.id,
        imported.id,
        { analyst: 'Ana', day: 'D1', replicate: 1, partId: 'P-LEG', partRecordId: imported.partRecordId },
        'Ana',
        'Fonte primária consultada',
      ),
    ).toThrow(/não possui identidade verificada/);

    verifyLegacyDimensionalPart(validation.id, 'P-LEG', 'Ana', 'Conferido no caderno de bancada original.');
    const resolved = resolveLegacyMeasurement(
      validation.id,
      imported.id,
      { analyst: 'Ana', day: 'D1', replicate: 1, partId: 'P-LEG', partRecordId: imported.partRecordId },
      'Ana',
      'Caderno de bancada 2024, folha 18; conferência por Ana.',
    );
    expect(resolved.integrityStatus).toBe('complete');
    expect(resolved.legacyImportBatchId).toBe(batch.id);
    expect(listHistoricalImportBatches(validation.id)[0].status).toBe('reconciled');
    expect(listAudit(validation.id).some((entry) => entry.action === 'reconcile_legacy')).toBe(true);
  });

  it('exige metadados e hash válido para importação histórica', () => {
    const method = saveMethod({ ...makeMethod('m-dim-hist-invalid'), family: 'dimensional' });
    const validation = createValidation(method.id, 'Histórico dimensional', 'Ana');
    expect(() =>
      importHistoricalMeasurements(
        validation.id,
        {
          sourceName: 'origem.xlsx',
          sourceSha256: 'hash-invalido',
          justification: 'Justificativa',
          declaredBy: 'Ana',
        },
        [makeMeasurement(validation.id, 'hist-row-invalid', 1)],
        'Ana',
      ),
    ).toThrow(/SHA-256/);
  });

  it('suporta transações aninhadas com SAVEPOINT em rollback parcial e total', () => {
    transaction(() => {
      saveMethod(makeMethod('outer-keep'));
      expect(() =>
        transaction(() => {
          saveMethod(makeMethod('inner-abort'));
          throw new Error('Falha interna');
        }),
      ).toThrow('Falha interna');
    });

    expect(getMethod('outer-keep')?.code).toBe('M-outer-keep');
    expect(getMethod('inner-abort')).toBeNull();

    expect(() =>
      transaction(() => {
        saveMethod(makeMethod('outer-abort'));
        transaction(() => {
          saveMethod(makeMethod('inner-commit-then-outer-abort'));
        });
        expect(getMethod('inner-commit-then-outer-abort')).not.toBeNull();
        throw new Error('Falha externa');
      }),
    ).toThrow('Falha externa');

    expect(getMethod('outer-abort')).toBeNull();
    expect(getMethod('inner-commit-then-outer-abort')).toBeNull();
  });

  it('invalida assinaturas do relatório da versão atual ao mutar medições, parâmetros ou método', () => {
    const method = saveMethod(makeMethod('m1'), 'Ana');
    const validation = createValidation(method.id, 'Validação 1', 'Ana');

    const signCycle = () => {
      saveReport(makeDraftReport(validation.id, validation.version), 'Ana');
      signReport(validation.id, 'elaboration', 'Ana', 'Ana');
      signReport(validation.id, 'review', 'Bruno', 'Bruno');
      const signed = getLatestReport(validation.id)!;
      expect(signed.status).toBe('in_review');
      expect(signed.elaboratedAt).not.toBeNull();
      expect(signed.reviewedAt).not.toBeNull();
      expect(signed.content.signatures.filter((s) => s.signed)).toHaveLength(2);
    };

    const expectInvalidated = (expectedReason: string) => {
      const report = getLatestReport(validation.id)!;
      expect(report.status).toBe('draft');
      expect(report.locked).toBe(false);
      expect(report.elaboratedAt).toBeNull();
      expect(report.reviewedAt).toBeNull();
      expect(report.approvedAt).toBeNull();
      expect(report.reviewedBy).toBe('');
      expect(report.approvedBy).toBe('');
      expect(report.content.signatures.every((s) => !s.signed && s.date === null)).toBe(true);
      const lastInvalidate = listAudit(validation.id).find(
        (entry) => entry.entity === 'report' && entry.action === 'invalidate',
      );
      expect(lastInvalidate?.reason).toBe(expectedReason);
    };

    // 1) Substituição de medições
    signCycle();
    replaceMeasurements(
      validation.id,
      [makeMeasurement(validation.id, 'm-1', 1)],
      'Carlos',
      'Nova coleta',
    );
    expectInvalidated('Medições substituídas após assinatura do relatório');

    // 2) Adição / edição / exclusão unitária de medição
    signCycle();
    const extra = makeMeasurement(validation.id, 'm-2', 2);
    addMeasurement(extra, 'Carlos');
    expectInvalidated('Medições alteradas após assinatura do relatório');

    signCycle();
    replaceUncertainty(validation.id, [], 'Carlos');
    expectInvalidated('Orçamento de incerteza alterado após assinatura do relatório');

    // 3) Alteração de parâmetros e delineamento
    signCycle();
    saveParameters(validation.id, [], 'Carlos');
    expectInvalidated('Parâmetros alterados após assinatura do relatório');

    signCycle();
    const designRecord: DesignRecord = {
      id: 'des-1',
      validationId: validation.id,
      input: DEFAULT_DESIGN_INPUT,
      plan: buildDesign(DEFAULT_DESIGN_INPUT, { selected: ['repeatability', 'accuracy'], profileId: 'analytical' }),
      seed: DEFAULT_DESIGN_INPUT.seed,
      createdAt: '2026-01-10T11:00:00.000Z',
    };
    saveDesign(designRecord, 'Carlos');
    expectInvalidated('Delineamento alterado após assinatura do relatório');

    // 4) Alteração do método vinculado sem afetar validação já bloqueada
    const lockedVal = createValidation(method.id, 'Validação Aprovada', 'Ana');
    saveReport(makeDraftReport(lockedVal.id, lockedVal.version), 'Ana');
    signReport(lockedVal.id, 'elaboration', 'Ana', 'Ana');
    signReport(lockedVal.id, 'review', 'Bruno', 'Bruno');
    signReport(lockedVal.id, 'approval', 'Carla', 'Carla');
    approveValidation(lockedVal.id, 'Carla');

    signCycle();
    saveMethod({ ...method, name: 'Método Atualizado' }, 'Gestor');
    expectInvalidated('Método atualizado após assinatura do relatório');
    expect(getLatestReport(lockedVal.id)?.locked).toBe(true);
    expect(getLatestReport(lockedVal.id)?.status).toBe('approved');

    // 5) updateMeasurement e deleteMeasurement invalidam em validação livre
    signCycle();
    deleteMeasurement(extra, 'Carlos', 'Remoção');
    expectInvalidated('Medições alteradas após assinatura do relatório');
  });

  it('registra assinaturas eletrônicas compatíveis com 21 CFR Part 11 com cargo, significado e digest SHA-256', () => {
    const method = saveMethod(makeMethod('m-sig-21cfr'));
    const validation = createValidation(method.id, 'Validação Regulada', 'Dra. Helena');
    saveReport(makeDraftReport(validation.id, validation.version), 'Dra. Helena');

    const signed = signReport(
      validation.id,
      'elaboration',
      'Dra. Helena Souza',
      'Metrologista Sênior',
      'Declaro conformidade total com PO-LAB-042 e dados brutos auditáveis.',
      'Dra. Helena Souza',
    );

    expect(signed).not.toBeNull();
    const sig = signed!.content.signatures.find((s) => s.role === 'elaboration');
    expect(sig).toBeDefined();
    expect(sig?.signed).toBe(true);
    expect(sig?.name).toBe('Dra. Helena Souza');
    expect(sig?.roleTitle).toBe('Metrologista Sênior');
    expect(sig?.meaning).toBe('Declaro conformidade total com PO-LAB-042 e dados brutos auditáveis.');
    expect(sig?.signatureDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyValidationAuditTrail(validation.id).isValid).toBe(true);
  });

  it('exclui dependências AN-05 antes da validação e preserva o evento de auditoria', () => {
    const method = saveMethod({ ...makeMethod('m-del-an05'), family: 'dimensional' });
    const validation = createValidation(method.id, 'Dimensional para excluir', 'Ana');
    createDimensionalPart(validation.id, 'Ana');

    const source = { ...makeMeasurement(validation.id, 'hist-del-an05', 1), partId: 'P-LEG-DEL' };
    importHistoricalMeasurements(
      validation.id,
      {
        sourceName: 'historico-exclusao.csv',
        sourceSha256: 'c'.repeat(64),
        justification: 'Fixture para testar exclusão referencial.',
        declaredBy: 'Ana',
      },
      [{ ...source, analyst: '', replicate: null }],
      'Ana',
    );

    expect(() => deleteValidation(validation.id, 'Auditora Paula')).not.toThrow();
    expect(getValidation(validation.id)).toBeNull();

    for (const table of ['measurements', 'dimensional_parts', 'historical_import_batches']) {
      const result = db.exec(`SELECT COUNT(*) FROM ${table} WHERE validation_id = '${validation.id}'`);
      expect(Number(result[0]?.values[0]?.[0] ?? 0)).toBe(0);
    }

    const deleteEntry = listAudit(validation.id).find(
      (entry) => entry.entity === 'validation' && entry.action === 'delete',
    );
    expect(deleteEntry?.actor).toBe('Auditora Paula');
    expect(deleteEntry?.after).toBeNull();
  });

  it('preserva registro de auditoria ao excluir validação', () => {
    const method = saveMethod(makeMethod('m-del'));
    const validation = createValidation(method.id, 'Para excluir', 'Ana');
    const auditBeforeDelete = listAudit(validation.id);
    expect(auditBeforeDelete.length).toBeGreaterThan(0);

    deleteValidation(validation.id, 'Auditora Paula');

    expect(getValidation(validation.id)).toBeNull();
    const audit = listAudit(validation.id);
    const deleteEntry = audit.find(
      (entry) => entry.entity === 'validation' && entry.action === 'delete',
    );
    expect(deleteEntry).toBeDefined();
    expect(deleteEntry?.actor).toBe('Auditora Paula');
    expect((deleteEntry?.before as { id?: string } | null)?.id).toBe(validation.id);
    expect(deleteEntry?.after).toBeNull();
    expect(deleteEntry?.reason).toBe('Exclusão da validação');

    // A exclusão remove os dados operacionais, não a evidência histórica.
    expect(audit).toHaveLength(auditBeforeDelete.length + 1);
    expect(audit.some((entry) => entry.action === 'create' && entry.entity === 'validation')).toBe(true);
    expect(verifyValidationAuditTrail(validation.id).isValid).toBe(true);
  });

  it('distingue verificação (ISO/IEC 17025 7.2.1.5) e validação (7.2.2) ao compor relatórios', async () => {
    const verificationMethod = saveMethod({
      ...makeMethod('m-verif'),
      name: 'Cloreto por Cromatografia',
      validationType: 'verification',
    });
    const fullMethod = saveMethod({
      ...makeMethod('m-full'),
      name: 'Mercúrio por ICP-OES',
      validationType: 'full',
    });

    const verifVal = createValidation(verificationMethod.id, 'Verificação', 'Ana');
    const fullVal = createValidation(fullMethod.id, 'Validação', 'Ana');
    const verifBundle = getBundle(verifVal.id)!;
    const fullBundle = getBundle(fullVal.id)!;

    const baseAnalysis = analyzeValidation(
      verifBundle.parameters,
      [makeMeasurement(verifVal.id, 'mv-1', 1)],
      [],
      { profileId: 'analytical' },
    );
    const passAnalysis = {
      ...baseAnalysis,
      overallVerdict: 'pass' as const,
      parameters: baseAnalysis.parameters.slice(0, 1).map((p) => ({
        ...p,
        verdict: 'pass' as const,
      })),
    };
    const failAnalysis = {
      ...baseAnalysis,
      overallVerdict: 'fail' as const,
      parameters: baseAnalysis.parameters.slice(0, 1).map((p) => ({
        ...p,
        verdict: 'fail' as const,
      })),
    };

    const verifPass = await composeReport(verifBundle, passAnalysis, 'Ana');
    expect(verifPass.content.title).toBe('Relatório de Verificação de Método — Cloreto por Cromatografia');
    expect(verifPass.content.conclusion).toContain('item 7.2.1.5');
    expect(verifPass.content.conclusion).toContain('verificação de método normalizado');

    const verifFail = await composeReport(verifBundle, failAnalysis, 'Ana');
    expect(verifFail.content.conclusion).toContain('item 7.2.1.5');
    expect(verifFail.content.conclusion).toContain('repetir a verificação');

    const verifIncomplete = await composeReport(verifBundle, baseAnalysis, 'Ana');
    expect(verifIncomplete.content.conclusion).toContain('A verificação está incompleta');

    const customBundle = {
      ...verifBundle,
      validation: {
        ...verifBundle.validation,
        reportConfig: {
          ...verifBundle.validation.reportConfig,
          reportTitle: 'Relatório Técnico Customizado',
        },
      },
    };
    const customReport = await composeReport(customBundle, passAnalysis, 'Ana');
    expect(customReport.content.title).toBe('Relatório Técnico Customizado');

    const fullPass = await composeReport(fullBundle, passAnalysis, 'Ana');
    expect(fullPass.content.title).toBe('Relatório de Validação — Mercúrio por ICP-OES');
    expect(fullPass.content.conclusion).toContain('item 7.2.2');
    expect(fullPass.content.conclusion).toContain('adequação ao uso pretendido');
  });

  it('carrega o exemplo ABNT NBR 13904 / USP <881> com todos os parâmetros avaliados como conformes', async () => {
    const id = seedSutureVerification();
    expect(seedSutureVerification()).toBe(id);

    const bundle = getBundle(id)!;
    expect(bundle).not.toBeNull();
    expect(bundle.method.code).toBe('SUT-TRA-13904');
    expect(bundle.method.family).toBe('physical-destructive');
    expect(bundle.method.validationType).toBe('verification');
    expect(bundle.method.lsl).toBe(26.8);
    expect(bundle.method.usl).toBeNull();
    expect(bundle.validation.reportConfig.individualLsl).toBe(13.4);
    expect(bundle.validation.currentStep).toBe(4);
    expect(bundle.measurements).toHaveLength(54);

    const analysis = analyzeValidation(
      bundle.parameters,
      bundle.measurements,
      bundle.method.criteria,
      {
        alpha: bundle.design?.input.alpha ?? 0.05,
        confidence: bundle.design?.input.confidence ?? 0.95,
        margin: bundle.design?.input.margin,
        plans: bundle.design?.plan.parameterPlans,
        uncertaintyItems: bundle.uncertainty,
        rangeMin: bundle.method.rangeMin,
        rangeMax: bundle.method.rangeMax,
        profileId: 'physical-destructive',
        lsl: bundle.method.lsl,
        usl: bundle.method.usl,
        resolution: bundle.method.resolution,
        unit: bundle.method.unit,
        processVariation: bundle.validation.reportConfig.processVariation ?? null,
        conformity: {
          rule: bundle.validation.reportConfig.conformityRule ?? 'guard_band',
          coverageFactor: 2,
          guardBandFactor: bundle.validation.reportConfig.guardBandFactor ?? 1,
          probabilityThreshold: bundle.validation.reportConfig.probabilityThreshold ?? 0.95,
          individualLsl: bundle.validation.reportConfig.individualLsl ?? null,
        },
      },
    );

    expect(analysis.parameters.map((p) => p.key)).toEqual([
      'resolution',
      'bias',
      'stability',
      'repeatability',
      'reproducibility',
      'uncertainty',
      'conformity',
    ]);
    expect(
      analysis.parameters.filter((p) => p.verdict !== 'pass').map((p) => [p.key, p.verdict, p.summary]),
    ).toEqual([]);
    expect(analysis.overallVerdict).toBe('pass');
    const conformity = analysis.parameters.find((p) => p.key === 'conformity')!;
    expect(conformity.rawMetrics.individual_lsl).toBe(13.4);
    expect(conformity.rawMetrics.individual_below_count).toBe(0);

    const report = await composeReport(bundle, analysis, 'seed');
    expect(report.content.title).toContain('Verificação de Método');
    expect(report.content.method.referenceNorm).toContain('ABNT NBR 13904');
    expect(report.content.conclusion).toContain('item 7.2.1.5');
  });

  it('persiste a configuração de homogeneidade do lote no relatório da validação', () => {
    const method = saveMethod(makeMethod('m-homogeneity'));
    const validation = createValidation(method.id, 'Validação com homogeneidade', 'Ana');
    const bundle = getBundle(validation.id)!;

    updateValidation(
      {
        ...bundle.validation,
        reportConfig: {
          ...bundle.validation.reportConfig,
          homogeneityCheck: true,
          homogeneityJustification: 'Sublotes certificados no histórico do fornecedor.',
        },
      },
      'Ana',
      'Configuração de homogeneidade',
    );

    const reloaded = getBundle(validation.id)!;
    expect(reloaded.validation.reportConfig.homogeneityCheck).toBe(true);
    expect(reloaded.validation.reportConfig.homogeneityJustification).toBe(
      'Sublotes certificados no histórico do fornecedor.',
    );
  });

  it('registra eventos em audit_logs com hash-chaining SHA-256 e valida a trilha (21 CFR Part 11)', () => {
    const method = saveMethod(makeMethod('m-audit-test'));
    const validation = createValidation(method.id, 'Validação com Trilha Criptográfica', 'Carlos');

    replaceMeasurements(
      validation.id,
      [makeMeasurement(validation.id, 'm-1', 1)],
      'Carlos',
      'Inserção inicial',
    );
    updateValidation(
      {
        ...getBundle(validation.id)!.validation,
        title: 'Validação com Trilha Criptográfica - Atualizada',
      },
      'Carlos',
      'Edição de título',
    );

    const auditList = listAudit(validation.id);
    expect(auditList.length).toBeGreaterThanOrEqual(3);
    for (const log of auditList) {
      expect(log.currentHash).toBeDefined();
      expect(log.previousHash).toBeDefined();
      expect(log.currentHash).toHaveLength(64);
    }

    const verification = verifyValidationAuditTrail(validation.id);
    expect(verification.isValid).toBe(true);
    expect(verification.verifiedLogs).toBe(auditList.length);
    expect(verification.tamperedLogId).toBeNull();
  });
});


describe('integridade AN-05 na camada de persistência', () => {
  let an05Db: Database;
  beforeEach(async () => {
    an05Db = await openMemoryDb();
    setDatabaseForTests(an05Db);
  });
  afterEach(() => {
    an05Db.close();
  });
  const registeredPartIds = new Map<string, string>();
  const createDimensionalValidation = () => {
    const method = saveMethod({ ...makeMethod('m-an05-integrity'), family: 'dimensional' });
    const validation = createValidation(method.id, 'AN-05 integridade', 'Ana');
    registeredPartIds.set(validation.id, createDimensionalPart(validation.id, 'Ana').id);
    return validation;
  };

  const an05Row = (validationId: string, id: string, overrides: Partial<Measurement> = {}): Measurement => ({
    ...makeMeasurement(validationId, id, 1),
    analyst: 'A1',
    equipment: 'EQ-1',
    day: 'D1',
    partId: 'P-001',
    partRecordId: registeredPartIds.get(validationId) ?? null,
    replicate: 1,
    ...overrides,
  });

  it('não persiste linha dimensional totalmente vazia como observação', () => {
    const validation = createDimensionalValidation();
    const blank = an05Row(validation.id, 'm-an05-blank', {
      level: '',
      analyst: '',
      day: '',
      equipment: '',
      lot: '',
      sample: '',
      partId: '',
      specimen: '',
      category: '',
      replicate: 0,
      value: null,
      referenceValue: null,
      refValue: null,
      refUncertainty: null,
      textValue: '',
      notes: '',
      manufacturer: '',
    });
    expect(replaceMeasurements(validation.id, [blank], 'Ana', 'linha vazia')).toEqual([]);
  });

  it('bloqueia gravação sem Analista mesmo quando Equipamento está preenchido', () => {
    const validation = createDimensionalValidation();
    expect(() =>
      replaceMeasurements(
        validation.id,
        [an05Row(validation.id, 'm-an05-1', { analyst: '' })],
        'Ana',
        'teste AN-05',
      ),
    ).toThrow(/Analista obrigatório.*Equipamento.*não substitui Analista/);
  });

  it('bloqueia réplica ausente/inválida e duplicidade na mesma célula', () => {
    const validation = createDimensionalValidation();
    expect(() =>
      replaceMeasurements(
        validation.id,
        [an05Row(validation.id, 'm-an05-2', { replicate: 0 })],
        'Ana',
        'teste AN-05',
      ),
    ).toThrow(/inteiro positivo explicitamente informado/);

    expect(() =>
      replaceMeasurements(
        validation.id,
        [
          an05Row(validation.id, 'm-an05-3'),
          an05Row(validation.id, 'm-an05-4', { runOrder: 2 }),
        ],
        'Ana',
        'teste AN-05',
      ),
    ).toThrow(/Réplica 1 duplicada/);
  });

  it('impede duplicidade também nas operações de inclusão e edição unitária', () => {
    const validation = createDimensionalValidation();
    const first = an05Row(validation.id, 'm-an05-unit-1');
    replaceMeasurements(validation.id, [first], 'Ana', 'linha base');

    expect(() =>
      addMeasurement(
        an05Row(validation.id, 'm-an05-unit-2', { runOrder: 2 }),
        'Ana',
      ),
    ).toThrow(/Réplica 1 duplicada/);

    const second = an05Row(validation.id, 'm-an05-unit-3', {
      analyst: 'A2',
      runOrder: 3,
    });
    addMeasurement(second, 'Ana');
    expect(() =>
      updateMeasurement(
        { ...second, analyst: 'A1' },
        'Ana',
      ),
    ).toThrow(/Réplica 1 duplicada/);
  });

  it('aceita a mesma réplica em células de analistas diferentes', () => {
    const validation = createDimensionalValidation();
    const saved = replaceMeasurements(
      validation.id,
      [
        an05Row(validation.id, 'm-an05-5'),
        an05Row(validation.id, 'm-an05-6', { analyst: 'A2', runOrder: 2 }),
      ],
      'Ana',
      'teste AN-05',
    );
    expect(saved).toHaveLength(2);
  });

  it('não altera nem bloqueia a preservação de registro histórico incompleto e inalterado', () => {
    const validation = createDimensionalValidation();
    const legacy = an05Row(validation.id, 'm-an05-legacy', {
      analyst: '',
      partId: '',
      replicate: 1,
    });
    // Simula registro histórico já existente antes da aplicação da regra AN-05.
    an05Db.run(
      `INSERT INTO measurements
       (id, validation_id, run_order, level, analyst, day, equipment, lot, sample,
        part_id, specimen, destructive, condition_json, ref_value, ref_uncertainty,
        category, replicate, value, reference_value, text_value, notes, manufacturer, integrity_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'incomplete_legacy')`,
      [
        legacy.id, validation.id, legacy.runOrder, legacy.level, legacy.analyst,
        legacy.day, legacy.equipment, legacy.lot, legacy.sample, '', '', 0, null,
        null, null, '', legacy.replicate, legacy.value, legacy.referenceValue ?? null,
        legacy.textValue, legacy.notes, '',
      ],
    );
    const current = getBundle(validation.id)!.measurements;
    expect(() => replaceMeasurements(validation.id, current, 'Ana', 'preservar legado')).not.toThrow();
    expect(getBundle(validation.id)!.measurements[0]).toMatchObject({
      id: legacy.id,
      analyst: '',
      partId: '',
    });
    const changedLegacy = {
      ...getBundle(validation.id)!.measurements[0],
      value: (legacy.value ?? 0) + 0.25,
    };
    expect(() =>
      replaceMeasurements(validation.id, [changedLegacy], 'Ana', 'alterar resultado legado'),
    ).toThrow(/Analista obrigatório/);
  });
});
