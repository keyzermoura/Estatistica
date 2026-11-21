import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { computeDofMetrics, evaluateDesignRisk } from '../designRisk';

describe('designRisk — Diagnóstico de Graus de Liberdade e Risco Amostral', () => {
  it('calcula métricas exatas de χ², fator k e erro relativo para ν = 2 e ν = 10', () => {
    const m2 = computeDofMetrics(2, 0.95);
    expect(m2.risk).toBe('critical');
    expect(m2.kFactor).toBeCloseTo(4.3027, 3);
    expect(m2.relativeSdErrorPct).toBeCloseTo(50.0, 1);
    expect(m2.sigmaLowerMult).toBeCloseTo(0.5206, 2);
    expect(m2.sigmaUpperMult).toBeCloseTo(6.284, 2);
    expect(m2.uncertaintyInflationPct!).toBeGreaterThan(115);

    const m10 = computeDofMetrics(10, 0.95);
    expect(m10.risk).toBe('adequate');
    expect(m10.kFactor).toBeCloseTo(2.2281, 3);
    expect(m10.relativeSdErrorPct).toBeCloseTo(22.36, 1);
    expect(m10.sigmaLowerMult).toBeCloseTo(0.6987, 2);
    expect(m10.sigmaUpperMult).toBeCloseTo(1.755, 2);
  });

  it('decompõe corretamente os GL e detecta gargalos em ensaio físico destrutivo (ANOVA aninhada)', () => {
    const assessment = evaluateDesignRisk(
      {
        ...DEFAULT_DESIGN_INPUT,
        designType: 'nested_destructive',
        nAnalysts: 2,
        nSamples: 2,
        nReplicates: 2,
        varianceRatio: 0.6,
      },
      'physical-destructive',
    );

    const rep = assessment.components.find((c) => c.id === 'repeatability');
    const ba = assessment.components.find((c) => c.id === 'samples_in_operator');
    const op = assessment.components.find((c) => c.id === 'operators');
    const eff = assessment.components.find((c) => c.id === 'effective_grr');

    // a=2, b=2, n=2 -> ν_E = 4, ν_B(A) = 2, ν_A = 1
    expect(rep?.dof).toBe(4);
    expect(ba?.dof).toBe(2);
    expect(op?.dof).toBe(1);
    expect(eff?.dof).toBeLessThan(6);
    expect(assessment.overallRisk).toBe('critical');
    expect(assessment.recommendations.some((r) => r.id === 'destr-samples')).toBe(true);
    expect(assessment.recommendations.some((r) => r.id === 'destr-fixed-op')).toBe(true);
    expect(assessment.recommendations.some((r) => r.id === 'use-monte-carlo')).toBe(true);
  });

  it('decompõe corretamente Gage R&R cruzado (dimensional) e alerta sobre gargalo de operadores e peças', () => {
    const assessment = evaluateDesignRisk(
      {
        ...DEFAULT_DESIGN_INPUT,
        designType: 'gage_rr',
        nSamples: 5, // abaixo de 10 peças AIAG
        nAnalysts: 3, // ν_A = 2 (inerente!)
        nReplicates: 2, // ν_E = 5*3*1 = 15
        varianceRatio: 0.5,
      },
      'dimensional',
    );

    const rep = assessment.components.find((c) => c.id === 'repeatability');
    const parts = assessment.components.find((c) => c.id === 'parts');
    const inter = assessment.components.find((c) => c.id === 'interaction');
    const op = assessment.components.find((c) => c.id === 'operators');

    expect(rep?.dof).toBe(15);
    expect(parts?.dof).toBe(4);
    expect(inter?.dof).toBe(8);
    expect(op?.dof).toBe(2);
    expect(assessment.overallRisk).toBe('critical'); // por ν_A = 2
    expect(assessment.recommendations.some((r) => r.id === 'grr-parts')).toBe(true);
    expect(assessment.recommendations.some((r) => r.id === 'grr-operators')).toBe(true);
  });

  it('sugere troca de mesmo custo (dias × réplicas) em delineamento cruzado desequilibrado', () => {
    const assessment = evaluateDesignRisk(
      {
        ...DEFAULT_DESIGN_INPUT,
        designType: 'crossed',
        nAnalysts: 2,
        nDays: 2,
        nReplicates: 6,
        levels: ['baixo', 'médio', 'alto'],
      },
      'analytical',
    );

    expect(assessment.recommendations.some((r) => r.id === 'tradeoff-days-reps')).toBe(true);
    const pooled = assessment.components.find((c) => c.id === 'repeatability_pooled');
    expect(pooled?.dof).toBe(3 * (2 * 2 * 1 * 5)); // 60
  });

  it('calcula precisão binomial (Clopper-Pearson) para estudo de atributo', () => {
    const small = evaluateDesignRisk(
      {
        ...DEFAULT_DESIGN_INPUT,
        designType: 'attribute_agreement',
        nSamples: 10,
        nAnalysts: 2,
        nReplicates: 2,
        nBorderlineSamples: 0,
      },
      'attribute',
    );

    expect(small.attributeRisk).not.toBeNull();
    expect(small.attributeRisk?.risk).toBe('critical');
    expect(small.attributeRisk!.ciHalfWidthPct).toBeGreaterThan(15);
    expect(small.recommendations.some((r) => r.id === 'attr-items')).toBe(true);
    expect(small.recommendations.some((r) => r.id === 'attr-borderline')).toBe(true);

    const large = evaluateDesignRisk(
      {
        ...DEFAULT_DESIGN_INPUT,
        designType: 'attribute_agreement',
        nSamples: 50,
        nAnalysts: 3,
        nReplicates: 3,
        nBorderlineSamples: 12,
      },
      'attribute',
    );
    expect(large.attributeRisk?.risk).toBe('robust');
  });
});
