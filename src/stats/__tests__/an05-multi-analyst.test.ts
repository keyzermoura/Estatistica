import { describe, expect, it } from 'vitest';
import type { Measurement } from '../../lib/types';
import type { AnalysisContext } from '../analysis-types';
import { diagnoseDesignStructure } from '../designStructure';
import { dimensionalNestedDayStudy } from '../parameters/dimensional';

function measurement(
  id: string,
  day: string,
  partId: string,
  analyst: string,
  replicate: number,
  value: number,
): Measurement {
  return {
    id,
    validationId: 'an05-multi-analyst',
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

function generateAn05Data(): Measurement[] {
  const rows: Measurement[] = [];
  const analysts = [
    { id: 'A1', effect: -0.04 },
    { id: 'A2', effect: 0 },
    { id: 'A3', effect: 0.04 },
  ];
  let sequence = 0;

  for (let dayIndex = 1; dayIndex <= 2; dayIndex++) {
    const day = `Dia-${dayIndex}`;
    const dayEffect = dayIndex === 1 ? -0.05 : 0.05;

    for (let partIndex = 1; partIndex <= 4; partIndex++) {
      const globalPart = (dayIndex - 1) * 4 + partIndex;
      const partId = `P${String(globalPart).padStart(2, '0')}`;
      const partEffect = (partIndex - 2.5) * 0.02;

      for (const analyst of analysts) {
        for (let replicate = 1; replicate <= 2; replicate++) {
          sequence++;
          const replicateEffect = replicate === 1 ? -0.01 : 0.01;
          const value =
            10 + dayEffect + partEffect + analyst.effect + replicateEffect;
          rows.push(
            measurement(
              `M${String(sequence).padStart(3, '0')}`,
              day,
              partId,
              analyst.id,
              replicate,
              value,
            ),
          );
        }
      }
    }
  }

  return rows;
}

function createContext(measurements: Measurement[]): AnalysisContext {
  return {
    all: measurements,
    used: measurements,
    values: measurements.map((item) => item.value!).filter(Number.isFinite),
    options: {
      studyModel: 'nested_day',
      lsl: 9,
      usl: 11,
      unit: 'mm',
    },
    uniqueLevels: [],
    regressionPoints: [],
    regression: null,
    iso5725: null,
    uncertaintyItems: [],
    observedMean: 10,
    attributeData: null,
    attributeStudy: null,
    attributeError: null,
  };
}



describe('AN-05 — validação do modelo Dia > Peça com múltiplos analistas', () => {
  it('AN05-T01: identifica três analistas por peça e não autoriza modelo que absorva analista na repetibilidade', () => {
    const data = generateAn05Data();
    expect(data).toHaveLength(48);

    const diagnosis = diagnoseDesignStructure(data);

    expect(diagnosis.partsCount).toBe(8);
    expect(diagnosis.daysCount).toBe(2);
    expect(diagnosis.analystsCount).toBe(3);
    expect(diagnosis.partCoverage).toHaveLength(8);
    expect(diagnosis.partCoverage.every((part) => part.analysts.length === 3)).toBe(true);
    expect(diagnosis.partAnalystIncidence.minReplicates).toBe(2);
    expect(diagnosis.partAnalystIncidence.maxReplicates).toBe(2);

    // Requisito metrológico: Dia > Peça > Réplica simples não é suficiente
    // quando cada peça é medida por vários analistas. O efeito de analista
    // precisa ser modelado separadamente ou o modelo deve ser bloqueado.
    expect(diagnosis.canRunNestedAnova).toBe(false);
    expect(diagnosis.warnings.some((warning) => /analista/i.test(warning))).toBe(true);
  });

  it('AN05-T03: estima repetibilidade sem incorporar o deslocamento sistemático entre analistas', () => {
    const data = generateAn05Data();
    const context = createContext(data);

    const study = dimensionalNestedDayStudy(context, []);

    expect(study).not.toBeNull();
    if (study === null) throw new Error('O adaptador não selecionou o modelo nested_day.');
    if ('error' in study) {
      throw new Error(`O adaptador bloqueou a execução AN05-T03: ${study.error}`);
    }

    expect(study.measurements).toBe(48);
    const repeatability = study.result.components.find(
      (component) => component.key === 'repeatability',
    );
    expect(repeatability).toBeDefined();

    // Dentro de cada analista, as duas repetições são -0,01 e +0,01 mm.
    // A variância residual amostral é 0,0002 mm² (MSE); sigma = sqrt(MSE).
    // Agrupar os seis valores por peça sem separar analistas produz
    // variância 0,0014 mm², contaminada pelo efeito A1/A2/A3.
    expect(repeatability!.standardDeviation).toBeCloseTo(Math.sqrt(0.0002), 6);
  });
});

type StructuralCase = 'C02' | 'C03' | 'C04' | 'C07';

function generateStructuralCase(caseId: StructuralCase): Measurement[] {
  const rows: Measurement[] = [];
  let sequence = 0;

  for (let dayIndex = 1; dayIndex <= 4; dayIndex++) {
    const day = `Dia-${dayIndex}`;
    for (let partIndex = 1; partIndex <= 4; partIndex++) {
      const partId = `D${dayIndex}-P${partIndex}`;
      for (let analystIndex = 1; analystIndex <= 4; analystIndex++) {
        const analyst = `A${analystIndex}`;

        if (caseId === 'C03' && dayIndex === 4 && analystIndex === 4) continue;
        if (
          caseId === 'C07' &&
          ((partIndex <= 2 && analystIndex > 2) ||
            (partIndex >= 3 && analystIndex <= 2))
        ) continue;

        for (let replicate = 1; replicate <= 3; replicate++) {
          if (
            caseId === 'C02' &&
            dayIndex === 1 && partIndex === 1 &&
            analystIndex === 1 && replicate === 1
          ) continue;
          if (
            caseId === 'C04' &&
            ((dayIndex === 1 && partIndex === 1 && analystIndex === 1 && replicate >= 2) ||
              (dayIndex === 2 && partIndex === 2 && analystIndex === 3 && replicate === 3))
          ) continue;

          sequence++;
          const value =
            10 + dayIndex * 0.03 + partIndex * 0.01 +
            analystIndex * 0.02 + replicate * 0.001;
          rows.push(
            measurement(
              `S${caseId}-${String(sequence).padStart(3, '0')}`,
              day,
              partId,
              analyst,
              replicate,
              value,
            ),
          );
        }
      }
    }
  }

  return rows;
}

describe('AN-05 — caracterização dos cenários estruturais C02–C04 e C07', () => {
  it('C02: uma observação ausente deve ser reconhecida como cruzado desbalanceado, não como aninhado simples', () => {
    const diagnosis = diagnoseDesignStructure(generateStructuralCase('C02'));
    expect(diagnosis.classification).toBe('crossed_unbalanced');
    expect(diagnosis.canRunNestedAnova).toBe(false);
    expect(diagnosis.partAnalystIncidence.emptyCells).toBe(0);
    expect(diagnosis.partAnalystIncidence.minReplicates).toBe(2);
    expect(diagnosis.partAnalystIncidence.maxReplicates).toBe(3);
  });

  it('C03: ausência de um analista em um dia deve preservar o diagnóstico de cruzamento incompleto', () => {
    const diagnosis = diagnoseDesignStructure(generateStructuralCase('C03'));
    expect(diagnosis.classification).toBe('crossed_unbalanced');
    expect(diagnosis.canRunNestedAnova).toBe(false);
    expect(diagnosis.partAnalystIncidence.emptyCells).toBeGreaterThan(0);
    expect(diagnosis.partAnalystIncidence.isConnected).toBe(true);
  });

  it('C04: repetições desiguais não devem ser classificadas como ANOVA aninhada simples', () => {
    const diagnosis = diagnoseDesignStructure(generateStructuralCase('C04'));
    expect(diagnosis.classification).toBe('crossed_unbalanced');
    expect(diagnosis.canRunNestedAnova).toBe(false);
    expect(diagnosis.partAnalystIncidence.minReplicates).toBe(1);
    expect(diagnosis.partAnalystIncidence.maxReplicates).toBe(3);
  });

  it('C07: desenho peça–analista desconectado deve ser bloqueado antes da regra Dia > Peça', () => {
    const diagnosis = diagnoseDesignStructure(generateStructuralCase('C07'));
    expect(diagnosis.classification).toBe('disconnected');
    expect(diagnosis.canRunNestedAnova).toBe(false);
    expect(diagnosis.partAnalystIncidence.isConnected).toBe(false);
    expect(diagnosis.partAnalystIncidence.connectedComponents).toHaveLength(2);
  });
});
