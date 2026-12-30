import { canonicalAnalysisJson } from './analysisInputHash';
import { sha256Sync } from './auditChain';
import { experimentalDeviations } from './experimentalDeviations';
import { executionReview, planFingerprint } from './physicalReconciliation';
import type { AnalysisRecord, AnalysisBinding, ParamKey, ReportRecord, ValidationBundle } from './types';
import { getProfileForMethod } from '../profiles/index';
import { analyzeValidation, type ParameterAnalysis, type ValidationAnalysis } from '../stats/analysis';

/** Única configuração do motor usada pela tela e pelo congelamento no repositório. */
export function analyzeBundle(bundle: ValidationBundle) {
  const profile = getProfileForMethod(bundle.method);
  const toleranceProfile =
    profile.id === 'dimensional' ||
    profile.id === 'physical-destructive' ||
    profile.id === 'physical-nondestructive';
  return analyzeValidation(
    bundle.parameters,
    bundle.measurements,
    bundle.method.criteria,
    {
      alpha: bundle.design?.input.alpha ?? 0.05,
      confidence: bundle.design?.input.confidence ?? 0.95,
      margin: bundle.design?.input.margin,
      plans: bundle.design?.plan.parameterPlans,
      physicalSchedule: bundle.design?.plan.physicalSchedule,
      uncertaintyItems: bundle.uncertainty,
      rangeMin: bundle.method.rangeMin,
      rangeMax: bundle.method.rangeMax,
      profileId: profile.id,
      lsl: bundle.method.lsl,
      usl: bundle.method.usl,
      resolution: bundle.method.resolution,
      unit: bundle.method.unit,
      processVariation: bundle.validation.reportConfig.processVariation ?? null,
      includeMethodComparison: true,
      homogeneity:
        profile.id === 'physical-destructive'
          ? {
              enabled: bundle.validation.reportConfig.homogeneityCheck === true,
              justification:
                bundle.validation.reportConfig.homogeneityJustification ?? null,
            }
          : undefined,
      nestedModel:
        profile.id === 'physical-destructive'
          ? {
              poolNonSignificantSamples:
                bundle.validation.reportConfig.nestedPoolNonSignificant === true,
              operatorEffect:
                bundle.validation.reportConfig.nestedOperatorEffect ?? 'random',
              ciMethod:
                bundle.validation.reportConfig.nestedCiMethod ?? 'satterthwaite',
            }
          : undefined,
      conformity: toleranceProfile
        ? {
            rule: bundle.validation.reportConfig.conformityRule ?? 'guard_band',
            coverageFactor: 2,
            guardBandFactor: bundle.validation.reportConfig.guardBandFactor ?? 1,
            probabilityThreshold: bundle.validation.reportConfig.probabilityThreshold ?? 0.95,
            individualLsl: bundle.validation.reportConfig.individualLsl ?? null,
          }
        : undefined,
    },
  );
}

/** V3 vincula o conjunto de entradas à identidade e versão, não ao horário de navegação. */
export function analysisSnapshotHash(bundle: ValidationBundle): string {
  const deviations = experimentalDeviations(bundle.audit ?? []);
  return sha256Sync(canonicalAnalysisJson({
    schema: 'VM-AN-INPUT/3',
    ...(deviations.length ? { deviationRegister: deviations } : {}),
    study: bundle.validation.id,
    version: bundle.validation.version,
    reportContext: { title: bundle.validation.title, objective: bundle.validation.objective, scope: bundle.validation.scope,
      responsible: bundle.validation.responsible, reviewer: bundle.validation.reviewer, approver: bundle.validation.approver },
    method: bundle.method,
    parameters: bundle.parameters,
    design: bundle.design,
    measurements: bundle.measurements,
    uncertainty: bundle.uncertainty,
    reportConfig: bundle.validation.reportConfig,
  }));
}

export function parameterInputHash(snapshotHash: string, parameter: ParamKey | 'global'): string {
  return sha256Sync(canonicalAnalysisJson({ hashVersion: 3, snapshotHash, parameter }));
}

function parameterOutput(parameter: ParameterAnalysis): Record<string, unknown> {
  return {
    verdict: parameter.verdict,
    summary: parameter.summary,
    metrics: parameter.metrics,
    rawMetrics: parameter.rawMetrics,
    tables: parameter.tables,
    warnings: parameter.warnings,
    notes: parameter.notes,
    reference: parameter.reference,
    results: parameter.results,
  };
}

/** Compara os campos congelados com o recálculo; o horário não é uma métrica. */
export function assertFrozenOutputsMatch(bundle: ValidationBundle, analysis: ValidationAnalysis): void {
  if (analysisBindingForBundle(bundle).state !== 'frozen') return;
  for (const parameter of analysis.parameters) {
    const row = bundle.analyses.find(item => item.parameterKey === parameter.key);
    const expected = JSON.parse(JSON.stringify(parameterOutput(parameter))) as Record<string, unknown>;
    const actual = row && Object.fromEntries(Object.keys(expected).map(key => [key, row.results[key]]));
    if (!row || canonicalAnalysisJson(actual) !== canonicalAnalysisJson(expected)) {
      throw new Error('O recálculo diverge dos resultados congelados. Revise e recongele antes de gerar evidências.');
    }
  }
  if (analysis.parameters.length !== bundle.analyses.length) {
    throw new Error('Conjunto de resultados congelados divergente. Revise e recongele.');
  }
}

export function buildFrozenRecords(bundle: ValidationBundle, snapshotHash: string): Omit<AnalysisRecord, 'id' | 'createdAt'>[] {
  const design = bundle.design;
  const reconciliation = design?.plan.physicalSchedule ? executionReview(design.plan.runs, bundle.measurements) : null;
  if (reconciliation?.requiresReview) {
    throw new Error('Reconciliação experimental com pendências. Revise a coleta antes de congelar os resultados.');
  }
  const deviations = experimentalDeviations(bundle.audit ?? []);
  if (deviations.some(d => d.status !== 'documented'))
    throw new Error('Desvios experimentais pendentes ou escalados. Conclua a revisão documental antes de congelar.');
  const analysis = analyzeBundle(bundle);
  if (analysis.descriptiveOnly) throw new Error('Modelo restrito a descrição; congelamento inferencial indisponível.');
  if (!analysis.parameters.length) throw new Error('Selecione parâmetros antes de congelar os resultados.');
  const context = reconciliation && design ? {
    study: bundle.validation.id, version: bundle.validation.version, designId: design.id,
    planHash: planFingerprint(design), reconciliation, deviationRegister: deviations, scientificApproval: false,
  } : null;
  return analysis.parameters.map(parameter => {
    // Persistência JSON já normalizava saídas não finitas para null. O hash de
    // resultado cobre exatamente essa representação persistida (não o objeto em memória).
    const results = JSON.parse(JSON.stringify({
      inputHashVersion: 3,
      snapshotHash,
      study: bundle.validation.id,
      version: bundle.validation.version,
      scientificApproval: false,
      ...(context ? { experimentalContext: context } : {}),
      ...parameterOutput(parameter),
      generatedAt: analysis.generatedAt,
    })) as Record<string, unknown>;
    const resultHash = sha256Sync(canonicalAnalysisJson(results));
    return {
      validationId: bundle.validation.id,
      parameterKey: parameter.key,
      kind: 'auto',
      inputHash: parameterInputHash(snapshotHash, parameter.key),
      results: { ...results, resultHash },
    };
  });
}

/** A presença de linhas históricas não é prova de um congelamento V3 válido. */
export function analysisBindingForBundle(bundle: ValidationBundle): AnalysisBinding {
  const snapshotHash = analysisSnapshotHash(bundle);
  const records = bundle.analyses.map(record => {
    const { resultHash: _declaredHash, ...payload } = record.results;
    return { id: record.id, parameter: record.parameterKey, inputHash: record.inputHash,
      resultHash: sha256Sync(canonicalAnalysisJson(payload)) };
  }).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const selected = bundle.parameters.filter(p => p.selected).map(p => p.key);
  const sameSet = records.length === selected.length &&
    new Set(records.map(record => record.parameter)).size === selected.length &&
    selected.every(key => records.some(record => record.parameter === key));
  const verified = records.length > 0 && sameSet && bundle.analyses.every(record => {
    const current = records.find(item => item.id === record.id)!;
    return record.validationId === bundle.validation.id && record.kind === 'auto' &&
      record.results.inputHashVersion === 3 && record.results.snapshotHash === snapshotHash &&
      record.results.study === bundle.validation.id && record.results.version === bundle.validation.version &&
      record.results.scientificApproval === false && record.results.resultHash === current.resultHash &&
      record.inputHash === parameterInputHash(snapshotHash, record.parameterKey);
  });
  return {
    schema: 'VM-AN-BIND/1', study: bundle.validation.id, version: bundle.validation.version,
    snapshotHash, state: verified ? 'frozen' : records.length ? 'unverified' : 'preview',
    records, scientificApproval: false,
  };
}

export function assertReportAnalysisBinding(bundle: ValidationBundle | null, report: ReportRecord): void {
  if (!bundle || report.validationId !== bundle.validation.id || report.version !== bundle.validation.version ||
      !report.content.analysisBinding ||
      canonicalAnalysisJson(report.content.analysisBinding) !== canonicalAnalysisJson(analysisBindingForBundle(bundle))) {
    throw new Error('Relatório sem vínculo atual com as entradas e análises. Regenere a prévia antes de assinar ou exportar.');
  }
}

export function bindingLabel(binding: AnalysisBinding | undefined): string {
  if (!binding) return 'Histórico sem vínculo V3 verificável';
  if (binding.state === 'frozen') return 'Resultados congelados V3 vinculados (sem aceite científico)';
  if (binding.state === 'unverified') return 'Análises anteriores não verificadas; prévia recalculada';
  return 'Prévia recalculada, sem resultados congelados';
}
