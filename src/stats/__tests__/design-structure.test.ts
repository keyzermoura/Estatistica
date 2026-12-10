import { describe, expect, it } from 'vitest';
import { diagnoseDesignStructure } from '../designStructure';
import type { Measurement } from '../../lib/types';
import type { ParameterDef } from '../../profiles/types';
import type { AnalysisContext } from '../analysis-types';
import {
  dimensionalRepeatabilityAnalysis,
  dimensionalReproducibilityAnalysis,
  needleMixedAnovaStudy,
  dimensionalNestedDayStudy,
} from '../parameters/dimensional';

function createMockMeasurement(
  id: string,
  partId: string,
  analyst: string,
  day: string,
  replicate: number,
  value = 10.0,
): Measurement {
  return {
    id,
    validationId: 'val-test',
    runOrder: 1,
    level: '1',
    analyst,
    day,
    equipment: 'Paquimetro',
    lot: 'L1',
    sample: 'S1',
    partId,
    replicate,
    value,
    textValue: String(value),
    notes: '',
  };
}

describe('Diagnóstico de Estrutura do Delineamento Amostral (Etapa D1)', () => {
  it('(a) identifica delineamento cruzado balanceado (3 analistas × 6 peças × 3 réplicas)', () => {
    const measurements: Measurement[] = [];
    let count = 0;
    const analysts = ['Op-A', 'Op-B', 'Op-C'];
    const parts = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];

    for (const part of parts) {
      for (const op of analysts) {
        for (let r = 1; r <= 3; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }

    expect(measurements).toHaveLength(54); // 6 * 3 * 3 = 54

    const diagnosis = diagnoseDesignStructure(measurements);

    expect(diagnosis.classification).toBe('crossed_balanced');
    expect(diagnosis.suggestedModel).toBe('gage_rr_crossed');
    expect(diagnosis.isBalanced).toBe(true);
    expect(diagnosis.canRunCrossedGageRR).toBe(true);
    expect(diagnosis.canRunNestedAnova).toBe(false);
    expect(diagnosis.partsCount).toBe(6);
    expect(diagnosis.analystsCount).toBe(3);
    expect(diagnosis.partAnalystIncidence.emptyCells).toBe(0);
    expect(diagnosis.partAnalystIncidence.minReplicates).toBe(3);
    expect(diagnosis.partAnalystIncidence.maxReplicates).toBe(3);
    expect(diagnosis.partAnalystIncidence.isConnected).toBe(true);
    expect(diagnosis.warnings).toHaveLength(0);
  });

  it('(b) identifica cruzado desbalanceado com células faltantes mas conectado', () => {
    const measurements: Measurement[] = [];
    let count = 0;
    const analysts = ['Op-A', 'Op-B', 'Op-C'];
    const parts = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];

    for (const part of parts) {
      for (const op of analysts) {
        // Omite 2 células específicas: (P1, Op-A) e (P4, Op-C)
        if ((part === 'P1' && op === 'Op-A') || (part === 'P4' && op === 'Op-C')) {
          continue;
        }
        for (let r = 1; r <= 3; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }

    const diagnosis = diagnoseDesignStructure(measurements);

    expect(diagnosis.classification).toBe('crossed_unbalanced');
    expect(diagnosis.suggestedModel).toBe('unbalanced_gage_rr_type3_reml');
    expect(diagnosis.isBalanced).toBe(false);
    expect(diagnosis.canRunCrossedGageRR).toBe(true);
    expect(diagnosis.partAnalystIncidence.emptyCells).toBe(2);
    expect(diagnosis.partAnalystIncidence.isConnected).toBe(true);
    expect(diagnosis.warnings.some((w) => w.includes('desbalanceado'))).toBe(true);
  });

  it('(c) identifica estudo aninhado Dia > Peça (24 peças distintas, 12 por dia, 2 dias)', () => {
    const measurements: Measurement[] = [];
    let count = 0;
    const days = ['Dia-1', 'Dia-2'];

    // 12 peças no Dia-1, 12 peças distintas no Dia-2
    for (let i = 1; i <= 24; i++) {
      const day = i <= 12 ? 'Dia-1' : 'Dia-2';
      const part = `Fio-${i}`;
      for (let r = 1; r <= 3; r++) {
        count++;
        measurements.push(createMockMeasurement(`m-${count}`, part, 'Op-1', day, r));
      }
    }

    expect(measurements).toHaveLength(72); // 24 * 3 = 72

    const diagnosis = diagnoseDesignStructure(measurements);

    expect(diagnosis.classification).toBe('nested');
    expect(diagnosis.suggestedModel).toBe('nested_anova_3level');
    expect(diagnosis.partsCount).toBe(24);
    expect(diagnosis.daysCount).toBe(2);
    expect(diagnosis.singleDayPartsCount).toBe(24);
    expect(diagnosis.nestedHierarchy).toBeDefined();
    expect(diagnosis.nestedHierarchy!.nestedFactor).toBe('part');
    expect(diagnosis.nestedHierarchy!.parentFactor).toBe('day');
    expect(diagnosis.canRunCrossedGageRR).toBe(false);
    expect(diagnosis.canRunNestedAnova).toBe(true);
    expect(diagnosis.warnings.some((w) => w.includes('Dia > Peça'))).toBe(true);
    expect(diagnosis.recommendation).toContain('ANOVA aninhada (Dia > Peça > Réplica)');
  });

  it('(d) identifica delineamento desconectado (ilhas isoladas sem ligação)', () => {
    const measurements: Measurement[] = [];
    let count = 0;

    // Ilha 1: Peças 1, 2, 3 medidas APENAS por Op-A e Op-B
    for (const part of ['P1', 'P2', 'P3']) {
      for (const op of ['Op-A', 'Op-B']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }

    // Ilha 2: Peças 4, 5, 6 medidas APENAS por Op-C e Op-D
    for (const part of ['P4', 'P5', 'P6']) {
      for (const op of ['Op-C', 'Op-D']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }

    const diagnosis = diagnoseDesignStructure(measurements);

    expect(diagnosis.classification).toBe('disconnected');
    expect(diagnosis.partAnalystIncidence.isConnected).toBe(false);
    expect(diagnosis.partAnalystIncidence.connectedComponents.length).toBeGreaterThan(1);
    expect(diagnosis.canRunCrossedGageRR).toBe(false);
    expect(diagnosis.warnings.some((w) => w.includes('desconectado'))).toBe(true);
  });

  it('(e) identifica delineamento parcialmente cruzado (algumas peças com 1 analista, outras com vários)', () => {
    const measurements: Measurement[] = [];
    let count = 0;

    // P1 e P2 medidas por Op-A e Op-B
    for (const part of ['P1', 'P2']) {
      for (const op of ['Op-A', 'Op-B']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }

    // P3 medida apenas por Op-A (peça exclusiva)
    for (let r = 1; r <= 2; r++) {
      count++;
      measurements.push(createMockMeasurement(`m-${count}`, 'P3', 'Op-A', 'Dia-1', r));
    }

    const diagnosis = diagnoseDesignStructure(measurements);

    expect(diagnosis.classification).toBe('partially_crossed');
    expect(diagnosis.canRunCrossedGageRR).toBe(false);
    expect(diagnosis.singleAnalystPartsCount).toBe(1);
    expect(diagnosis.partsCount).toBe(3);
    expect(diagnosis.warnings.some((w) => w.includes('parcialmente cruzado'))).toBe(true);
  });

  it('identifica dados insuficientes para análise de repetibilidade e reprodutibilidade', () => {
    const measurements = [
      createMockMeasurement('m-1', 'P1', 'Op-A', 'Dia-1', 1),
      createMockMeasurement('m-2', 'P1', 'Op-A', 'Dia-1', 2),
    ];

    const diagnosis = diagnoseDesignStructure(measurements);

    expect(diagnosis.classification).toBe('insufficient_data');
    expect(diagnosis.suggestedModel).toBe('insufficient_data');
    expect(diagnosis.canRunCrossedGageRR).toBe(false);
    expect(diagnosis.canRunNestedAnova).toBe(false);
  });
});


describe('Regressão AN-05 D01/D02 — independência entre Analista e Equipamento', () => {
  function createFactorFixture(): Measurement[] {
    const rows: Measurement[] = [];
    let index = 0;
    for (const part of ['P-01', 'P-02']) {
      for (const analyst of ['A-01', 'A-02']) {
        for (let replicate = 1; replicate <= 2; replicate += 1) {
          index += 1;
          rows.push(createMockMeasurement(
            `factor-${index}`,
            part,
            analyst,
            'D-01',
            replicate,
            10 + index / 100,
          ));
        }
      }
    }
    return rows;
  }

  it('D01: rejeita diagnóstico direto quando Analista está ausente, mesmo com Equipamento informado', () => {
    const malformed = createFactorFixture();
    malformed[0] = { ...malformed[0], analyst: '' };

    expect(() => diagnoseDesignStructure(malformed)).toThrow(/Analista obrigatório/);
  });

  it('D01/D02: alterar somente Equipamento não altera o diagnóstico fatorial', () => {
    const original = createFactorFixture();
    const changedEquipment = original.map((measurement, index) => ({
      ...measurement,
      equipment: index % 2 === 0 ? 'EQ-ALTERNADO-1' : 'EQ-ALTERNADO-2',
    }));

    expect(diagnoseDesignStructure(changedEquipment)).toEqual(
      diagnoseDesignStructure(original),
    );
  });

  it('D01: mantém Analistas distintos mesmo quando compartilham o mesmo Equipamento', () => {
    const rows = createFactorFixture().map((measurement) => ({
      ...measurement,
      equipment: 'EQ-COMPARTILHADO',
    }));

    expect(diagnoseDesignStructure(rows).analystsCount).toBe(2);
  });

  it('D01/D02: não fragmenta um Analista em níveis por usar Equipamentos diferentes', () => {
    const rows = createFactorFixture().map((measurement, index) => ({
      ...measurement,
      analyst: 'A-UNICO',
      equipment: index % 2 === 0 ? 'EQ-01' : 'EQ-02',
    }));

    expect(diagnoseDesignStructure(rows).analystsCount).toBe(1);
  });
});

function createMockContext(
  measurements: Measurement[],
  options: AnalysisContext['options'] = {},
): AnalysisContext {
  return {
    all: measurements,
    used: measurements,
    values: measurements.map((m) => m.value!).filter(Number.isFinite),
    options,
    uniqueLevels: [],
    regressionPoints: [],
    regression: null,
    iso5725: null,
    uncertaintyItems: [],
    observedMean: 10.0,
    attributeData: null,
    attributeStudy: null,
    attributeError: null,
  };
}

describe('Bloqueio de Gage R&R Cruzado sob Delineamento Aninhado / Desconexo (Etapa D2)', () => {
  const mockRepParameter: ParameterDef = {
    key: 'repeatability',
    label: 'Repetibilidade',
    shortDescription: 'Repetibilidade dimensional',
    reference: 'AIAG MSA (2010)',
    metrics: [
      { key: 'sigma_rep', label: 'σ_rep', unit: 'mm' },
      { key: 'ev_pct', label: '%EV', unit: '%' },
    ],
  };

  it('bloqueia Gage R&R cruzado quando dados possuem estrutura aninhada Dia > Peça e retorna not_evaluated com diagnóstico', () => {
    // 24 peças distintas: 12 no Dia 1 (Op-A e Op-B), 12 no Dia 2 (Op-A e Op-B), 2 réplicas
    const measurements: Measurement[] = [];
    let count = 0;
    for (let i = 1; i <= 24; i++) {
      const day = i <= 12 ? 'Dia-1' : 'Dia-2';
      const part = `P-${i}`;
      for (const op of ['Op-A', 'Op-B']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, day, r, 10.0 + (i % 3) * 0.1 + r * 0.01));
        }
      }
    }

    const context = createMockContext(measurements, {
      lsl: 9.0,
      usl: 11.0,
      unit: 'mm',
    });

    const res = dimensionalRepeatabilityAnalysis({
      parameter: mockRepParameter,
      criteria: [],
      context,
    });

    expect(res.verdict).toBe('not_evaluated');
    expect(res.summary).toContain('incompatível com Gage R&R cruzado (nested)');
    expect(res.summary).toContain('ANOVA aninhada (Dia > Peça > Réplica)');
    expect(res.warnings.length).toBeGreaterThan(0);
    expect(res.tables.some((t) => t.title.includes('Diagnóstico de Estrutura do Delineamento Amostral'))).toBe(true);
    const diag = res.results?.diagnosis as { classification: string } | undefined;
    expect(diag?.classification).toBe('nested');
  });

  it('bloqueia Gage R&R cruzado quando dados formam rede desconectada (ilhas isoladas)', () => {
    const measurements: Measurement[] = [];
    let count = 0;

    // Ilha 1: Peças 1, 2 por Op-A, Op-B
    for (const part of ['P1', 'P2']) {
      for (const op of ['Op-A', 'Op-B']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }
    // Ilha 2: Peças 3, 4 por Op-C, Op-D
    for (const part of ['P3', 'P4']) {
      for (const op of ['Op-C', 'Op-D']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, 'Dia-1', r));
        }
      }
    }

    const context = createMockContext(measurements, { unit: 'mm' });

    const res = dimensionalRepeatabilityAnalysis({
      parameter: mockRepParameter,
      criteria: [],
      context,
    });

    expect(res.verdict).toBe('not_evaluated');
    expect(res.summary).toContain('incompatível com Gage R&R cruzado (disconnected)');
    const diag = res.results?.diagnosis as { classification: string } | undefined;
    expect(diag?.classification).toBe('disconnected');
    expect(res.tables.some((t) => t.title.includes('Diagnóstico de Estrutura'))).toBe(true);
  });

  it('permite override quando forceCrossedModel for verdadeiro, emitindo aviso de risco metrológico', () => {
    // 24 peças em 2 dias (estrutura aninhada Dia > Peça), mas com forceCrossedModel: true
    const measurements: Measurement[] = [];
    let count = 0;
    for (let i = 1; i <= 6; i++) {
      const day = i <= 3 ? 'Dia-1' : 'Dia-2';
      const part = `P-${i}`;
      for (const op of ['Op-A', 'Op-B']) {
        for (let r = 1; r <= 2; r++) {
          count++;
          measurements.push(createMockMeasurement(`m-${count}`, part, op, day, r, 10.0 + r * 0.05));
        }
      }
    }

    const context = createMockContext(measurements, {
      forceCrossedModel: true,
      unit: 'mm',
    });

    const res = dimensionalRepeatabilityAnalysis({
      parameter: mockRepParameter,
      criteria: [],
      context,
    });

    // Como forceCrossedModel está ativo, não deve ter sido bloqueado por estrutura
    expect(res.results?.study).toBe('gage_rr');
    expect(res.warnings.some((w) => w.includes('AVISO DE RISCO METROLÓGICO'))).toBe(true);
  });
});




describe('Gate analítico AN-05 — Analista obrigatório em todas as rotas dimensionais', () => {
  const mockParameter: ParameterDef = {
    key: 'repeatability',
    label: 'Repetibilidade',
    shortDescription: 'Repetibilidade dimensional',
    reference: 'AIAG MSA (2010)',
    metrics: [
      { key: 'sigma_rep', label: 'σ_rep', unit: 'mm' },
      { key: 'ev_pct', label: '%EV', unit: '%' },
    ],
  };

  function contextWithMissingAnalyst(): AnalysisContext {
    const measurements: Measurement[] = [];
    let index = 0;
    for (const part of ['P-01', 'P-02']) {
      for (const analyst of ['A-01', 'A-02']) {
        for (let replicate = 1; replicate <= 2; replicate += 1) {
          index += 1;
          measurements.push(
            createMockMeasurement(`gate-${index}`, part, analyst, 'D-01', replicate),
          );
        }
      }
    }
    measurements[0] = { ...measurements[0], analyst: '', equipment: 'EQ-01' };
    return createMockContext(measurements, { unit: 'mm', lsl: 9, usl: 11 });
  }

  it('bloqueia a entrada pública de repetibilidade antes de qualquer adaptador estatístico', () => {
    const result = dimensionalRepeatabilityAnalysis({
      parameter: mockParameter,
      criteria: [],
      context: contextWithMissingAnalyst(),
    });
    expect(result.verdict).toBe('not_evaluated');
    expect(result.summary).toMatch(/Analista obrigatório.*Equipamento não substitui Analista/);
  });

  it('bloqueia a entrada pública de reprodutibilidade com a mesma regra', () => {
    const result = dimensionalReproducibilityAnalysis({
      parameter: { ...mockParameter, key: 'reproducibility', label: 'Reprodutibilidade' },
      criteria: [],
      context: contextWithMissingAnalyst(),
    });
    expect(result.verdict).toBe('not_evaluated');
    expect(result.summary).toMatch(/Analista obrigatório.*Equipamento não substitui Analista/);
  });

  it('bloqueia chamada direta ao adaptador de ANOVA mista sem inferir Analista pelo Equipamento', () => {
    const result = needleMixedAnovaStudy(contextWithMissingAnalyst());
    expect(result).toEqual({
      error: expect.stringMatching(/Analista obrigatório.*Equipamento não substitui Analista/),
    });
  });

  it('bloqueia chamada direta ao adaptador aninhado com retorno explícito, sem diagnóstico fabricado', () => {
    const context = contextWithMissingAnalyst();
    context.options.studyModel = 'nested_day';
    const result = dimensionalNestedDayStudy(context, []);
    expect(result).toEqual({
      error: expect.stringMatching(/Analista obrigatório.*Equipamento não substitui Analista/),
    });
  });
});

describe('AN-05 D01/D02 — complementação da matriz de aceitação', () => {
  const parameter: ParameterDef = {
    key: 'repeatability',
    label: 'Repetibilidade',
    shortDescription: 'Repetibilidade dimensional',
    reference: 'AIAG MSA (2010)',
    metrics: [
      { key: 'sigma_rep', label: 'σ_rep', unit: 'mm' },
      { key: 'ev_pct', label: '%EV', unit: '%' },
    ],
  };

  function fixture(): Measurement[] {
    const rows: Measurement[] = [];
    let index = 0;
    for (const part of ['P-01', 'P-02']) {
      for (const analyst of ['A-01', 'A-02']) {
        index += 1;
        rows.push(createMockMeasurement(
          `acceptance-${index}`, part, analyst, 'D-01', 1, 10 + index / 100,
        ));
      }
    }
    return rows;
  }

  it('D02-01: mantém Analista quando Equipamento está ausente', () => {
    const rows = fixture().map((measurement) => ({
      ...measurement,
      equipment: '',
    }));
    const diagnosis = diagnoseDesignStructure(rows);
    expect(diagnosis.analystsCount).toBe(2);
    expect(diagnosis.partsCount).toBe(2);
  });

  it('D02-04: mesmo Equipamento em peças distintas não funde as unidades experimentais', () => {
    const rows = fixture().map((measurement) => ({
      ...measurement,
      equipment: 'EQ-COMPARTILHADO',
    }));
    const diagnosis = diagnoseDesignStructure(rows);
    expect(diagnosis.partsCount).toBe(2);
    expect(diagnosis.analystsCount).toBe(2);
  });

  it.each([null, undefined])('D01-03: bloqueia Analista runtime %s mesmo com Equipamento preenchido', (analyst) => {
    const rows = fixture();
    rows[0] = {
      ...rows[0],
      analyst: analyst as unknown as string,
      equipment: 'EQ-01',
    };
    expect(() => diagnoseDesignStructure(rows)).toThrow(/Analista obrigatório.*Equipamento não substitui Analista/);
    const context = createMockContext(rows, { unit: 'mm', lsl: 9, usl: 11 });
    expect(needleMixedAnovaStudy(context)).toEqual({
      error: expect.stringMatching(/Analista obrigatório.*Equipamento não substitui Analista/),
    });
    const result = dimensionalRepeatabilityAnalysis({
      parameter,
      criteria: [],
      context,
    });
    expect(result.verdict).toBe('not_evaluated');
    expect(result.summary).toMatch(/Analista obrigatório.*Equipamento não substitui Analista/);
  });
});

describe('AN-05 D03 — identidade persistente no diagnóstico', () => {
  it('usa partRecordId para distinguir peças mesmo quando o rótulo textual coincide', () => {
    const rows = [
      createMockMeasurement('id-1-a', 'P-SHARED', 'A-01', 'D-01', 1, 10.01),
      createMockMeasurement('id-1-b', 'P-SHARED', 'A-02', 'D-01', 1, 10.02),
      createMockMeasurement('id-2-a', 'P-SHARED', 'A-01', 'D-01', 1, 10.03),
      createMockMeasurement('id-2-b', 'P-SHARED', 'A-02', 'D-01', 1, 10.04),
    ].map((row, index) => ({
      ...row,
      partRecordId: index < 2 ? 'part-record-001' : 'part-record-002',
    }));

    const diagnosis = diagnoseDesignStructure(rows);
    expect(diagnosis.partsCount).toBe(2);
    expect(diagnosis.partCoverage.map((part) => part.partKey)).toEqual([
      'record:part-record-001',
      'record:part-record-002',
    ]);
  });

  it('mantém a identidade e a incidência invariantes à reordenação das observações', () => {
    const rows = [
      createMockMeasurement('order-1', 'P-01', 'A-01', 'D-01', 1, 10.01),
      createMockMeasurement('order-2', 'P-01', 'A-02', 'D-02', 2, 10.02),
      createMockMeasurement('order-3', 'P-02', 'A-01', 'D-01', 1, 10.03),
      createMockMeasurement('order-4', 'P-02', 'A-02', 'D-02', 2, 10.04),
    ].map((row, index) => ({
      ...row,
      partRecordId: index < 2 ? 'part-record-001' : 'part-record-002',
    }));

    const forward = diagnoseDesignStructure(rows);
    const reversed = diagnoseDesignStructure([...rows].reverse());
    expect(reversed.partsCount).toBe(forward.partsCount);
    expect(reversed.partCoverage.map((part) => part.partKey)).toEqual(
      forward.partCoverage.map((part) => part.partKey),
    );
    expect(reversed.partAnalystIncidence.cellCounts).toEqual(
      forward.partAnalystIncidence.cellCounts,
    );
    expect(reversed.partDayIncidence?.cellCounts).toEqual(
      forward.partDayIncidence?.cellCounts,
    );
  });

  it('rejeita um mesmo ID persistente associado a códigos divergentes', () => {
    const rows = [
      createMockMeasurement('label-1', 'P-01', 'A-01', 'D-01', 1),
      createMockMeasurement('label-2', 'P-02', 'A-02', 'D-01', 1),
    ].map((row) => ({ ...row, partRecordId: 'same-record' }));

    expect(() => diagnoseDesignStructure(rows)).toThrow(
      /Identidade de peça inconsistente/,
    );
  });
});

describe('AN-05 D04 — transporte da réplica explícita', () => {
  function mixedFixture(): Measurement[] {
    const rows: Measurement[] = [];
    let runOrder = 0;
    for (const manufacturer of ['M-01', 'M-02']) {
      for (const part of ['P-01', 'P-02']) {
        for (const analyst of ['A-01', 'A-02']) {
          for (const day of ['D-01', 'D-02']) {
            for (const replicate of [1, 2]) {
              runOrder += 1;
              rows.push({
                ...createMockMeasurement(
                  `mixed-${runOrder}`, part, analyst, day, replicate,
                  10 + runOrder / 1000,
                ),
                manufacturer,
                partRecordId: `${manufacturer}-${part}`,
                runOrder,
              });
            }
          }
        }
      }
    }
    return rows;
  }

  it('rejeita réplica nula em vez de reconstruí-la pela ordem de entrada', () => {
    const rows = mixedFixture();
    rows[0] = { ...rows[0], replicate: null };
    const result = needleMixedAnovaStudy(createMockContext(rows));
    expect(result).toEqual({
      error: expect.stringMatching(/Réplica explícita inválida/),
    });
  });

  it('rejeita réplica duplicada na mesma célula experimental', () => {
    const rows = mixedFixture();
    rows[1] = { ...rows[1], replicate: rows[0].replicate };
    const result = needleMixedAnovaStudy(createMockContext(rows));
    expect(result).toEqual({
      error: expect.stringMatching(/Réplica duplicada/),
    });
  });

  it('mantém resultados invariantes à permutação quando IDs explícitos de réplica são preservados', () => {
    const rows = mixedFixture();
    const forward = needleMixedAnovaStudy(createMockContext(rows));
    const reversed = needleMixedAnovaStudy(createMockContext([...rows].reverse()));
    expect(forward).not.toBeNull();
    expect(reversed).not.toBeNull();
    expect(forward).not.toHaveProperty('error');
    expect(reversed).not.toHaveProperty('error');
    if (!forward || !reversed || 'error' in forward || 'error' in reversed) {
      throw new Error('A fixture balanceada deveria produzir as duas ANOVAs mistas.');
    }
    expect(reversed.components.map((component) => component.label)).toEqual(
      forward.components.map((component) => component.label),
    );
    reversed.components.forEach((component, index) => {
      expect(component.variance).toBeCloseTo(forward.components[index].variance, 12);
      expect(component.standardDeviation).toBeCloseTo(
        forward.components[index].standardDeviation,
        12,
      );
    });
  });
});

describe('AN-05 D03/D04 — adaptador nested Dia > Peça', () => {
  function nestedFixture(): Measurement[] {
    const rows: Measurement[] = [];
    let index = 0;
    for (const day of ['D-01', 'D-02']) {
      for (const part of ['P-01', 'P-02']) {
        for (const replicate of [2, 1]) {
          index += 1;
          rows.push({
            ...createMockMeasurement(
              `nested-${index}`, part, 'A-01', day, replicate,
              10 + index / 100,
            ),
            partRecordId: `${day}-${part}-record`,
            runOrder: index,
          });
        }
      }
    }
    return rows;
  }

  it('usa IDs persistentes para separar peças com rótulos iguais em dias distintos', () => {
    const rows = nestedFixture();
    const context = createMockContext(rows, { unit: 'mm', lsl: 9, usl: 11 });
    context.options.studyModel = 'nested_day';
    const outcome = dimensionalNestedDayStudy(context, []);
    expect(outcome).not.toBeNull();
    expect(outcome).not.toHaveProperty('error');
    if (!outcome || 'error' in outcome) {
      throw new Error('O estudo nested balanceado deveria ser calculado.');
    }
    expect(outcome.diagnosis.classification).toBe('nested');
    expect(outcome.measurements).toBe(8);
    expect(outcome.result.samplesPerOperator).toBe(2);
    expect(outcome.result.replicates).toBe(2);
    expect(outcome.result.n).toBe(8);
  });

  it('mantém o resultado nested invariável à ordem de entrada usando réplica explícita', () => {
    const rows = nestedFixture();
    const forwardContext = createMockContext(rows, { unit: 'mm', lsl: 9, usl: 11 });
    const reverseContext = createMockContext([...rows].reverse(), { unit: 'mm', lsl: 9, usl: 11 });
    forwardContext.options.studyModel = 'nested_day';
    reverseContext.options.studyModel = 'nested_day';
    const forward = dimensionalNestedDayStudy(forwardContext, []);
    const reversed = dimensionalNestedDayStudy(reverseContext, []);
    expect(forward).not.toBeNull();
    expect(reversed).not.toBeNull();
    expect(forward).not.toHaveProperty('error');
    expect(reversed).not.toHaveProperty('error');
    if (!forward || !reversed || 'error' in forward || 'error' in reversed) {
      throw new Error('As duas execuções nested deveriam ser válidas.');
    }
    expect(reversed.result.components.map((component) => component.label)).toEqual(
      forward.result.components.map((component) => component.label),
    );
    reversed.result.components.forEach((component, index) => {
      expect(component.variance).toBeCloseTo(forward.result.components[index].variance, 12);
    });
  });

  it('rejeita réplica ausente ou duplicada no nível Dia × Peça', () => {
    const missing = nestedFixture();
    missing[0] = { ...missing[0], replicate: null };
    const missingContext = createMockContext(missing);
    missingContext.options.studyModel = 'nested_day';
    expect(dimensionalNestedDayStudy(missingContext, [])).toMatchObject({
      error: expect.stringMatching(/Réplica explícita inválida/),
    });

    const duplicate = nestedFixture();
    duplicate[1] = { ...duplicate[1], replicate: duplicate[0].replicate };
    const duplicateContext = createMockContext(duplicate);
    duplicateContext.options.studyModel = 'nested_day';
    expect(dimensionalNestedDayStudy(duplicateContext, [])).toMatchObject({
      error: expect.stringMatching(/Réplica duplicada/),
    });
  });
  
  it('mantém IDs persistentes distintos no mesmo dia mesmo quando o rótulo partId coincide', () => {
    const rows = nestedFixture().map((row) => ({ ...row, partId: 'P-SHARED' }));
    const context = createMockContext(rows, { unit: 'mm', lsl: 9, usl: 11 });
    context.options.studyModel = 'nested_day';
    const outcome = dimensionalNestedDayStudy(context, []);
    expect(outcome).not.toBeNull();
    expect(outcome).not.toHaveProperty('error');
    if (!outcome || 'error' in outcome) {
      throw new Error('IDs persistentes distintos deveriam permanecer como peças distintas.');
    }
    expect(outcome.diagnosis.partsCount).toBe(4);
    expect(outcome.result.samplesPerOperator).toBe(2);
    expect(outcome.result.n).toBe(8);
  });

  it('rejeita lacuna na sequência explícita de réplica antes de montar a matriz nested', () => {
    const rows = nestedFixture();
    rows[0] = { ...rows[0], replicate: 3 };
    const context = createMockContext(rows, { unit: 'mm', lsl: 9, usl: 11 });
    context.options.studyModel = 'nested_day';
    expect(dimensionalNestedDayStudy(context, [])).toMatchObject({
      error: expect.stringMatching(/Sequência de réplicas incompleta/),
    });
  });
});
