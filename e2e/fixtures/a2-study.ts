import { analysisBindingForBundle, analysisSnapshotHash } from '../../src/lib/analysisSnapshot';
import { freezeAnalyses, getBundle } from '../../src/lib/repository';
import { DEFAULT_REPORT_CONFIG, type Method, type Measurement, type ReportRecord } from '../../src/lib/types';
export function makeMethod(id: string): Method {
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

export function makeMeasurement(validationId: string, id: string, runOrder: number): Measurement {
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

export function makeDraftReport(validationId: string, version: number): ReportRecord {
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


export function freezeCurrent(validationId: string) {
  return freezeAnalyses(validationId, analysisSnapshotHash(getBundle(validationId)!), 'Ana');
}
