import { experimentalDeviations, type DeviationChange, type DeviationRecord, type DeviationReview, type ReviewOutcome } from './experimentalDeviations';
import { dispositions, executionKey, factorChanges, type Disposition, type Reasons } from './physicalReconciliation';
import { checkConsumption, physicalBalance, planFingerprint } from './physicalReconciliation';
import { isPhysicalDesign, physicalInputIssue, physicalSchedule } from '../stats/physicalSchedule';
import { simulateResources } from '../stats/resourceSimulation';
import type { ImportSource } from './importReview';
import { createLinkCheck } from './validation';
import { criticalDatabase } from './criticalDatabase';
import { analysisSnapshotHash, assertReportAnalysisBinding, buildFrozenRecords } from './analysisSnapshot';
import { canonicalAnalysisJson } from './analysisInputHash';
/**
 * Repositório: CRUD tipado, auditoria e versionamento.
 *
 * Toda escrita relevante registra um evento em audit_logs. Validações
 * aprovadas ficam bloqueadas; criar nova versão exige justificativa.
 */

import {
  DEFAULT_DESIGN_INPUT,
  DEFAULT_REPORT_CONFIG,
  type AnalysisRecord,
  type AppSettings,
  type AuditLog,
  type DesignRecord,
  type Measurement,
  type MeasurementCondition,
  type Method,
  type MethodFamily,
  type ParamKey,
  type ReportConfig,
  type ReportRecord,
  type UncertaintyItem,
  type Validation,
  type ValidationBundle,
  type ValidationParameter,
  type ValidationVersion,
} from './types';
import {
  computeAuditLogHash,
  GENESIS_HASH,
  sha256Sync,
  verifyAuditChain,
  exportAuditAnchor,
  verifyAuditChainWithAnchor,
  type AuditVerificationResult,
  type AuditAnchorManifest,
  type AuditAnchorVerificationResult,
  type StoredAuditRow,
} from './auditChain';
import {
  assertMeasurementIdentities,
  assertMethodTolerance,
  normalizeMethodFamily,
} from './validation';
import {
  exportDatabase,
  flush,
  initDb,
  markDirty,
  row,
  rows,
  run,
  transaction,
} from './db';
import { nowIso, stableStringify, uid } from './utils';
import { DEFAULT_PROFILE_ID, getProfile, getProfileForMethod } from '../profiles/index';

type Row = Record<string, unknown>;

const str = (v: unknown, fallback = ''): string =>
  v === null || v === undefined ? fallback : String(v);
const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const maybeNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const bool = (v: unknown): boolean => Number(v) === 1 || v === true;
const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== 'string' || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  laboratoryName: '',
  laboratoryAddress: '',
  accreditation: '',
  logoDataUrl: '',
  responsible: '',
  reviewer: '',
  approver: '',
  userName: '',
  userRegistration: '',
  backupReminderDays: 7,
  lastBackupExportedAt: null,
  defaultConfidence: 0.95,
  defaultPower: 0.8,
  reportFooter: DEFAULT_REPORT_CONFIG.templateFooter,
  reportIntro: DEFAULT_REPORT_CONFIG.templateIntro,
  references: [
    'ISO/IEC 17025:2017 — Requisitos gerais para a competência de laboratórios de ensaio e calibração.',
    'ISO 5725-1:2023 / ISO 5725-2:2019 — Exatidão e precisão de métodos de medição.',
    'JCGM 100:2008 (GUM) — Avaliação de dados de medição.',
    'ICH Q2(R2) — Validation of Analytical Procedures.',
  ],
};

/**
 * Retorna a identificação declarada do usuário ativo (nome/matrícula) para trilha de auditoria.
 *
 * Importante: trata-se de identificação declarada pelo operador local e NÃO de autenticação
 * criptográfica de usuário (ver documentação sobre 21 CFR Part 11).
 */
export function getDeclaredActor(settings?: AppSettings, fallback = ''): string {
  try {
    const s = settings ?? loadSettings();
    if (s.userName?.trim()) {
      const reg = s.userRegistration?.trim();
      return reg ? `${s.userName.trim()} (${reg})` : s.userName.trim();
    }
  } catch {
    // fallback se o banco ainda não estiver pronto
  }
  return fallback;
}

function mapMethod(r: Row): Method {
  return {
    id: str(r.id),
    code: str(r.code),
    name: str(r.name),
    type: str(r.type, 'quantitative') as Method['type'],
    family: normalizeMethodFamily(r.family),
    unit: str(r.unit),
    rangeMin: maybeNum(r.range_min),
    rangeMax: maybeNum(r.range_max),
    lsl: maybeNum(r.lsl),
    usl: maybeNum(r.usl),
    resolution: maybeNum(r.resolution),
    measurand: str(r.measurand),
    toleranceUnit: str(r.tolerance_unit),
    equipment: str(r.equipment),
    referenceNorm: str(r.reference_norm),
    validationType: str(r.validation_type, 'full') as Method['validationType'],
    description: str(r.description),
    criteria: json(r.criteria_json, []),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

function mapValidation(r: Row): Validation {
  return {
    id: str(r.id),
    methodId: str(r.method_id),
    title: str(r.title),
    objective: str(r.objective),
    scope: str(r.scope),
    status: str(r.status, 'draft') as Validation['status'],
    currentStep: num(r.current_step),
    version: num(r.version, 1),
    responsible: str(r.responsible),
    reviewer: str(r.reviewer),
    approver: str(r.approver),
    approvedAt: (r.approved_at as string | null) ?? null,
    locked: bool(r.locked),
    reportConfig: json<ReportConfig>(r.report_config_json, DEFAULT_REPORT_CONFIG),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

function mapParameter(r: Row): ValidationParameter {
  return {
    validationId: str(r.validation_id),
    key: str(r.param_key) as ParamKey,
    selected: bool(r.selected),
    justification: str(r.justification),
    criteria: json(r.criteria_json, []),
  };
}

function normalizeCondition(
  condition: MeasurementCondition | null | undefined,
): MeasurementCondition | null {
  if (!condition || typeof condition !== 'object') return null;
  return {
    temperature: maybeNum(condition.temperature),
    humidity: maybeNum(condition.humidity),
    testSpeed: maybeNum(condition.testSpeed),
    other: typeof condition.other === 'string' ? condition.other : '',
  };
}

function mapMeasurement(r: Row): Measurement {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    runOrder: num(r.run_order),
    ...(r.planned_run_id ? { plannedRunId: str(r.planned_run_id) } : {}),
    level: str(r.level),
    analyst: str(r.analyst),
    day: str(r.day),
    equipment: str(r.equipment),
    lot: str(r.lot),
    sample: str(r.sample),
    partId: str(r.part_id),
    specimen: str(r.specimen),
    destructive: bool(r.destructive),
    condition: normalizeCondition(json<MeasurementCondition | null>(r.condition_json, null)),
    refValue: maybeNum(r.ref_value),
    refUncertainty: maybeNum(r.ref_uncertainty),
    category: str(r.category),
    replicate: num(r.replicate, 1),
    value: maybeNum(r.value),
    referenceValue: maybeNum(r.reference_value),
    textValue: str(r.text_value),
    notes: str(r.notes),
    manufacturer: str(r.manufacturer),
  };
}

type NormalizedMeasurement = Measurement & {
  partId: string;
  specimen: string;
  destructive: boolean;
  condition: MeasurementCondition | null;
  refValue: number | null;
  refUncertainty: number | null;
  category: string;
  manufacturer: string;
};

/** Garante que campos opcionais vindos de chamadas antigas tenham defaults. */
function normalizeMeasurement(measurement: Measurement): NormalizedMeasurement {
  return {
    ...measurement,
    plannedRunId: measurement.plannedRunId?.trim() || undefined,
    partId: measurement.partId ?? '',
    specimen: measurement.specimen ?? '',
    destructive: measurement.destructive === true,
    condition: normalizeCondition(measurement.condition),
    refValue: measurement.refValue ?? null,
    refUncertainty: measurement.refUncertainty ?? null,
    category: measurement.category ?? '',
    manufacturer: (measurement.manufacturer ?? '').trim(),
  };
}

function conditionToJson(condition: MeasurementCondition | null | undefined): string | null {
  const normalized = normalizeCondition(condition);
  if (!normalized) return null;
  const hasValue =
    normalized.temperature !== null ||
    normalized.humidity !== null ||
    normalized.testSpeed !== null ||
    normalized.other.trim() !== '';
  return hasValue ? JSON.stringify(normalized) : null;
}

function mapDesign(r: Row): DesignRecord {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    input: json(r.input_json, DEFAULT_DESIGN_INPUT),
    plan: json(r.plan_json, {} as DesignRecord['plan']),
    seed: num(r.seed),
    createdAt: str(r.created_at),
  };
}

function mapAnalysis(r: Row): AnalysisRecord {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    parameterKey: str(r.parameter_key, 'global') as AnalysisRecord['parameterKey'],
    kind: str(r.kind),
    inputHash: str(r.input_hash),
    results: json(r.results_json, {}),
    createdAt: str(r.created_at),
  };
}

function parseUncertaintyEvidence(raw: unknown): UncertaintyItem['evidence'] {
  if (raw === null || raw === undefined) return undefined;
  const e = JSON.parse(String(raw)) as NonNullable<UncertaintyItem['evidence']>;
  if (!e || typeof e !== 'object' ||
      ![e.studyId,e.evidenceId,e.unit].every(v=>typeof v==='string' && v.trim().length>0) ||
      !Array.isArray(e.effects) || !e.effects.every(v=>typeof v==='string' && v.trim().length>0) ||
      !['individual','mean'].includes(e.target) ||
      !Number.isInteger(e.n) || e.n<1 ||
      typeof e.independenceJustification!=='string' ||
      (e.target==='individual' && e.n!==1) ||
      (e.target==='mean' && (e.n<2 || !e.independenceJustification.trim())) ||
      !Number.isFinite(e.studySd) || e.studySd<0 ||
      (e.studyDof!==null && (!Number.isFinite(e.studyDof) || e.studyDof<=0))) {
    throw new Error('Metadados de evidência de incerteza inválidos');
  }
  return e;
}

function mapUncertainty(r: Row): UncertaintyItem {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    source: str(r.source),
    type: str(r.type, 'B') as UncertaintyItem['type'],
    distribution: str(r.distribution, 'rectangular') as UncertaintyItem['distribution'],
    value: num(r.value),
    divisor: num(r.divisor, 1),
    sensitivity: num(r.sensitivity, 1),
    stdUncertainty: num(r.std_uncertainty),
    ...(r.evidence_json != null ? { evidence: parseUncertaintyEvidence(r.evidence_json) } : {}),
    dof: maybeNum(r.dof),
    notes: str(r.notes),
  };
}

function mapReport(r: Row): ReportRecord {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    version: num(r.version, 1),
    status: str(r.status, 'draft') as ReportRecord['status'],
    content: json(r.content_json, {} as ReportRecord['content']),
    elaboratedBy: str(r.elaborated_by),
    reviewedBy: str(r.reviewed_by),
    approvedBy: str(r.approved_by),
    elaboratedAt: (r.elaborated_at as string | null) ?? null,
    reviewedAt: (r.reviewed_at as string | null) ?? null,
    approvedAt: (r.approved_at as string | null) ?? null,
    locked: bool(r.locked),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

function mapVersion(r: Row): ValidationVersion {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    version: num(r.version),
    snapshot: str(r.snapshot_json),
    reason: str(r.reason),
    createdBy: str(r.created_by),
    createdAt: str(r.created_at),
  };
}

function mapAudit(r: Row): AuditLog {
  return {
    id: str(r.id),
    validationId: str(r.validation_id),
    entity: str(r.entity),
    action: str(r.action),
    actor: str(r.actor),
    before: json(r.before_json, null),
    after: json(r.after_json, null),
    reason: str(r.reason),
    timestamp: str(r.timestamp),
    previousHash: r.previous_hash ? str(r.previous_hash) : null,
    currentHash: r.current_hash ? str(r.current_hash) : null,
  };
}

export async function ensureDb(): Promise<void> {
  await initDb();
}

export function logAudit(
  validationId: string,
  entity: string,
  action: string,
  actor: string,
  before: unknown,
  after: unknown,
  reason = '',
) {
  const id = uid('aud');
  const timestamp = nowIso();
  const actorStr = actor || 'sistema';
  const beforeJson = before === undefined ? null : JSON.stringify(before);
  const afterJson = after === undefined ? null : JSON.stringify(after);

  // Busca o hash do registro mais recente para esta validação
  const lastRows = rows<{ current_hash: string | null }>(
    'SELECT current_hash FROM audit_logs WHERE validation_id = ? ORDER BY timestamp DESC, rowid DESC LIMIT 1',
    [validationId],
  );
  const prevHash = lastRows[0]?.current_hash ?? GENESIS_HASH;

  const currentHash = computeAuditLogHash({
    previousHash: prevHash,
    id,
    validationId,
    entity,
    action,
    actor: actorStr,
    beforeJson,
    afterJson,
    reason,
    timestamp,
  });

  run(
    `INSERT INTO audit_logs (id, validation_id, entity, action, actor, before_json, after_json, reason, timestamp, previous_hash, current_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      validationId,
      entity,
      action,
      actorStr,
      beforeJson,
      afterJson,
      reason,
      timestamp,
      prevHash,
      currentHash,
    ],
  );
}

// ── Métodos ────────────────────────────────────────────────────────────────

export function listMethods(): Method[] {
  return rows('SELECT * FROM methods ORDER BY updated_at DESC').map(mapMethod);
}

export function getMethod(id: string): Method | null {
  const r = row('SELECT * FROM methods WHERE id = ?', [id]);
  return r ? mapMethod(r) : null;
}

export function saveMethod(method: Method, actor = 'sistema'): Method {
  const existing = getMethod(method.id);
  const timestamp = nowIso();
  const next: Method = {
    ...method,
    family: normalizeMethodFamily(method.family),
    lsl: method.lsl ?? null,
    usl: method.usl ?? null,
    resolution: method.resolution ?? null,
    measurand: method.measurand ?? '',
    toleranceUnit: method.toleranceUnit ?? '',
    updatedAt: timestamp,
    createdAt: existing?.createdAt ?? timestamp,
  };
  assertMethodTolerance(next);
  transaction(() => {
    run(
      `INSERT INTO methods (id, code, name, type, family, unit, range_min, range_max, lsl, usl, resolution, measurand, tolerance_unit, equipment, reference_norm, validation_type, description, criteria_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         code=excluded.code, name=excluded.name, type=excluded.type, family=excluded.family,
         unit=excluded.unit, range_min=excluded.range_min, range_max=excluded.range_max,
         lsl=excluded.lsl, usl=excluded.usl, resolution=excluded.resolution,
         measurand=excluded.measurand, tolerance_unit=excluded.tolerance_unit,
         equipment=excluded.equipment, reference_norm=excluded.reference_norm,
         validation_type=excluded.validation_type, description=excluded.description,
         criteria_json=excluded.criteria_json, updated_at=excluded.updated_at`,
      [
        next.id,
        next.code,
        next.name,
        next.type,
        next.family,
        next.unit,
        next.rangeMin,
        next.rangeMax,
        next.lsl,
        next.usl,
        next.resolution,
        next.measurand,
        next.toleranceUnit,
        next.equipment,
        next.referenceNorm,
        next.validationType,
        next.description,
        JSON.stringify(next.criteria),
        next.createdAt,
        next.updatedAt,
      ],
    );
    if (existing) {
      const unlocked = rows<{ id: string }>(
        'SELECT id FROM validations WHERE method_id = ? AND locked = 0',
        [next.id],
      );
      for (const item of unlocked) {
        invalidateDerivedResults(
          item.id,
          actor,
          'Método atualizado após assinatura do relatório',
        );
      }
    }
    logAudit(
      'global',
      'method',
      existing ? 'update' : 'create',
      actor,
      existing,
      next,
      existing ? 'Atualização do cadastro do método' : 'Criação do método',
    );
  });
  return next;
}

export function deleteMethod(id: string, actor = 'sistema') {
  const used = row<{ n: number }>('SELECT COUNT(*) AS n FROM validations WHERE method_id = ?', [id]);
  if (num(used?.n) > 0) throw new Error('Exclua as validações vinculadas antes de excluir o método.');
  const before = getMethod(id);
  transaction(() => {
    run('DELETE FROM methods WHERE id = ?', [id]);
    logAudit('global', 'method', 'delete', actor, before, null, 'Exclusão do método');
  });
}

// ── Validações ─────────────────────────────────────────────────────────────

export function listValidations(): Validation[] {
  return rows('SELECT * FROM validations ORDER BY updated_at DESC').map(mapValidation);
}

export function getValidation(id: string): Validation | null {
  const r = row('SELECT * FROM validations WHERE id = ?', [id]);
  return r ? mapValidation(r) : null;
}

/**
 * Se a versão atual da validação tiver relatório assinado ou fora de rascunho,
 * invalida as assinaturas e retorna o relatório para 'draft' após edição dos dados.
 */
function invalidateDerivedResults(
  validationId: string,
  actor: string,
  reason: string,
): void {
  const validation = getValidation(validationId);
  if (!validation || validation.locked) return;
  const frozen = listAnalyses(validationId);
  if (frozen.length) {
    logAudit(validationId, 'analyses', 'invalidate', actor, frozen, null,
      reason.replace(' após assinatura do relatório', ''));
    clearAnalyses(validationId);
  }
  const raw = row(
    'SELECT * FROM reports WHERE validation_id = ? AND version = ? ORDER BY version DESC LIMIT 1',
    [validationId, validation.version],
  );
  if (!raw) return;
  const report = mapReport(raw);
  const hasSignatureOrReview = Boolean(
    report.elaboratedAt ||
      report.reviewedAt ||
      report.approvedAt ||
      report.status !== 'draft' ||
      report.content.signatures?.some((signature) => signature.signed),
  );
  if (!hasSignatureOrReview) return;
  const timestamp = nowIso();
  const next: ReportRecord = {
    ...report,
    status: 'draft',
    locked: false,
    elaboratedAt: null,
    reviewedAt: null,
    approvedAt: null,
    reviewedBy: '',
    approvedBy: '',
    updatedAt: timestamp,
    content: {
      ...report.content,
      signatures: (report.content.signatures ?? []).map((signature) => ({
        ...signature,
        date: null,
        signed: false,
      })),
    },
  };
  run(
    `UPDATE reports SET status=?, content_json=?, reviewed_by=?, approved_by=?, elaborated_at=?, reviewed_at=?, approved_at=?, locked=?, updated_at=?
     WHERE id=?`,
    [
      next.status,
      JSON.stringify(next.content),
      next.reviewedBy,
      next.approvedBy,
      next.elaboratedAt,
      next.reviewedAt,
      next.approvedAt,
      next.locked ? 1 : 0,
      next.updatedAt,
      next.id,
    ],
  );
  logAudit(validationId, 'report', 'invalidate', actor, report, next, reason);
}

/** Impede escrita em processo aprovado; a saída é abrir nova versão. */
function assertUnlocked(validationId: string) {
  const validation = getValidation(validationId);
  if (validation?.locked) {
    throw new Error('Validação aprovada e bloqueada; crie uma nova versão para editar.');
  }
}

/** Família do método vinculado à validação (analytical como fallback seguro). */
function methodFamilyForValidation(validationId: string): MethodFamily {
  const validation = getValidation(validationId);
  const method = validation ? getMethod(validation.methodId) : null;
  return method?.family ?? 'analytical';
}

export function createValidation(
  methodId: string,
  title?: string,
  actor?: string,
): Validation {
  const method = getMethod(methodId);
  if (!method) throw new Error('Método não encontrado.');
  const settings = loadSettings();
  const declared = getDeclaredActor(settings);
  const effectiveActor = actor && actor !== 'sistema' ? actor.trim() : (declared || actor?.trim() || '');
  if (!effectiveActor) {
    throw new Error(
      'Identificação declarada do usuário (nome/matrícula) é obrigatória antes de criar validações. Configure em Configurações > Responsáveis.',
    );
  }
  const timestamp = nowIso();
  const id = uid('val');
  const reportConfig: ReportConfig = {
    ...DEFAULT_REPORT_CONFIG,
    laboratoryName: settings.laboratoryName,
    laboratoryAddress: settings.laboratoryAddress,
    accreditation: settings.accreditation,
    logoDataUrl: settings.logoDataUrl,
    reportTitle: `Relatório de Validação — ${method.name}`,
    templateIntro: settings.reportIntro,
    templateFooter: settings.reportFooter,
  };
  const validation: Validation = {
    id,
    methodId,
    title: title || `Validação — ${method.name}`,
    objective: `Demonstrar que o método ${method.code} é adequado ao uso pretendido.`,
    scope: method.description,
    status: 'draft',
    currentStep: 0,
    version: 1,
    responsible: settings.responsible || declared,
    reviewer: settings.reviewer,
    approver: settings.approver,
    approvedAt: null,
    locked: false,
    reportConfig,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  const profile = getProfileForMethod(method);
  transaction(() => {
    run(
      `INSERT INTO validations (id, method_id, title, objective, scope, status, current_step, version, responsible, reviewer, approver, approved_at, locked, report_config_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        validation.id,
        validation.methodId,
        validation.title,
        validation.objective,
        validation.scope,
        validation.status,
        validation.currentStep,
        validation.version,
        validation.responsible,
        validation.reviewer,
        validation.approver,
        null,
        0,
        JSON.stringify(validation.reportConfig),
        validation.createdAt,
        validation.updatedAt,
      ],
    );
    const selected = new Set(profile.suggestedParameters(method.type, method.validationType));
    for (const parameter of profile.parameters) {
      run(
        `INSERT INTO validation_parameters (validation_id, param_key, selected, justification, criteria_json)
         VALUES (?, ?, ?, ?, ?)`,
        [id, parameter.key, selected.has(parameter.key) ? 1 : 0, '', '[]'],
      );
    }
    logAudit(id, 'validation', 'create', effectiveActor, null, validation, 'Criação da validação');
  });
  return validation;
}

export function updateValidation(
  validation: Validation,
  actor = 'sistema',
  reason = '',
): Validation {
  const before = getValidation(validation.id);
  if (!before) throw new Error('Validação não encontrada.');
  if (before.locked) throw new Error('Validação aprovada e bloqueada; crie uma nova versão.');
  if (validation.version !== before.version) throw new Error('Use a operação de nova versão para preservar o histórico.');
  const next: Validation = { ...validation, updatedAt: nowIso() };
  const analysisChanged = before.methodId !== next.methodId ||
    canonicalAnalysisJson(before.reportConfig) !== canonicalAnalysisJson(next.reportConfig) ||
    before.title !== next.title || before.objective !== next.objective || before.scope !== next.scope ||
    before.responsible !== next.responsible || before.reviewer !== next.reviewer || before.approver !== next.approver;
  transaction(() => {
    run(
    `UPDATE validations SET method_id=?, title=?, objective=?, scope=?, status=?, current_step=?,
       version=?, responsible=?, reviewer=?, approver=?, approved_at=?, locked=?, report_config_json=?, updated_at=?
     WHERE id=?`,
    [
      next.methodId,
      next.title,
      next.objective,
      next.scope,
      next.status,
      next.currentStep,
      next.version,
      next.responsible,
      next.reviewer,
      next.approver,
      next.approvedAt,
      next.locked ? 1 : 0,
      JSON.stringify(next.reportConfig),
      next.updatedAt,
      next.id,
    ],
  );
    if (analysisChanged) invalidateDerivedResults(next.id, actor, 'Configuração, identificação ou método da validação alterado');
    logAudit(next.id, 'validation', 'update', actor, before, next, reason);
  });
  return next;
}

export function setValidationStep(id: string, step: number, actor = 'sistema') {
  const before = getValidation(id);
  if (!before) return;
  if (before.locked) return;
  run('UPDATE validations SET current_step=?, updated_at=? WHERE id=?', [
    step,
    nowIso(),
    id,
  ]);
  markDirty();
}

export function deleteValidation(id: string, actor = 'sistema') {
  const before = getValidation(id);
  if (!before) return;
  transaction(() => {
    for (const table of [
      'audit_logs',
      'validation_versions',
      'reports',
      'uncertainty_items',
      'analyses',
      'measurements',
      'designs',
      'validation_parameters',
    ]) {
      run(`DELETE FROM ${table} WHERE validation_id = ?`, [id]);
    }
    run('DELETE FROM validations WHERE id = ?', [id]);
    logAudit(id, 'validation', 'delete', actor, before, null, 'Exclusão da validação');
  });
}

export function duplicateValidation(id: string, actor = 'sistema'): Validation {
  const bundle = getBundle(id);
  if (!bundle) throw new Error('Validação não encontrada.');
  const method = bundle.method;
  const copy = createValidation(method.id, `${bundle.validation.title} (cópia)`, actor);
  updateValidation(
    {
      ...copy,
      objective: bundle.validation.objective,
      scope: bundle.validation.scope,
      responsible: bundle.validation.responsible,
      reviewer: bundle.validation.reviewer,
      approver: bundle.validation.approver,
      reportConfig: bundle.validation.reportConfig,
    },
    actor,
    'Duplicação',
  );
  saveParameters(copy.id, bundle.parameters, actor);
  if (bundle.design) {
    saveDesign({ ...bundle.design, id: uid('design'), validationId: copy.id, createdAt: nowIso() }, actor);
  }
  if (bundle.measurements.length) {
    replaceMeasurements(
      copy.id,
      bundle.measurements.map((m) => ({ ...m, id: uid('m'), validationId: copy.id })),
      actor,
      'Duplicação',
    );
  }
  const uncertainty = listUncertainty(id);
  if (uncertainty.length) {
    replaceUncertainty(
      copy.id,
      uncertainty.map((item) => ({ ...item, id: uid('u'), validationId: copy.id })),
      actor,
    );
  }
  return copy;
}

// ── Parâmetros ─────────────────────────────────────────────────────────────

export function listParameters(validationId: string): ValidationParameter[] {
  const existing = rows('SELECT * FROM validation_parameters WHERE validation_id = ?', [
    validationId,
  ]).map(mapParameter);
  const byKey = new Map(existing.map((p) => [p.key, p]));
  const validation = getValidation(validationId);
  const method = validation ? getMethod(validation.methodId) : null;
  const profile = method ? getProfileForMethod(method) : getProfile(DEFAULT_PROFILE_ID);
  const selected = new Set(
    method ? profile.suggestedParameters(method.type, method.validationType) : [],
  );
  return profile.parameters.map(
    (parameter) =>
      byKey.get(parameter.key) ?? {
        validationId,
        key: parameter.key,
        selected: selected.has(parameter.key),
        justification: '',
        criteria: [],
      },
  );
}

export function saveParameters(
  validationId: string,
  parameters: ValidationParameter[],
  actor = 'sistema',
  reason = '',
) {
  assertUnlocked(validationId);
  const before = listParameters(validationId);
  transaction(() => {
    for (const p of parameters) {
      run(
        `INSERT INTO validation_parameters (validation_id, param_key, selected, justification, criteria_json)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(validation_id, param_key) DO UPDATE SET
           selected=excluded.selected, justification=excluded.justification, criteria_json=excluded.criteria_json`,
        [validationId, p.key, p.selected ? 1 : 0, p.justification, JSON.stringify(p.criteria)],
      );
    }
    invalidateDerivedResults(
      validationId,
      actor,
      'Parâmetros alterados após assinatura do relatório',
    );
    logAudit(validationId, 'parameters', 'update', actor, before, parameters, reason);
  });
}

/** Critérios globais do método + critérios específicos da validação. */
export function getAllCriteria(validationId: string) {
  const validation = getValidation(validationId);
  const method = validation ? getMethod(validation.methodId) : null;
  const parameters = listParameters(validationId);
  return {
    methodCriteria: method?.criteria ?? [],
    parameterCriteria: parameters.flatMap((p) => p.criteria),
  };
}

// ── Delineamento ───────────────────────────────────────────────────────────

export function getDesign(validationId: string): DesignRecord | null {
  const r = row('SELECT * FROM designs WHERE validation_id = ? ORDER BY created_at DESC LIMIT 1', [
    validationId,
  ]);
  return r ? mapDesign(r) : null;
}

export function saveDesign(design: DesignRecord, actor = 'sistema', reason = ''): DesignRecord {
  assertUnlocked(design.validationId);
  const before = getDesign(design.validationId);
  if (hasLinkedCollection(design.validationId)) {
    // Compare a representação persistida inteira, exceto o instante de geração
    // do plano. IDs iguais não provam igualdade de fatores, ordem ou premissas.
    const structure = (record: DesignRecord) => {
      const { createdAt: _generated, ...plan } = record.plan;
      return stableStringify(JSON.parse(JSON.stringify({ ...record, plan })));
    };
    if (!before || structure(before) !== structure(design)) {
      throw new Error('Há medições vinculadas atuais ou históricas. Preserve o delineamento original ou crie outro estudo.');
    }
    // Uma gravação equivalente não modifica o plano histórico nem seus hashes.
    return before;
  }
  transaction(() => {
    run('DELETE FROM designs WHERE validation_id = ?', [design.validationId]);
    run(
      `INSERT INTO designs (id, validation_id, input_json, plan_json, seed, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        design.id,
        design.validationId,
        JSON.stringify(design.input),
        JSON.stringify(design.plan),
        design.seed,
        design.createdAt,
      ],
    );
    invalidateDerivedResults(
      design.validationId,
      actor,
      'Delineamento alterado após assinatura do relatório',
    );
    logAudit(design.validationId, 'design', 'save', actor, before, design, reason);
  });
  return design;
}

// ── Medições ───────────────────────────────────────────────────────────────

export function listMeasurements(validationId: string): Measurement[] {
  return rows('SELECT * FROM measurements WHERE validation_id = ? ORDER BY run_order, id', [
    validationId,
  ]).map(mapMeasurement);
}

/** Os códigos de campo podem mudar. O vínculo nunca é inferido pela posição. */
function assertCollection(validationId: string, measurements: Measurement[]) {
  assertMeasurementIdentities(measurements, methodFamilyForValidation(validationId));
  if (!measurements.some((m) => m.plannedRunId)) return;
  const planned = new Map(getDesign(validationId)?.plan.runs.map((r) => [r.plannedRunId, r]));
  const check = createLinkCheck(planned);
  for (const m of measurements) check(m);
}

function collectionHistory(id: string) {
  return rows(
    "SELECT * FROM audit_logs WHERE validation_id = ? AND entity IN ('measurement','measurements','specimen') ORDER BY rowid",
    [id],
  ).map(mapAudit);
}

/** A exclusão da coleta não apaga a identidade já atribuída ao estudo. */
function hasLinkedCollection(id: string): boolean {
  const linked = (value: unknown): boolean => {
    if (!value || typeof value !== 'object') return false;
    const record = value as { plannedRunId?: unknown; measurements?: unknown };
    if (typeof record.plannedRunId === 'string' && record.plannedRunId.trim()) return true;
    return Array.isArray(record.measurements) && record.measurements.some(linked);
  };
  return listMeasurements(id).some(linked) ||
    collectionHistory(id).some(event => linked(event.before) || linked(event.after));
}


export function retireSpecimen(id: string, measurementId: string, expected: string,
  status: Disposition['status'], reason: string, actor: string) {
  assertUnlocked(id);
  if (methodFamilyForValidation(id) !== 'physical-destructive' || !dispositions.includes(status)
      || !reason.trim() || !actor.trim()) throw new Error('Confira perfil, situação, responsável e motivo.');
  const current = listMeasurements(id);
  const m = current.find(item => item.id === measurementId);
  if (!m || !expected.trim() || m.specimen?.trim() !== expected.trim() || m.value !== null)
    throw new Error('Selecione um corpo salvo sem resultado e confira sua identificação.');
  checkConsumption(collectionHistory(id), current, [m], true);
  const item: Disposition = { key: executionKey(m), specimen: expected.trim(), status,
    order: m.runOrder, equipment: m.equipment };
  transaction(() => {
    invalidateDerivedResults(id, actor, 'Baixa de corpo de prova');
    logAudit(id, 'specimen', 'retire', actor, m, item, reason.trim());
    registerDeviations(id, actor, 'retire', [{ key: item.key, kind: 'disposition', field: 'specimen',
      from: item.specimen, to: item.status, equipment: item.equipment, reason: reason.trim() }]);
  });
}

function reviewConsumption(id: string, next: Measurement[], reasons: string | Reasons = '') {
  const family = methodFamilyForValidation(id);
  if (family !== 'physical-destructive' && family !== 'physical-nondestructive')
    return { changes: [], deviations: [] };
  const history = collectionHistory(id);
  const current = listMeasurements(id);
  const swaps = family === 'physical-destructive' ? checkConsumption(history, current, next) : [];
  const factors = factorChanges(history, current, next).filter(d =>
    d.field !== 'specimen' || !swaps.some(swap => swap.key === d.key));
  const affected = new Set([...swaps, ...factors].map(d => d.key));
  function reasonFor(key: string) {
    const reason = typeof reasons === 'string' ? (affected.size === 1 ? reasons : '') : reasons[key];
    if (!reason?.trim()) throw new Error('Justifique a alteração da execução ' + key + ' antes de salvar.');
    return reason.trim();
  }
  return {
    changes: swaps.map(d => ({ ...d, reason: reasonFor(d.key) })),
    deviations: factors.map(d => ({ ...d, reason: reasonFor(d.key) })),
  };
}

function registerDeviations(id: string, actor: string, source: DeviationRecord['source'], changes: DeviationChange[]) {
  if (!changes.length) return;
  const validation = getValidation(id);
  if (!validation) throw new Error('Validação não encontrada.');
  const design = getDesign(id);
  for (const change of changes) {
    const record: DeviationRecord = { ...change, schema: 'PE08-DEV/1', id: uid('dev'), study: id,
      version: validation.version, designId: design?.id ?? null, planHash: design ? planFingerprint(design) : null,
      source, scientificApproval: false };
    logAudit(id, 'experimental_deviation', 'register', actor, null, record, change.reason ?? '');
  }
}

function collectionDeviations(id: string, next: Measurement[], reviewed: ReturnType<typeof reviewConsumption>,
  removed: Measurement[] = [], removalReasons: string | Reasons = ''): DeviationChange[] {
  const family = methodFamilyForValidation(id);
  if (family !== 'physical-destructive' && family !== 'physical-nondestructive') return [];
  const changes: DeviationChange[] = [
    ...reviewed.changes.map(d => ({ key: d.key, kind: 'replacement' as const, field: 'specimen',
      from: d.from, to: d.to, equipment: d.equipment, reason: d.reason })),
    ...reviewed.deviations.map(d => ({ ...d, kind: 'factor' as const })),
  ];
  for (const m of removed) {
    if (!m.plannedRunId && !Number.isFinite(m.value)) continue;
    const key = executionKey(m);
    const reason = typeof removalReasons === 'string' ? removalReasons : removalReasons[key];
    changes.push({ key, kind: 'removal', field: 'execution', from: m, to: null,
      equipment: m.equipment, reason: reason?.trim() || null });
  }
  // Primeiro registro: não transforma códigos de fatores biunívocos em desvios.
  // A diferença de corpo ou ordem deve constar no histórico, ainda que sem motivo informado.
  const known = new Set<string>();
  for (const event of collectionHistory(id)) {
    if (event.entity === 'measurement' && event.after) known.add(executionKey(event.after as Measurement));
    else if (event.entity === 'measurements') {
      (event.after as { measurements?: Measurement[] } | null)?.measurements?.forEach(m => known.add(executionKey(m)));
    }
  }
  for (const m of listMeasurements(id)) known.add(executionKey(m));
  const plan = new Map(getDesign(id)?.plan.runs.map(r => [r.plannedRunId, r]));
  for (const m of next) {
    const key = executionKey(m);
    const expected = m.plannedRunId && plan.get(m.plannedRunId);
    if (!expected || known.has(key)) continue;
    for (const field of ['runOrder', 'specimen'] as const) {
      if (field === 'specimen' && (family !== 'physical-destructive' || !m.specimen?.trim())) continue;
      if (m[field] === expected[field]) continue;
      changes.push({ key, kind: 'planned_mismatch', field, from: expected[field], to: m[field],
        equipment: m.equipment, reason: null });
    }
  }
  return changes;
}

/** Review append-only, with declared (not authenticated) identity, no data correction or scientific approval. */
export function reviewExperimentalDeviation(id: string, deviationId: string, outcome: ReviewOutcome,
  rationale: string, reviewer: string) {
  assertUnlocked(id);
  const validation = getValidation(id);
  const record = experimentalDeviations(listAudit(id)).find(d => d.id === deviationId);
  const actor = reviewer.trim();
  if (!validation || !record || record.version > validation.version || record.status === 'documented' ||
      !['documented', 'escalated'].includes(outcome) || !rationale.trim() || !actor ||
      actor.toLowerCase() === 'sistema' || actor.toLowerCase() === record.author.trim().toLowerCase()) {
    throw new Error('Selecione um desvio pendente, revisor diferente do autor e fundamento da revisão.');
  }
  transaction(() => {
    const review: DeviationReview = { schema: 'PE08-REVIEW/1', deviationId, version: validation.version,
      outcome, rationale: rationale.trim(), scientificApproval: false };
    invalidateDerivedResults(id, actor, 'Revisão documental de desvio experimental');
    logAudit(id, 'experimental_deviation', 'review', actor, { status: record.status }, review, review.rationale);
  });
}

export function replaceMeasurements(
  validationId: string,
  measurements: Measurement[],
  actor = 'sistema',
  reason = '',
  source?: ImportSource,
  justification: string | Reasons = '',
): Measurement[] {
  assertUnlocked(validationId);
  const before = listMeasurements(validationId);
  const normalized = measurements.map((measurement) => ({
    ...normalizeMeasurement(measurement),
    validationId,
  }));
  const retained = new Set(normalized.map(m => m.id));
  if (source && (
    source.study !== validationId || source.version !== getValidation(validationId)?.version ||
    !/^[0-9a-f]{64}$/.test(source.sha256) || source.accepted < 1 ||
    source.accepted !== source.links.length || source.accepted + source.pending !== source.total ||
    new Set(source.links.map(link => link.measurementId)).size !== source.accepted ||
    new Set(source.links.map(link => link.line)).size !== source.accepted ||
    !source.links.some(link => retained.has(link.measurementId))
  )) throw new Error('Origem da importação inconsistente. Revise o arquivo ou limpe a tabela.');
  const previousLinks = new Map(before.map(m => [m.id, m.plannedRunId]));
  for (const row of normalized) {
    const previous = previousLinks.get(row.id);
    if (previous && previous !== row.plannedRunId) {
      throw new Error('A identidade da execução vinculada não pode ser alterada.');
    }
  }
  assertCollection(validationId, normalized);
  const reviewed = reviewConsumption(validationId, normalized, justification);
  const { changes, deviations } = reviewed;
  const retainedKeys = new Set(normalized.map(executionKey));
  const formal = collectionDeviations(validationId, normalized, reviewed,
    before.filter(m => !retainedKeys.has(executionKey(m))), justification);
  const design = getDesign(validationId);
  const plan = design?.plan;
  const balance = plan?.physicalSchedule ? physicalBalance(plan.runs, normalized) : null;
  transaction(() => {
    run('DELETE FROM measurements WHERE validation_id = ?', [validationId]);
    for (const m of normalized) {
      run(
        `INSERT INTO measurements (id, validation_id, run_order, level, analyst, day, equipment, lot, sample, part_id, specimen, destructive, condition_json, ref_value, ref_uncertainty, category, replicate, value, reference_value, text_value, notes, manufacturer, planned_run_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          m.id,
          validationId,
          m.runOrder,
          m.level,
          m.analyst,
          m.day,
          m.equipment,
          m.lot,
          m.sample,
          m.partId,
          m.specimen,
          m.destructive ? 1 : 0,
          conditionToJson(m.condition),
          m.refValue,
          m.refUncertainty,
          m.category,
          m.replicate,
          m.value,
          m.referenceValue ?? null,
          m.textValue,
          m.notes,
          m.manufacturer,
          m.plannedRunId ?? null,
        ],
      );
    }
    invalidateDerivedResults(
      validationId,
      actor,
      'Medições substituídas após assinatura do relatório',
    );
    logAudit(
      validationId,
      'measurements',
      'replace',
      actor,
      { count: before.length, measurements: before },
      {
        count: normalized.length,
        ...(balance ? { physicalBalance: balance, reconciliation: {
          schema: 'PE08-1', study: validationId, version: getValidation(validationId)?.version,
          designId: design?.id, planHash: design && planFingerprint(design),
          reviewStatus: 'not_reviewed', scientificApproval: false,
        } } : {}),
        ...(changes.length ? { replacements: changes, justification: typeof justification === 'string' ? justification.trim() : '' } : {}),
        ...(deviations.length ? { deviations } : {}),
        measurements: normalized,
        ...(source ? { importSource: {
          ...source,
          retained: source.links.filter(link => retained.has(link.measurementId)).length,
        } } : {}),
      },
      reason,
    );
    registerDeviations(validationId, actor, 'replace', formal);
  });
  return listMeasurements(validationId);
}

export function addMeasurement(measurement: Measurement, actor = 'sistema', justification: string | Reasons = ''): Measurement {
  const validation = getValidation(measurement.validationId);
  if (validation?.locked) throw new Error('Validação bloqueada.');
  const next = normalizeMeasurement(measurement);
  assertCollection(next.validationId, [...listMeasurements(next.validationId), next]);
  const formal = collectionDeviations(next.validationId, [next], reviewConsumption(next.validationId, [next], justification));
  transaction(() => {
    run(
      `INSERT INTO measurements (id, validation_id, run_order, level, analyst, day, equipment, lot, sample, part_id, specimen, destructive, condition_json, ref_value, ref_uncertainty, category, replicate, value, reference_value, text_value, notes, manufacturer, planned_run_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        next.id,
        next.validationId,
        next.runOrder,
        next.level,
        next.analyst,
        next.day,
        next.equipment,
        next.lot,
        next.sample,
        next.partId,
        next.specimen,
        next.destructive ? 1 : 0,
        conditionToJson(next.condition),
        next.refValue,
        next.refUncertainty,
        next.category,
        next.replicate,
        next.value,
        next.referenceValue ?? null,
        next.textValue,
        next.notes,
        next.manufacturer,
        next.plannedRunId ?? null,
      ],
    );
    invalidateDerivedResults(
      measurement.validationId,
      actor,
      'Medições alteradas após assinatura do relatório',
    );
    logAudit(measurement.validationId, 'measurement', 'create', actor, null, next);
    registerDeviations(next.validationId, actor, 'create', formal);
  });
  return next;
}

export function updateMeasurement(measurement: Measurement, actor = 'sistema', justification: string | Reasons = ''): Measurement {
  assertUnlocked(measurement.validationId);
  const before = row('SELECT * FROM measurements WHERE id = ?', [measurement.id]);
  const next = normalizeMeasurement(measurement);
  if (!before || before.validation_id !== next.validationId) throw new Error('Medição não encontrada nesta validação.');
  if (before.planned_run_id && before.planned_run_id !== next.plannedRunId) {
    throw new Error('A identidade da execução vinculada não pode ser alterada.');
  }
  assertCollection(next.validationId, [...listMeasurements(next.validationId).filter((m) => m.id !== next.id), next]);
  const formal = collectionDeviations(next.validationId, [next], reviewConsumption(next.validationId, [next], justification));
  transaction(() => {
    run(
      `UPDATE measurements SET run_order=?, level=?, analyst=?, day=?, equipment=?, lot=?, sample=?, part_id=?, specimen=?, destructive=?, condition_json=?, ref_value=?, ref_uncertainty=?, category=?, replicate=?, value=?, reference_value=?, text_value=?, notes=?, manufacturer=?, planned_run_id=?
       WHERE id=?`,
      [
        next.runOrder,
        next.level,
        next.analyst,
        next.day,
        next.equipment,
        next.lot,
        next.sample,
        next.partId,
        next.specimen,
        next.destructive ? 1 : 0,
        conditionToJson(next.condition),
        next.refValue,
        next.refUncertainty,
        next.category,
        next.replicate,
        next.value,
        next.referenceValue ?? null,
        next.textValue,
        next.notes,
        next.manufacturer,
        next.plannedRunId ?? null,
        next.id,
      ],
    );
    invalidateDerivedResults(
      measurement.validationId,
      actor,
      'Medições alteradas após assinatura do relatório',
    );
    logAudit(
      measurement.validationId,
      'measurement',
      'update',
      actor,
      before ? mapMeasurement(before) : null,
      next,
    );
    registerDeviations(next.validationId, actor, 'update', formal);
  });
  return next;
}

export function deleteMeasurement(measurement: Measurement, actor = 'sistema', reason = '') {
  assertUnlocked(measurement.validationId);
  const persisted = row('SELECT * FROM measurements WHERE id = ? AND validation_id = ?', [measurement.id, measurement.validationId]);
  if (!persisted) throw new Error('Medição não encontrada nesta validação.');
  const actual = mapMeasurement(persisted);
  const formal = collectionDeviations(measurement.validationId, [], { changes: [], deviations: [] }, [actual], reason);
  transaction(() => {
    run('DELETE FROM measurements WHERE id = ? AND validation_id = ?', [actual.id, actual.validationId]);
    invalidateDerivedResults(
      measurement.validationId,
      actor,
      'Medições alteradas após assinatura do relatório',
    );
    logAudit(actual.validationId, 'measurement', 'delete', actor, actual, null, reason);
    registerDeviations(actual.validationId, actor, 'delete', formal);
  });
}

// ── Análises ───────────────────────────────────────────────────────────────

export function listAnalyses(validationId: string): AnalysisRecord[] {
  return rows('SELECT * FROM analyses WHERE validation_id = ? ORDER BY created_at DESC', [
    validationId,
  ]).map(mapAnalysis);
}

function insertFrozenAnalysis(record: Omit<AnalysisRecord, 'id' | 'createdAt'>): AnalysisRecord {
  assertUnlocked(record.validationId);
  const full: AnalysisRecord = { ...record, id: uid('an'), createdAt: nowIso() };
  run(
    `INSERT INTO analyses (id, validation_id, parameter_key, kind, input_hash, results_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      full.id,
      full.validationId,
      full.parameterKey,
      full.kind,
      full.inputHash,
      JSON.stringify(full.results),
      full.createdAt,
    ],
  );
  return full;
}

/**
 * Confere o snapshot exibido no início da transação e recalcula exclusivamente
 * a partir das entradas correntes. Nenhum resultado ou hash por parâmetro é
 * recebido da interface. A troca e a auditoria são atômicas no SQLite.
 */
export function freezeAnalyses(validationId: string, expectedSnapshotHash: string, actor = 'sistema'): AnalysisRecord[] {
  return transaction(() => {
    assertUnlocked(validationId);
    const bundle = getBundle(validationId);
    if (!bundle) throw new Error('Validação não encontrada.');
    const currentHash = analysisSnapshotHash(bundle);
    if (currentHash !== expectedSnapshotHash) {
      throw new Error('Entradas da análise alteradas. Recarregue o estudo antes de congelar.');
    }
    const candidates = buildFrozenRecords(bundle, currentHash);
    const previous = bundle.analyses;
    invalidateDerivedResults(validationId, actor, 'Novo congelamento dos resultados');
    const saved = candidates.map(insertFrozenAnalysis);
    logAudit(validationId, 'analyses', 'freeze', actor, previous, {
      schema: 'VM-AN-FREEZE/3', study: validationId, version: bundle.validation.version,
      snapshotHash: currentHash, scientificApproval: false, records: saved,
    }, 'Congelamento a partir das entradas atuais');
    return saved;
  });
}

function clearAnalyses(validationId: string) {
  assertUnlocked(validationId);
  run('DELETE FROM analyses WHERE validation_id = ?', [validationId]);
}

// ── Incerteza ──────────────────────────────────────────────────────────────

export function listUncertainty(validationId: string): UncertaintyItem[] {
  return rows('SELECT * FROM uncertainty_items WHERE validation_id = ? ORDER BY source', [
    validationId,
  ]).map(mapUncertainty);
}

export function replaceUncertainty(
  validationId: string,
  items: UncertaintyItem[],
  actor = 'sistema',
): UncertaintyItem[] {
  assertUnlocked(validationId);
  for (const item of items) {
    if (item.validationId !== validationId) throw new Error('Evidência pertence a outro estudo');
    if (item.evidence !== undefined) parseUncertaintyEvidence(JSON.stringify(item.evidence));
  }
  const before = listUncertainty(validationId);
  transaction(() => {
    run('DELETE FROM uncertainty_items WHERE validation_id = ?', [validationId]);
    for (const item of items) {
      run(
        `INSERT INTO uncertainty_items (id, validation_id, source, type, distribution, value, divisor, sensitivity, std_uncertainty, dof, notes, evidence_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          validationId,
          item.source,
          item.type,
          item.distribution,
          item.value,
          item.divisor,
          item.sensitivity,
          item.stdUncertainty,
          item.dof,
          item.notes,
          item.evidence ? JSON.stringify(item.evidence) : null,
        ],
      );
    }
    invalidateDerivedResults(
      validationId,
      actor,
      'Orçamento de incerteza alterado após assinatura do relatório',
    );
    logAudit(validationId, 'uncertainty', 'replace', actor, before, items);
  });
  return listUncertainty(validationId);
}

// ── Relatórios ─────────────────────────────────────────────────────────────

export function listReports(validationId: string): ReportRecord[] {
  return rows('SELECT * FROM reports WHERE validation_id = ? ORDER BY version DESC', [
    validationId,
  ]).map(mapReport);
}

export function getLatestReport(validationId: string): ReportRecord | null {
  const r = row('SELECT * FROM reports WHERE validation_id = ? ORDER BY version DESC LIMIT 1', [
    validationId,
  ]);
  return r ? mapReport(r) : null;
}

export function saveReport(report: ReportRecord, actor = 'sistema'): ReportRecord {
  assertUnlocked(report.validationId);
  const validation = getValidation(report.validationId);
  if (!validation || report.version !== validation.version) {
    throw new Error('Relatório de versão anterior ou de outro estudo não pode ser alterado.');
  }
  const existing = row('SELECT * FROM reports WHERE id = ?', [report.id]);
  if (existing && (existing.validation_id !== report.validationId || Number(existing.version) !== report.version)) {
    throw new Error('A identidade do relatório já pertence a outro estudo ou versão.');
  }
  assertReportAnalysisBinding(getBundle(report.validationId), report);
  run(
    `INSERT INTO reports (id, validation_id, version, status, content_json, elaborated_by, reviewed_by, approved_by, elaborated_at, reviewed_at, approved_at, locked, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       status=excluded.status, content_json=excluded.content_json,
       elaborated_by=excluded.elaborated_by, reviewed_by=excluded.reviewed_by,
       approved_by=excluded.approved_by, elaborated_at=excluded.elaborated_at,
       reviewed_at=excluded.reviewed_at, approved_at=excluded.approved_at,
       locked=excluded.locked, updated_at=excluded.updated_at`,
    [
      report.id,
      report.validationId,
      report.version,
      report.status,
      JSON.stringify(report.content),
      report.elaboratedBy,
      report.reviewedBy,
      report.approvedBy,
      report.elaboratedAt,
      report.reviewedAt,
      report.approvedAt,
      report.locked ? 1 : 0,
      report.createdAt,
      report.updatedAt,
    ],
  );
  logAudit(
    report.validationId,
    'report',
    existing ? 'update' : 'create',
    actor,
    existing ? mapReport(existing) : null,
    report,
  );
  return report;
}

export function signReport(
  validationId: string,
  role: 'elaboration' | 'review' | 'approval',
  name: string,
  roleTitle?: string,
  meaning?: string,
  actor = 'sistema',
): ReportRecord | null {
  assertUnlocked(validationId);
  const version = getValidation(validationId)?.version;
  const report = listReports(validationId).find(item => item.version === version);
  if (!report) return null;
  const timestamp = nowIso();
  const next: ReportRecord = { ...report, updatedAt: timestamp };
  if (role === 'elaboration') {
    next.elaboratedBy = name;
    next.elaboratedAt = timestamp;
    next.status = 'draft';
  } else if (role === 'review') {
    next.reviewedBy = name;
    next.reviewedAt = timestamp;
    next.status = 'in_review';
  } else {
    next.approvedBy = name;
    next.approvedAt = timestamp;
    next.status = 'approved';
  }

  // Gera o digest criptográfico da assinatura vinculando ao auditHash do relatório
  const signatureDigest = sha256Sync(
    `${report.content.auditHash || validationId}|${role}|${name}|${roleTitle || ''}|${meaning || ''}|${timestamp}`,
  );

  next.content = {
    ...next.content,
    signatures: next.content.signatures?.map((s) =>
      s.role === role
        ? {
            ...s,
            name,
            roleTitle: roleTitle || undefined,
            meaning: meaning || undefined,
            signatureDigest,
            date: timestamp,
            signed: true,
          }
        : s,
    ) ?? [],
  };
  return saveReport(next, actor);
}

// ── Versões, aprovação e auditoria ─────────────────────────────────────────

export function listVersions(validationId: string): ValidationVersion[] {
  return rows('SELECT * FROM validation_versions WHERE validation_id = ? ORDER BY version DESC', [
    validationId,
  ]).map(mapVersion);
}

export function createVersionSnapshot(
  validationId: string,
  reason: string,
  actor = 'sistema',
): ValidationVersion {
  const bundle = getBundle(validationId);
  if (!bundle) throw new Error('Validação não encontrada.');
  const version: ValidationVersion = {
    id: uid('ver'),
    validationId,
    version: bundle.validation.version,
    // Evita encadear snapshots dentro de snapshots (crescimento exponencial).
    // As versões anteriores continuam disponíveis individualmente na auditoria.
    snapshot: JSON.stringify({
      validation: bundle.validation,
      method: bundle.method,
      parameters: bundle.parameters,
      design: bundle.design,
      measurements: bundle.measurements,
      analyses: bundle.analyses,
      uncertainty: bundle.uncertainty,
      report: bundle.report,
      audit: bundle.audit,
      versions: bundle.versions.map(({ snapshot: _snapshot, ...metadata }) => metadata),
    }),
    reason,
    createdBy: actor,
    createdAt: nowIso(),
  };
  run(
    `INSERT INTO validation_versions (id, validation_id, version, snapshot_json, reason, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [version.id, validationId, version.version, version.snapshot, reason, actor, version.createdAt],
  );
  return version;
}

export function approveValidation(
  validationId: string,
  actor?: string,
  reason = 'Aprovação da validação',
): Validation {
  const validation = getValidation(validationId);
  if (!validation) throw new Error('Validação não encontrada.');
  if (validation.locked) return validation;
  const declared = getDeclaredActor();
  const effectiveActor = actor && actor !== 'sistema' ? actor.trim() : (declared || actor?.trim() || '');
  if (!effectiveActor) {
    throw new Error(
      'Identificação declarada do usuário (nome/matrícula) é obrigatória antes de aprovar ou assinar validações.',
    );
  }
  const rawReport = row(
    'SELECT * FROM reports WHERE validation_id = ? AND version = ? ORDER BY version DESC LIMIT 1',
    [validationId, validation.version],
  );
  if (!rawReport) {
    throw new Error('Gere o relatório da versão atual antes de aprovar a validação.');
  }
  const report = mapReport(rawReport);
  const signedRoles = new Set(
    (report.content.signatures ?? []).filter((signature) => signature.signed).map((signature) => signature.role),
  );
  const requiredRoles = ['elaboration', 'review', 'approval'] as const;
  if (!requiredRoles.every((role) => signedRoles.has(role))) {
    throw new Error('Todas as assinaturas (elaboração, revisão e aprovação) são obrigatórias.');
  }
  const timestamp = nowIso();
  let approved: Validation | null = null;
  transaction(() => {
    // Congela o relatório antes de bloquear a validação (saveReport rejeita
    // escrita em processo bloqueado).
    saveReport(
      {
        ...report,
        status: 'approved',
        locked: true,
        updatedAt: timestamp,
      },
      effectiveActor,
    );
    run(
      `UPDATE validations SET status='approved', approved_at=?, locked=1, updated_at=? WHERE id=?`,
      [timestamp, timestamp, validationId],
    );
    approved = getValidation(validationId)!;
    logAudit(validationId, 'validation', 'approve', effectiveActor, validation, approved, reason);
    // O snapshot é criado por último para refletir o estado aprovado e congelado.
    createVersionSnapshot(validationId, reason, effectiveActor);
  });
  return approved!;
}

export function newVersion(
  validationId: string,
  reason: string,
  actor = 'sistema',
): Validation {
  const validation = getValidation(validationId);
  if (!validation) throw new Error('Validação não encontrada.');
  if (!reason.trim()) throw new Error('Informe a justificativa da nova versão.');
  return transaction(() => {
    // Preserve inclusive os resultados congelados da versão anterior antes da
    // transição. O histórico e as assinaturas antigas permanecem intocados.
    createVersionSnapshot(validationId, reason, actor);
    const frozen = listAnalyses(validationId);
    const timestamp = nowIso();
    run(
      `UPDATE validations SET status='in_progress', version=?, locked=0, approved_at=NULL, current_step=0, updated_at=? WHERE id=?`,
      [validation.version + 1, timestamp, validationId],
    );
    const next = getValidation(validationId)!;
    if (frozen.length) {
      logAudit(validationId, 'analyses', 'invalidate', actor, frozen, null,
        'Nova versão: resultados anteriores preservados no snapshot; recongelamento requerido');
      clearAnalyses(validationId);
    }
    logAudit(validationId, 'validation', 'new_version', actor, validation, next, reason);
    return next;
  });
}

export function listAudit(validationId: string): AuditLog[] {
  return rows('SELECT * FROM audit_logs WHERE validation_id = ? ORDER BY timestamp DESC, rowid DESC', [
    validationId,
  ]).map(mapAudit);
}

/**
 * Valida a integridade da trilha de auditoria de uma validação (detecção de alteração acidental).
 */
export function verifyValidationAuditTrail(validationId: string): AuditVerificationResult {
  const auditRows = rows<StoredAuditRow>(
    'SELECT * FROM audit_logs WHERE validation_id = ? ORDER BY timestamp ASC, rowid ASC',
    [validationId],
  );
  return verifyAuditChain(auditRows);
}

/**
 * Exporta o manifesto com o hash âncora da trilha de auditoria para custódia externa.
 */
export function exportValidationAuditAnchor(validationId: string): AuditAnchorManifest {
  const auditRows = rows<StoredAuditRow>(
    'SELECT * FROM audit_logs WHERE validation_id = ? ORDER BY timestamp ASC, rowid ASC',
    [validationId],
  );
  return exportAuditAnchor(auditRows);
}

/**
 * Verifica a integridade da trilha de auditoria e compara com o hash âncora externo fornecido.
 */
export function verifyValidationAuditWithAnchor(
  validationId: string,
  anchor: string | AuditAnchorManifest,
): AuditAnchorVerificationResult {
  const auditRows = rows<StoredAuditRow>(
    'SELECT * FROM audit_logs WHERE validation_id = ? ORDER BY timestamp ASC, rowid ASC',
    [validationId],
  );
  return verifyAuditChainWithAnchor(auditRows, anchor);
}

// ── Configurações ──────────────────────────────────────────────────────────

export function loadSettings(): AppSettings {
  const r = row('SELECT value_json FROM settings WHERE key = ?', ['app']);
  return { ...DEFAULT_SETTINGS, ...json<Partial<AppSettings>>(r?.value_json, {}) };
}

export function saveSettings(settings: AppSettings, actor = 'sistema') {
  const before = loadSettings();
  run(
    `INSERT INTO settings (key, value_json) VALUES ('app', ?)
     ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json`,
    [JSON.stringify(settings)],
  );
  logAudit('global', 'settings', 'update', actor, before, settings);
}

/**
 * Registra o timestamp da exportação de backup nas configurações locais.
 */
export function recordBackupExport(exportedAt = nowIso(), actor = 'sistema'): AppSettings {
  const current = loadSettings();
  const updated: AppSettings = {
    ...current,
    lastBackupExportedAt: exportedAt,
  };
  saveSettings(updated, actor);
  return updated;
}

/**
 * Retorna o timestamp da modificação mais recente no banco (via audit_logs), se houver.
 */
export function getLastDataModifiedAt(): string | null {
  try {
    const r = row<{ last_mod: string | null }>(
      'SELECT MAX(timestamp) AS last_mod FROM audit_logs',
    );
    return r?.last_mod ?? null;
  } catch {
    return null;
  }
}

// ── Bundle ─────────────────────────────────────────────────────────────────

export function getBundle(validationId: string): ValidationBundle | null {
  const validation = getValidation(validationId);
  if (!validation) return null;
  const method = getMethod(validation.methodId);
  if (!method) return null;
  // Um relatório de versão anterior permanece arquivado no snapshot, mas não
  // representa a versão corrente enquanto uma nova versão está em edição.
  const report =
    listReports(validationId).find((item) => item.version === validation.version) ?? null;
  return {
    validation,
    method,
    parameters: listParameters(validationId),
    design: getDesign(validationId),
    measurements: listMeasurements(validationId),
    analyses: listAnalyses(validationId),
    uncertainty: listUncertainty(validationId),
    report,
    versions: listVersions(validationId),
    audit: listAudit(validationId),
  };
}

export function getValidationSummaries(): Array<{
  validation: Validation;
  method: Method;
  parameterCount: number;
  measurementCount: number;
  progress: number;
}> {
  const validations = listValidations();
  return validations.map((validation) => {
    const method = getMethod(validation.methodId);
    const parameters = listParameters(validation.id);
    const measurementCount =
      row<{ n: number }>('SELECT COUNT(*) AS n FROM measurements WHERE validation_id = ?', [
        validation.id,
      ])?.n ?? 0;
    return {
      validation,
      method: method ?? {
        id: '',
        code: '',
        name: 'Método removido',
        type: 'other',
        family: 'analytical',
        unit: '',
        rangeMin: null,
        rangeMax: null,
        lsl: null,
        usl: null,
        resolution: null,
        measurand: '',
        toleranceUnit: '',
        equipment: '',
        referenceNorm: '',
        validationType: 'full',
        description: '',
        criteria: [],
        createdAt: '',
        updatedAt: '',
      },
      parameterCount: parameters.filter((p) => p.selected).length,
      measurementCount: num(measurementCount),
      progress: Math.min(100, Math.round((validation.currentStep / 6) * 100)),
    };
  });
}

export async function exportSqlite(): Promise<Uint8Array> {
  return criticalDatabase.readConfirmed(() => exportDatabase());
}


// PE-05: snapshots operacionais independentes do delineamento oficial.
export function saveResourceScenario(validationId: string, studyVersion: number, designId: string, input: import('./types').DesignInput, assumptions: import('../stats/resourceSimulation').ResourceAssumptions) {
  return transaction(() => {
    const validation = getValidation(validationId);
    if (!validation || validation.version !== studyVersion) throw new Error('Estudo ou versão desatualizada.');
    assertUnlocked(validationId);
    const design = getDesign(validationId);
    if (!design || design.id !== designId || !design.plan.physicalSchedule) throw new Error('Planejamento físico oficial não encontrado.');
    const actor = getDeclaredActor();
    if (!actor.trim()) throw new Error('Identifique o responsável antes de salvar.');
    if (!isPhysicalDesign(input) || (input.designType === 'nested_destructive') !== design.plan.physicalSchedule.destructive) throw new Error('Natureza do cenário incompatível.');
    const issue = physicalInputIssue(input);
    if (issue) throw new Error(issue);
    const result = simulateResources(physicalSchedule(input), assumptions);
    const payload = {schema:'PE05-snapshot-1', input, baseline:design.plan.physicalSchedule, baselineHash:sha256Sync(JSON.stringify(design)), result, scientificApproval:false};
    const record = {id:uid('res'),validationId,studyVersion,designId,createdAt:nowIso(),actor,payload};
    run('INSERT INTO resource_scenarios (id,validation_id,study_version,design_id,payload_json,created_at,actor) VALUES (?,?,?,?,?,?,?)',[record.id,validationId,studyVersion,designId,JSON.stringify(payload),record.createdAt,actor]);
    logAudit(validationId,'resource_scenario','create',actor,undefined,record,'Simulação operacional independente');
    return record;
  });
}
export function listResourceScenarios(validationId: string) {
  const validation = getValidation(validationId);
  const design = getDesign(validationId);
  const hash = design ? sha256Sync(JSON.stringify(design)) : null;
  return rows('SELECT * FROM resource_scenarios WHERE validation_id=? ORDER BY created_at DESC, id DESC',[validationId]).map(r => {
    const payload = json<{baselineHash?:string} | null>(r.payload_json,null);
    return {id:str(r.id),validationId,studyVersion:num(r.study_version),designId:str(r.design_id),createdAt:str(r.created_at),actor:str(r.actor),payload,stale:!validation || !design || num(r.study_version)!==validation.version || str(r.design_id)!==design.id || !payload || payload.baselineHash!==hash};
  });
}
export function getResourceScenario(validationId:string,id:string) {
  return listResourceScenarios(validationId).find(s=>s.id===id) ?? null;
}
