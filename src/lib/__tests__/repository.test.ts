import { resolve } from 'node:path';
import initSqlJs, { type Database } from 'sql.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addMeasurement,
  saveResourceScenario,
  loadSettings,
  saveSettings,
  listResourceScenarios,
  getResourceScenario,
  approveValidation,
  createValidation,
  deleteMeasurement,
  deleteValidation,
  getBundle,
  getLatestReport,
  getMethod,
  getValidation,
  listAudit,
  listReports,
  listVersions,
  newVersion,
  retireSpecimen,
  reviewExperimentalDeviation,
  freezeAnalyses,
  listAnalyses,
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
import { reviewSpreadsheet, importSource } from '../importReview';
import { computeBufferSha256, importedToMeasurements } from '../spreadsheet';
import { composeReport } from '../report';
import { EXPANDED_MODEL_WARNING } from '../../stats/physicalSchedule';
import { seedSutureVerification } from '../seed';
import { setDatabaseForTests, transaction, run } from '../db';
import { experimentalDeviations } from '../experimentalDeviations';
import { analysisBindingForBundle, analysisSnapshotHash, analyzeBundle } from '../analysisSnapshot';
import { initializeSchema } from '../schema';
import {
  DEFAULT_DESIGN_INPUT,
  DEFAULT_REPORT_CONFIG,
  type AnalysisRecord,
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
      analysisBinding: analysisBindingForBundle(getBundle(validationId)!),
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

// Fixture de banco anterior ao contrato V3; não há API pública para inserir
// resultados arbitrários como se fossem congelamentos.
function insertLegacyAnalysis(record: Omit<AnalysisRecord, 'id' | 'createdAt'>): AnalysisRecord {
  const id = 'legacy-' + record.validationId;
  run('INSERT INTO analyses (id, validation_id, parameter_key, kind, input_hash, results_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, record.validationId, record.parameterKey, record.kind, record.inputHash, JSON.stringify(record.results), '2026-01-10T10:00:00.000Z']);
  return listAnalyses(record.validationId).find(item => item.id === id)!;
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

  it('VM-SEFI persists structured uncertainty evidence and audit trail', () => {
    const method=saveMethod(makeMethod('vm-evidence'));
    const {id}=createValidation(method.id,'Evidence','Ana');
    const evidence={studyId:'S1',evidenceId:'E1',unit:'mg/L',effects:['day'],target:'individual' as const,n:1,independenceJustification:'',studySd:0.03,studyDof:60};
    const item={id:'u-evidence',validationId:id,source:'Precision',type:'A' as const,distribution:'normal' as const,value:0.03,divisor:1,sensitivity:1,stdUncertainty:0.03,dof:60,notes:'',evidence};
    expect(replaceUncertainty(id,[item],'Ana')[0].evidence).toEqual(evidence);
    expect(getBundle(id)?.uncertainty[0].evidence).toEqual(evidence);
    expect(listAudit(id).find(e=>e.entity==='uncertainty'&&e.action==='replace')?.after).toMatchObject([item]);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('rejects malformed evidence without replacing existing records', () => {
    const method=saveMethod(makeMethod('vm-invalid'));
    const {id}=createValidation(method.id,'Evidence','Ana');
    const item={id:'u-invalid',validationId:id,source:'Precision',type:'A' as const,distribution:'normal' as const,value:0.03,divisor:1,sensitivity:1,stdUncertainty:0.03,dof:60,notes:''};
    replaceUncertainty(id,[item]);
    expect(()=>replaceUncertainty(id,[{...item,evidence:{} as NonNullable<import('../types').UncertaintyItem['evidence']>}])).toThrow();
    expect(getBundle(id)?.uncertainty).toEqual([item]);
    expect(()=>replaceUncertainty(id,[{...item,validationId:'other'}])).toThrow();
    db.run("UPDATE uncertainty_items SET evidence_json='invalid' WHERE id='u-invalid'");
    expect(()=>getBundle(id)).toThrow();
  });

  it('PE-05 preserva o plano, isola estudos e audita snapshots', () => {
    const method = saveMethod({...makeMethod('pe5'),family:'physical-destructive'});
    const study = createValidation(method.id,'Simulação','Ana');
    const other = createValidation(method.id,'Outro estudo','Ana');
    const input = {...DEFAULT_DESIGN_INPUT,designType:'nested_destructive' as const,nDays:3,nLots:2,nSamples:4,nAnalysts:3,nReplicates:2};
    const plan = buildDesign(input,{profileId:method.family});
    const design = {id:'pe5-design',validationId:study.id,input,plan,seed:input.seed,createdAt:method.createdAt};
    saveDesign(design);
    const a = {reservePercent:10,dailyCapacity:48,preparationMinutesPerUnit:2,measurementMinutesPerRun:5,costPerUnit:2,costPerRun:0,source:'Premissas fictícias'};
    expect(()=>saveResourceScenario(study.id,study.version,design.id,input,a)).toThrow(/Identifique/);
    expect(listResourceScenarios(study.id)).toEqual([]);
    saveSettings({...loadSettings(),userName:'Ana'},'Ana');
    const before = getBundle(study.id);
    const saved = saveResourceScenario(study.id,study.version,design.id,input,a);
    expect(saved.payload.result).toMatchObject({runs:144,totalUnits:159,totalCost:318,effortMinutes:1008,scientificApproval:false});
    expect(getResourceScenario(study.id,saved.id)?.stale).toBe(false);
    expect(listResourceScenarios(other.id)).toEqual([]);
    expect(getResourceScenario(other.id,saved.id)).toBeNull();
    expect(getBundle(study.id)?.design).toEqual(before?.design);
    expect(getBundle(study.id)?.measurements).toEqual(before?.measurements);
    expect(listAudit(study.id).some(e=>e.entity==='resource_scenario'&&e.action==='create')).toBe(true);
    expect(verifyValidationAuditTrail(study.id).isValid).toBe(true);
    expect(()=>saveResourceScenario(study.id,study.version+1,design.id,input,a)).toThrow();
    expect(()=>saveResourceScenario(study.id,study.version,'wrong',input,a)).toThrow();
    expect(listResourceScenarios(study.id)).toHaveLength(1);
    saveDesign({...design,id:'pe5-next'});
    expect(getResourceScenario(study.id,saved.id)?.stale).toBe(true);
    db.run('UPDATE validations SET locked=1 WHERE id=?',[study.id]);
    expect(()=>saveResourceScenario(study.id,study.version,'pe5-next',input,a)).toThrow();
    expect(listResourceScenarios(study.id)).toHaveLength(1);
  });

  it('PE-07 registra arquivo, versão e linhas no mesmo evento e recusa origem inconsistente', async () => {
    const method = saveMethod(makeMethod('pe7'));
    const { id, version } = createValidation(method.id, 'Medidas fictícias', 'Ana');
    const bundle = getBundle(id)!;
    const buffer = new TextEncoder().encode('Amostra;Valor;Unidade\n01;1,25;mg/L\n02;;mg/L\n03;2;mg/L');
    const sha256 = await computeBufferSha256(buffer);
    const review = reviewSpreadsheet(buffer, bundle);
    const rows = importedToMeasurements(review.rows, id);
    const source = importSource(review, 'prévia.csv', sha256, bundle, rows);
    replaceMeasurements(id, rows, 'Ana', 'Importação revisada', source);
    const last = listAudit(id).find(e => e.entity === 'measurements' && e.action === 'replace');
    expect(last?.after).toMatchObject({
      count: 2, importSource: {
        sha256, fileName: 'prévia.csv', contract: 'Legado', study: id, version, unit: 'mg/L',
        total: 3, accepted: 2, pending: 1, retained: 2,
        links: [{ line: 2, measurementId: rows[0].id }, { line: 4, measurementId: rows[1].id }],
      },
    });
    for (const change of [{ study: 'outro' }, { version: version + 1 }, { sha256: '' }, { total: 4 }]) {
      expect(() => replaceMeasurements(id, [rows[1]], 'Ana', '', { ...source, ...change })).toThrow(/Origem/);
    }
    expect(getBundle(id)?.measurements).toHaveLength(2);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('PE-02 preserva a execução no SQLite e rejeita colisões sem apagar a coleta', () => {
    const method = saveMethod({ ...makeMethod('pe2'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo de fios', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    const run = plan.runs[0];
    expect(run.plannedRunId).toBeTruthy();
    const design = { id: 'pe-02', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
    saveDesign(design);
    const first = { ...makeMeasurement(id, 'm1', 1), plannedRunId: run.plannedRunId,
      destructive: true, specimen: 'CP-001', replicate: run.replicate };
    replaceMeasurements(id, [first]);
    expect(getBundle(id)?.measurements[0].plannedRunId).toBe(run.plannedRunId);
    const second = { ...first, id: 'm2', runOrder: 2 };
    expect(() => addMeasurement({ ...second, plannedRunId: undefined })).toThrow(/já utilizado/);
    expect(() => addMeasurement({ ...second, specimen: 'CP-002' })).toThrow(/duplicada/);
    expect(() => replaceMeasurements(id, [{ ...second, plannedRunId: 'ausente' }])).toThrow(/ausente/);
    expect(() => saveDesign({ ...design, seed: input.seed + 1 })).toThrow(/vinculadas/);
    expect(() => updateMeasurement({ ...first, plannedRunId: undefined })).toThrow(/identidade/);
    expect(() => replaceMeasurements(id, [{ ...first, plannedRunId: undefined }])).toThrow(/identidade/);
    updateMeasurement({ ...first, value: 41.7 });
    expect(getBundle(id)?.measurements).toMatchObject([{ id: 'm1', value: 41.7, plannedRunId: run.plannedRunId }]);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('PE-08 exige justificativa, preserva o histórico e bloqueia reuso após exclusão', () => {
    const method = saveMethod({ ...makeMethod('pe2'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo de fios', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    const run = plan.runs[0];
    expect(run.plannedRunId).toBeTruthy();
    const design = { id: 'pe-02', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
    saveDesign(design);
    const first = { ...makeMeasurement(id, 'm1', 1), plannedRunId: run.plannedRunId,
      destructive: true, specimen: 'CP-001', replicate: run.replicate };
    replaceMeasurements(id, [first]);
    expect(getBundle(id)?.measurements[0].plannedRunId).toBe(run.plannedRunId);
    const changed = { ...first, specimen: 'CP-002', id: 'novo' };
    expect(() => replaceMeasurements(id, [changed])).toThrow(/Justifique/);
    expect(() => updateMeasurement({ ...first, specimen: 'CP-002' })).toThrow(/Justifique/);
    expect(listAudit(id).find(e => e.entity === 'measurements')?.after)
      .toMatchObject({ physicalBalance: { matched: 1, filled: 1, total: plan.runs.length } });
    replaceMeasurements(id, [changed], 'Ana', 'Revisão', undefined, 'Ruptura na garra');
    expect(getBundle(id)?.audit.find(e => (e.after as { replacements?: unknown } | null)?.replacements)?.after)
      .toMatchObject({ justification: 'Ruptura na garra',
        reconciliation: {study:id, designId:design.id, planHash:expect.stringMatching(/^[a-f0-9]{64}$/), scientificApproval:false},
        physicalBalance: {execution:{requiresReview:true, matched:1}},
        replacements: [{ run: run.plannedRunId, from: 'CP-001', to: 'CP-002' }] });
    replaceMeasurements(id, []);
    expect(() => addMeasurement(first)).toThrow(/consumido/);
    expect(() => replaceMeasurements(id, [{ ...first, plannedRunId: undefined, id: 'outra' }]))
      .toThrow(/consumido/);
    expect(getBundle(id)?.measurements).toHaveLength(0);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  for (const status of ['Consumo sem resultado', 'Perda', 'Descarte'] as const) {
    it('PE-08 registra baixa sem valor e rejeita reuso: ' + status, () => {
    const method = saveMethod({ ...makeMethod('pe2'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo de fios', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    const run = plan.runs[0];
    expect(run.plannedRunId).toBeTruthy();
    const design = { id: 'pe-02', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
    saveDesign(design);
    const first = { ...makeMeasurement(id, 'm1', 1), plannedRunId: run.plannedRunId,
      destructive: true, specimen: 'CP-001', replicate: run.replicate };
    const blank = { ...first, value: null };
    replaceMeasurements(id, [blank]);
    expect(() => retireSpecimen(id, first.id, 'CP-001', status, ' ', 'Ana')).toThrow();
    expect(() => retireSpecimen(id, first.id, 'CP-009', status, 'Falha', 'Ana')).toThrow();
    retireSpecimen(id, first.id, 'CP-001', status, 'Falha', 'Ana');
    expect(() => retireSpecimen(id, first.id, 'CP-001', status, 'Falha', 'Ana')).toThrow();
    expect(() => replaceMeasurements(id, [first])).toThrow(/indisponível/);
    replaceMeasurements(id, []);
    expect(() => addMeasurement({ ...first, id: 'outro', plannedRunId: undefined })).toThrow(/indisponível/);
    const swap = { ...first, specimen: 'Novo' };
    expect(() => replaceMeasurements(id, [swap])).toThrow(/Justifique/);
    replaceMeasurements(id, [swap], 'Ana', '', undefined, { ['run:' + run.plannedRunId]: 'Reposição' });
    expect(getBundle(id)?.audit.find(e => e.entity === 'specimen')?.after)
      .toMatchObject({ status, specimen: 'CP-001' });
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
    });
  }

  it('PE-08 diferencia a coleta incompleta de um plano expandido no relatório', async () => {
    const method = saveMethod({ ...makeMethod('pe2'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo de fios', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1, nLots: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    const run = plan.runs[0];
    expect(run.plannedRunId).toBeTruthy();
    const design = { id: 'pe-02', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
    saveDesign(design);
    const first = { ...makeMeasurement(id, 'm1', 1), plannedRunId: run.plannedRunId,
      destructive: true, specimen: 'CP-001', replicate: run.replicate };
    replaceMeasurements(id, [first]);
    const bundle = getBundle(id)!;
    const result = analyzeValidation(bundle.parameters, bundle.measurements, method.criteria,
      { profileId: method.family, physicalSchedule: plan.physicalSchedule });
    const report = await composeReport(bundle, result, 'Ana');
    expect(report.content.conclusion).toContain('correspondência numérica');
    expect(report.content.conclusion).not.toContain('vários dias');
    expect(report.content.limitations.join()).toContain('Comparações envolvendo níveis ausentes');
    const uncertainty = ['u(Rw) provisório · repetibilidade', 'Repetibilidade'].map((source, i) => ({
      source, id: 'u' + i, validationId: id, type: 'A' as const, distribution: 'normal' as const,
      value: 1, divisor: 1, sensitivity: 1, stdUncertainty: 1, dof: 5, notes: '',
    }));
    const flagged = await composeReport({ ...bundle, uncertainty }, result, 'Ana');
    expect(flagged.content.limitations.join()).toContain('Confirme a aplicabilidade');
    expect(flagged.content.limitations.join()).toContain('mesmos efeitos');
  });

  it('PE-08 exige motivo por execução e arquiva os resultados antigos sem relatório assinado', () => {
    const method = saveMethod({ ...makeMethod('pe2'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo de fios', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    const run = plan.runs[0];
    expect(run.plannedRunId).toBeTruthy();
    const design = { id: 'pe-02', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
    saveDesign(design);
    const first = { ...makeMeasurement(id, 'm1', 1), plannedRunId: run.plannedRunId,
      destructive: true, specimen: 'CP-001', replicate: run.replicate };
    replaceMeasurements(id, [first]);
    const frozen = insertLegacyAnalysis({ validationId: id, kind: 'auto', parameterKey: 'global',
      inputHash: 'teste', results: { value: 0 } });
    const edit = { ...first, day: 'D2', lot: 'L2', analyst: 'Bia', runOrder: 2 };
    expect(() => replaceMeasurements(id, [edit], 'Ana', '', undefined, { outro: 'Mudança' })).toThrow(/Justifique/);
    expect(getBundle(id)?.analyses).toHaveLength(1);
    replaceMeasurements(id, [edit], 'Ana', '', undefined, { ['run:' + run.plannedRunId]: 'Reprogramação' });
    const saved = getBundle(id)!;
    expect(saved.analyses).toHaveLength(0);
    expect(saved.audit.find(e => e.entity === 'analyses')?.before).toEqual([frozen]);
    expect(saved.audit.some(e => (e.after as { deviations?: unknown[] } | null)?.deviations?.length === 4)).toBe(true);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08A: plano com coleta vinculada conserva fatores, ordem, identidade e premissas', () => {
    const method = saveMethod({ ...makeMethod('vm08a-plan'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo fictício', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    const design = { id: 'vm08a-plan', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
    saveDesign(design);
    const run = plan.runs[0];
    replaceMeasurements(id, [{ ...makeMeasurement(id, 'vm08a-row', 1),
      plannedRunId: run.plannedRunId, destructive: true, specimen: 'CP-01', replicate: run.replicate }]);
    const original = getBundle(id)!.design!;
    const auditCount = listAudit(id).length;
    // Mesmo ID, mesma semente e comprimento: alterar os fatores ainda é proibido.
    const variants: DesignRecord[] = [
      { ...original, id: 'outro-plano' },
      { ...original, input: { ...original.input, nDays: original.input.nDays + 1 } },
      { ...original, plan: { ...original.plan, runs: original.plan.runs.map((r, i) =>
        i ? r : { ...r, analyst: r.analyst + '-alterado' }) } },
      { ...original, plan: { ...original.plan, runs: original.plan.runs.map((r, i) =>
        i ? r : { ...r, runOrder: r.runOrder + 100 }) } },
      { ...original, plan: { ...original.plan, runs: original.plan.runs.map((r, i) =>
        i ? r : { ...r, specimen: 'CP-ALTERADO' }) } },
    ];
    for (const variant of variants) {
      expect(() => saveDesign(variant, 'Ana')).toThrow(/vinculadas/);
      expect(getBundle(id)!.design).toEqual(original);
    }
    // Uma recomposição idêntica não regrava o plano ou cria evento espúrio.
    expect(saveDesign({ ...original, plan: { ...original.plan, createdAt: '2026-12-30T00:00:00Z' } }, 'Ana')).toEqual(original);
    expect(listAudit(id)).toHaveLength(auditCount);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08A: apagar linha ou lote não libera reescrita do plano histórico', () => {
    const method = saveMethod({ ...makeMethod('vm08a-history'), family: 'physical-destructive' });
    for (const mode of ['individual', 'batch'] as const) {
      const { id } = createValidation(method.id, 'Histórico fictício ' + mode, 'Ana');
      const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
      const plan = buildDesign(input, { profileId: method.family });
      const design = { id: 'plan-' + mode, validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt };
      saveDesign(design);
      const run = plan.runs[0];
      const measurement = { ...makeMeasurement(id, 'row-' + mode, 1),
        plannedRunId: run.plannedRunId, destructive: true, specimen: 'CP-01', replicate: run.replicate };
      if (mode === 'individual') {
        addMeasurement(measurement, 'Ana');
        deleteMeasurement(measurement, 'Ana', 'Excluir');
      } else {
        replaceMeasurements(id, [measurement], 'Ana');
        replaceMeasurements(id, [], 'Ana', 'Excluir lote');
      }
      expect(getBundle(id)!.measurements).toHaveLength(0);
      expect(() => saveDesign({ ...design, id: 'replacement-' + mode }, 'Ana')).toThrow(/históricas/);
      expect(getBundle(id)!.design!.id).toBe(design.id);
      expect(verifyValidationAuditTrail(id).isValid).toBe(true);
    }
  });

  it('VM-INT-08A: nova versão arquiva análise anterior sem alterar relatório assinado', () => {
    const method = saveMethod(makeMethod('vm08a-version'));
    const validation = createValidation(method.id, 'Estudo de versão', 'Ana');
    const id = validation.id;
    const frozen = insertLegacyAnalysis({ validationId: id, kind: 'auto', parameterKey: 'global',
      inputHash: 'hash-historico', results: { value: 1 } });
    saveReport(makeDraftReport(id, validation.version), 'Ana');
    signReport(id, 'elaboration', 'Ana');
    signReport(id, 'review', 'Bruno');
    signReport(id, 'approval', 'Carla');
    approveValidation(id, 'Carla');
    const oldReport = listReports(id)[0];
    const next = newVersion(id, 'Revisão de planejamento', 'Ana');
    expect(next.version).toBe(validation.version + 1);
    expect(next.locked).toBe(false);
    expect(getBundle(id)!.analyses).toEqual([]);
    expect(getBundle(id)!.report).toBeNull();
    const snapshot = listVersions(id).find(v => v.reason === 'Revisão de planejamento')!;
    expect(JSON.parse(snapshot.snapshot).analyses).toEqual([frozen]);
    expect(JSON.parse(snapshot.snapshot).report).toEqual(oldReport);
    expect(listAudit(id).find(e => e.entity === 'analyses' && e.action === 'invalidate')?.before).toEqual([frozen]);
    expect(signReport(id, 'elaboration', 'Outro')).toBeNull();
    expect(() => saveReport({ ...oldReport, status: 'draft' }, 'Outro')).toThrow(/versão anterior/);
    expect(() => saveReport({ ...oldReport, version: next.version }, 'Outro')).toThrow(/identidade/);
    expect(listReports(id)).toEqual([oldReport]);
    expect(() => updateValidation({ ...next, version: next.version + 1 }, 'Ana')).toThrow(/nova versão/);
    saveReport(makeDraftReport(id, next.version), 'Ana');
    expect(signReport(id, 'elaboration', 'Ana')?.version).toBe(next.version);
    expect(listReports(id).find(r => r.version === oldReport.version)).toEqual(oldReport);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08B: congela somente entradas correntes e recalcula os resultados no repositório', () => {
    const method = saveMethod(makeMethod('vm08b-current'));
    const { id } = createValidation(method.id, 'Congelamento fictício', 'Ana');
    replaceMeasurements(id, [1, 2, 3].map(i => makeMeasurement(id, 'vm08b-m' + i, i)), 'Ana');
    const displayed = getBundle(id)!;
    const snapshotHash = analysisSnapshotHash(displayed);
    const expected = analyzeBundle(displayed);
    const frozen = freezeAnalyses(id, snapshotHash, 'Ana');
    expect(frozen).toHaveLength(expected.parameters.length);
    expect(frozen.length).toBeGreaterThan(0);
    for (const item of frozen) {
      const parameter = expected.parameters.find(p => p.key === item.parameterKey)!;
      expect(item.inputHash).toMatch(/^[a-f0-9]{64}$/);
      expect(item.results).toMatchObject({
        inputHashVersion: 3, snapshotHash, study: id, version: displayed.validation.version,
        scientificApproval: false, verdict: parameter.verdict,
        rawMetrics: JSON.parse(JSON.stringify(parameter.rawMetrics)),
      });
    }
    expect(getBundle(id)!.analyses).toHaveLength(frozen.length);
    expect(analysisBindingForBundle(getBundle(id)!)).toMatchObject({ state: 'frozen', snapshotHash });
    expect(listAudit(id).find(e => e.entity === 'analyses' && e.action === 'freeze')?.after).toMatchObject({
      schema: 'VM-AN-FREEZE/3', study: id, snapshotHash, scientificApproval: false,
    });
    const beforeRollback = getBundle(id)!;
    expect(() => transaction(() => {
      freezeAnalyses(id, snapshotHash, 'Ana');
      throw new Error('falha após congelamento');
    })).toThrow('falha após congelamento');
    expect(getBundle(id)!.analyses).toEqual(beforeRollback.analyses);
    expect(getBundle(id)!.audit).toEqual(beforeRollback.audit);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08B: rejeita snapshot de outro estudo, versão e entradas alteradas', () => {
    const method = saveMethod(makeMethod('vm08b-stale'));
    const { id } = createValidation(method.id, 'Estudo A', 'Ana');
    const other = createValidation(method.id, 'Estudo B', 'Ana');
    replaceMeasurements(id, [makeMeasurement(id, 'vm08b-stale-m', 1)], 'Ana');
    expect(() => freezeAnalyses(id, analysisSnapshotHash(getBundle(other.id)!), 'Ana')).toThrow(/Entradas/);
    const rejectsOld = (mutate: () => void) => {
      const before = analysisSnapshotHash(getBundle(id)!);
      mutate();
      const after = getBundle(id)!;
      expect(analysisSnapshotHash(after)).not.toBe(before);
      expect(() => freezeAnalyses(id, before, 'Ana')).toThrow(/Entradas/);
      expect(getBundle(id)!.analyses).toEqual(after.analyses);
      expect(getBundle(id)!.audit).toEqual(after.audit);
    };
    rejectsOld(() => updateMeasurement({ ...getBundle(id)!.measurements[0], value: 123 }, 'Ana'));
    rejectsOld(() => {
      const p = getBundle(id)!.parameters[0];
      saveParameters(id, [{ ...p, justification: 'Critério revisado', criteria: [{ id: 'vm08b-criterion', parameter: p.key, metric: 'cv', operator: '<=', limit: 5 }] }], 'Ana');
    });
    rejectsOld(() => replaceUncertainty(id, [{
      id: 'vm08b-u', validationId: id, source: 'Calibração', type: 'B', distribution: 'normal',
      value: 0.3, divisor: 1, sensitivity: 1, stdUncertainty: 0.3, dof: null, notes: '',
    }], 'Ana'));
    rejectsOld(() => {
      const v = getValidation(id)!;
      updateValidation({ ...v, reportConfig: { ...v.reportConfig, processVariation: 12 } }, 'Ana');
    });
    rejectsOld(() => newVersion(id, 'Novo estudo versionado', 'Ana'));
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08B: não congela plano físico incompleto ou expandido pelo caminho de repositório', () => {
    const method = saveMethod({ ...makeMethod('vm08b-physical'), family: 'physical-destructive' });
    for (const nDays of [1, 2]) {
      const { id } = createValidation(method.id, 'Plano físico ' + nDays, 'Ana');
      const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays, nLots: 1, nAnalysts: 2, nSamples: 2, nReplicates: 2 };
      const plan = buildDesign(input, { profileId: method.family });
      saveDesign({ id: 'vm08b-design-' + nDays, validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt });
      const toMeasurement = (r: typeof plan.runs[number], i: number): Measurement => ({
        ...makeMeasurement(id, 'vm08b-physical-' + nDays + '-' + i, r.runOrder),
        plannedRunId: r.plannedRunId, level: r.level, analyst: r.analyst, day: r.day, lot: r.lot,
        sample: r.sample, specimen: r.specimen, destructive: true, replicate: r.replicate,
      });
      const rows = plan.runs.map(toMeasurement);
      replaceMeasurements(id, nDays === 1 ? rows.slice(0, 1) : rows, 'Ana');
      const before = getBundle(id)!;
      expect(() => freezeAnalyses(id, analysisSnapshotHash(before), 'Ana')).toThrow(nDays === 1 ? /Reconciliação/ : /descrição/);
      expect(getBundle(id)!.analyses).toEqual([]);
      expect(getBundle(id)!.audit).toEqual(before.audit);
      if (nDays === 1) {
        replaceMeasurements(id, rows, 'Ana');
        const saved = freezeAnalyses(id, analysisSnapshotHash(getBundle(id)!), 'Ana');
        expect(saved.length).toBeGreaterThan(0);
        expect(saved[0].results.experimentalContext).toMatchObject({ study: id, scientificApproval: false });
        expect(analysisBindingForBundle(getBundle(id)!).state).toBe('frozen');
      }
    }
  });

  it('VM-INT-08C: registro individual, revisão independente, escalonamento e nova versão', () => {
    const method = saveMethod({ ...makeMethod('vm08c'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Estudo 08C', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1,
      nLots: 1, nAnalysts: 2, nSamples: 2, nReplicates: 2 };
    const plan = buildDesign(input, { profileId: method.family });
    saveDesign({ id: 'vm08c-design', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt });
    const data = plan.runs.map((r, i): Measurement => ({ ...makeMeasurement(id, 'vm08c-' + i, r.runOrder),
      plannedRunId: r.plannedRunId, level: r.level, day: r.day, lot: r.lot, sample: r.sample,
      analyst: r.analyst, equipment: r.equipment, specimen: r.specimen, destructive: true, replicate: r.replicate }));
    replaceMeasurements(id, data, 'Ana');
    expect(experimentalDeviations(listAudit(id))).toEqual([]);
    const changed = { ...getBundle(id)!.measurements[0], equipment: 'Equipamento alternativo' };
    expect(() => updateMeasurement(changed, 'Ana')).toThrow(/Justifique/);
    updateMeasurement(changed, 'Ana', 'Troca durante execução');
    const [record] = experimentalDeviations(listAudit(id));
    expect(record).toMatchObject({ source: 'update', kind: 'factor', field: 'equipment', author: 'Ana',
      status: 'pending', version: 1, study: id, reason: 'Troca durante execução', scientificApproval: false });
    const initial = analysisSnapshotHash(getBundle(id)!);
    expect(() => freezeAnalyses(id, initial, 'Ana')).toThrow(/Desvios experimentais/);
    expect(() => reviewExperimentalDeviation(id, record.id, 'documented', 'Motivo', ' ana ')).toThrow();
    expect(() => reviewExperimentalDeviation(id, record.id, 'documented', ' ', 'Bia')).toThrow();
    reviewExperimentalDeviation(id, record.id, 'escalated', 'Verificar impacto', 'Bia');
    expect(analysisSnapshotHash(getBundle(id)!)).not.toBe(initial);
    expect(experimentalDeviations(listAudit(id))[0].status).toBe('escalated');
    expect(() => freezeAnalyses(id, analysisSnapshotHash(getBundle(id)!), 'Ana')).toThrow(/Desvios experimentais/);
    newVersion(id, 'Revisão do estudo', 'Ana');
    expect(experimentalDeviations(listAudit(id))[0].status).toBe('escalated');
    reviewExperimentalDeviation(id, record.id, 'documented', 'Circunstância e impacto registrados; sem aceite científico', 'Carlos');
    const final = experimentalDeviations(listAudit(id))[0];
    expect(final).toMatchObject({ status: 'documented', version: 1, scientificApproval: false,
      reviews: [{ outcome: 'escalated', version: 1 }, { outcome: 'documented', version: 2 }] });
    expect(() => reviewExperimentalDeviation(id, record.id, 'escalated', 'Outra', 'Bia')).toThrow();
    expect(freezeAnalyses(id, analysisSnapshotHash(getBundle(id)!), 'Ana').length).toBeGreaterThan(0);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08C: baixa, substituição e remoção não recebem aprovação nem liberam reconciliação', () => {
    const method = saveMethod({ ...makeMethod('vm08c-loss'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Perda de corpo', 'Ana');
    const other = createValidation(method.id, 'Outro estudo', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1, nLots: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    saveDesign({ id: 'vm08c-loss', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt });
    const r = plan.runs[0];
    const first = { ...makeMeasurement(id, 'vm08c-loss-1', r.runOrder), plannedRunId: r.plannedRunId,
      specimen: r.specimen, analyst: r.analyst, day: r.day, lot: r.lot, sample: r.sample,
      equipment: r.equipment, destructive: true, replicate: r.replicate, value: null };
    addMeasurement(first, 'Ana');
    retireSpecimen(id, first.id, r.specimen!, 'Perda', 'Perda na montagem', 'Ana');
    expect(() => deleteMeasurement({ ...first, validationId: other.id }, 'Ana')).toThrow(/Medição/);
    const swap = { ...first, specimen: 'CP-REPOSICAO', value: 10 };
    expect(() => updateMeasurement(swap, 'Ana')).toThrow(/Justifique/);
    updateMeasurement(swap, 'Ana', 'Reposição física');
    deleteMeasurement({ ...swap, specimen: 'CP-FALSO' }, 'Ana');
    const records = experimentalDeviations(listAudit(id));
    expect(records.map(d => d.kind)).toEqual(['removal', 'replacement', 'disposition']);
    expect(records[0]).toMatchObject({ source: 'delete', reason: null, from: { specimen: 'CP-REPOSICAO' } });
    expect(() => addMeasurement({ ...first, id: 'reuso', value: 10 }, 'Ana')).toThrow(/indisponível/);
    for (const d of records) reviewExperimentalDeviation(id, d.id, 'documented', 'Ocorrência esclarecida; impacto ainda sujeito a avaliação', 'Bia');
    expect(experimentalDeviations(listAudit(id)).every(d => d.scientificApproval === false)).toBe(true);
    expect(() => freezeAnalyses(id, analysisSnapshotHash(getBundle(id)!), 'Ana')).toThrow(/Reconciliação/);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08C: registra diferenças iniciais, remoção em lote e motivo por execução', () => {
    const method = saveMethod({ ...makeMethod('vm08c-batch'), family: 'physical-destructive' });
    const { id } = createValidation(method.id, 'Coleta em lote', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'nested_destructive' as const, nDays: 1 };
    const plan = buildDesign(input, { profileId: method.family });
    saveDesign({ id: 'vm08c-batch', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt });
    const r = plan.runs[0], key = 'run:' + r.plannedRunId;
    const m = { ...makeMeasurement(id, 'vm08c-batch-1', r.runOrder + 1),
      plannedRunId: r.plannedRunId, specimen: 'CP-ALTERNATIVO', destructive: true, replicate: r.replicate };
    replaceMeasurements(id, [m], 'Ana');
    expect(experimentalDeviations(listAudit(id)).map(d => d.kind)).toEqual(['planned_mismatch', 'planned_mismatch']);
    replaceMeasurements(id, [], 'Ana', 'Remoção de lote', undefined, { [key]: 'Execução indisponível' });
    expect(experimentalDeviations(listAudit(id))[0]).toMatchObject({ source: 'replace', kind: 'removal', reason: 'Execução indisponível', key });
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08B: distingue análise congelada e prévia, bloqueia relatório antigo e detecta resultado alterado', () => {
    const method = saveMethod(makeMethod('vm08b-report'));
    const { id, version } = createValidation(method.id, 'Relatório fictício', 'Ana');
    replaceMeasurements(id, [1, 2, 3].map(i => makeMeasurement(id, 'vm08b-report-' + i, i)), 'Ana');
    const preview = saveReport(makeDraftReport(id, version), 'Ana');
    expect(preview.content.analysisBinding?.state).toBe('preview');
    freezeAnalyses(id, analysisSnapshotHash(getBundle(id)!), 'Ana');
    expect(() => signReport(id, 'elaboration', 'Ana')).toThrow(/vínculo atual/);
    const frozenReport = saveReport(makeDraftReport(id, version), 'Ana');
    expect(frozenReport.content.analysisBinding?.state).toBe('frozen');
    expect(signReport(id, 'elaboration', 'Ana')?.elaboratedAt).toBeTruthy();
    const first = listAnalyses(id)[0];
    run('UPDATE analyses SET results_json = ? WHERE id = ?',
      [JSON.stringify({ ...first.results, summary: 'alteração simulada' }), first.id]);
    expect(analysisBindingForBundle(getBundle(id)!).state).toBe('unverified');
    expect(() => signReport(id, 'review', 'Bruno')).toThrow(/vínculo atual/);
    const v = getValidation(id)!;
    updateValidation({ ...v, reportConfig: { ...v.reportConfig, guardBandFactor: 2 } }, 'Ana');
    expect(listAnalyses(id)).toHaveLength(0);
    expect(getBundle(id)!.report!.content.signatures.every(s => !s.signed)).toBe(true);
    expect(() => saveReport(frozenReport, 'Ana')).toThrow(/vínculo atual/);
    const legacy = makeDraftReport(id, version);
    delete legacy.content.analysisBinding;
    expect(() => saveReport(legacy, 'Ana')).toThrow(/vínculo atual/);
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
  });

  it('VM-INT-08B: relatório vinculado a congelamento recusa divergência no recálculo', async () => {
    const method = saveMethod(makeMethod('vm08b-compose'));
    const { id } = createValidation(method.id, 'Relatório de teste', 'Ana');
    replaceMeasurements(id, [1, 2, 3].map(i => makeMeasurement(id, 'vm08b-compose-' + i, i)), 'Ana');
    freezeAnalyses(id, analysisSnapshotHash(getBundle(id)!), 'Ana');
    const bundle = getBundle(id)!;
    const analysis = analyzeBundle(bundle);
    const report = await composeReport(bundle, analysis, 'Ana');
    expect(report.content.analysisBinding).toMatchObject({ state: 'frozen', scientificApproval: false });
    const altered = { ...analysis, parameters: analysis.parameters.map((parameter, i) => i === 0 ?
      { ...parameter, summary: parameter.summary + ' alterada' } : parameter) };
    await expect(composeReport(bundle, altered, 'Ana')).rejects.toThrow(/recálculo diverge/);
  });

  it('PE-03 preserva a peça no cruzado e restringe o relatório com mais de um lote', async () => {
    const method = saveMethod({ ...makeMethod('pe3'), family: 'physical-nondestructive' });
    const { id } = createValidation(method.id, 'Estudo de diâmetro', 'Ana');
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'gage_rr' as const, nDays: 1,
      nSamples: 2, nAnalysts: 2, nReplicates: 2, nLots: 2 };
    const plan = buildDesign(input, { profileId: method.family });
    saveDesign({ id: 'pe-03', validationId: id, input, plan, seed: input.seed, createdAt: method.createdAt });
    const rows = plan.runs.map((r, i) => ({
      ...makeMeasurement(id, 'med-' + i, r.runOrder), plannedRunId: r.plannedRunId,
      day: r.day, lot: r.lot, sample: r.sample, partId: 'real-' + r.partId, analyst: r.analyst,
      replicate: r.replicate, value: i * 0.01, destructive: false,
    }));
    replaceMeasurements(id, rows);
    for (const patch of [{ partId: 'outra' }, { lot: 'outro' }, { sample: 'outra' }, { analyst: 'outra' }]) {
      expect(() => replaceMeasurements(id, [{ ...rows[0], ...patch }, ...rows.slice(1)]))
        .toThrow(/inconsistente/);
    }
    const bundle = getBundle(id)!;
    expect(bundle.measurements.map(m => m.plannedRunId)).toEqual(rows.map(m => m.plannedRunId));
    const analysis = analyzeValidation(bundle.parameters, bundle.measurements, method.criteria,
      { profileId: method.family, physicalSchedule: plan.physicalSchedule });
    expect(analysis.nUsed).toBe(16);
    expect(analysis.parameters.length).toBeGreaterThan(0);
    expect(analysis.parameters.every(p => p.verdict === 'not_evaluated')).toBe(true);
    const report = await composeReport(bundle, analysis, 'Ana');
    expect(report.content.conclusion).toBe(EXPANDED_MODEL_WARNING);
    expect(report.content.designRisk).toBeNull();
    expect(verifyValidationAuditTrail(id).isValid).toBe(true);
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

  it('preserva registro de auditoria ao excluir validação', () => {
    const method = saveMethod(makeMethod('m-del'));
    const validation = createValidation(method.id, 'Para excluir', 'Ana');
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
