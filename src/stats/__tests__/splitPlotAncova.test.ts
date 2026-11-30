import { describe, expect, it } from 'vitest';
import { analyzeAncova, analyzeSplitPlot, type SplitPlotObservation } from '../splitPlotAncova';

describe('analyzeSplitPlot — ANOVA de dois estratos (Cap. 8)', () => {
  it('separa corretamente Erro A (Parcela Principal) e Erro B (Subparcela) e evita falso positivo no Fator A', () => {
    // 3 blocos × 2 temperaturas (Fator A difícil, efeito verdadeiro = 0, mas alto ruído de parcela)
    // × 3 velocidades/pH (Fator B fácil, efeito real forte + baixo ruído de subparcela)
    const blockNoise: Record<string, number> = { B1: 0, B2: 1.0, B3: -1.0 };
    const wholePlotNoise: Record<string, number> = {
      'B1|T1': 2.2,
      'B1|T2': -2.0,
      'B2|T1': -1.8,
      'B2|T2': 2.1,
      'B3|T1': 1.5,
      'B3|T2': -1.4,
    };
    const subEffect: Record<string, number> = { V1: -2.0, V2: 0.0, V3: 2.0 };
    const obs: SplitPlotObservation[] = [];

    const blocks = ['B1', 'B2', 'B3'];
    const temps = ['T1', 'T2'];
    const speeds = ['V1', 'V2', 'V3'];

    const subNoises = [
      0.08, -0.06, 0.04, -0.05, 0.09, -0.04,
      -0.07, 0.05, -0.03, 0.06, -0.08, 0.03,
      0.05, -0.09, 0.07, -0.04, 0.06, -0.05,
    ];
    let idx = 0;
    for (const blk of blocks) {
      for (const t of temps) {
        for (const s of speeds) {
          const tinySubNoise = subNoises[idx++];
          obs.push({
            block: blk,
            wholePlot: t,
            subPlot: s,
            value: 50 + blockNoise[blk] + wholePlotNoise[`${blk}|${t}`] + subEffect[s] + tinySubNoise,
          });
        }
      }
    }

    const res = analyzeSplitPlot(obs, 0.05);
    expect(res).not.toBeNull();
    expect(res!.balanced).toBe(true);
    expect(res!.dfErrorA).toBe(2); // (3-1)*(2-1)
    expect(res!.dfErrorB).toBe(8); // 17 - 2 - 1 - 2 - 2 - 2
    // MS_EA deve ser muito maior que MS_EB
    expect(res!.msErrorA).toBeGreaterThan(res!.msErrorB * 10);
    // Fator A não deve ser significativo contra Erro A
    expect(res!.wholePlotP!).toBeGreaterThan(0.05);
    // Fator B deve ser altamente significativo contra Erro B
    expect(res!.subPlotP!).toBeLessThan(0.001);
    // Aviso de ν_EA <= 3 deve aparecer
    expect(res!.warnings.some((w) => w.includes('ν_EA = 2'))).toBe(true);
  });

  it('detecta efeito real tanto no Fator A quanto na interação A × B', () => {
    const obs: SplitPlotObservation[] = [];
    const blocks = ['D1', 'D2', 'D3', 'D4'];
    const aLevels = ['Baixa', 'Alta'];
    const bLevels = ['pH6', 'pH7', 'pH8'];
    for (let bi = 0; bi < blocks.length; bi++) {
      for (let ai = 0; ai < aLevels.length; ai++) {
        const wpNoise = ((bi * 2 + ai) % 2 === 0 ? 0.35 : -0.35) * (bi % 2 === 0 ? 1 : -0.7);
        for (let ki = 0; ki < bLevels.length; ki++) {
          const base = 100 + bi * 0.5 + ai * 8 + ki * 2 + (ai === 1 && ki === 2 ? 5 : 0);
          const noise = Math.sin(bi * 3.1 + ai * 1.7 + ki * 2.3) * 0.15;
          obs.push({
            block: blocks[bi],
            wholePlot: aLevels[ai],
            subPlot: bLevels[ki],
            value: base + wpNoise + noise,
          });
        }
      }
    }
    const res = analyzeSplitPlot(obs, 0.05);
    expect(res).not.toBeNull();
    expect(res!.dfErrorA).toBe(3);
    expect(res!.wholePlotP!).toBeLessThan(0.01);
    expect(res!.subPlotP!).toBeLessThan(0.001);
    expect(res!.interactionP!).toBeLessThan(0.001);
  });
});

describe('analyzeAncova — Análise de Covariância (Caps. 9–10)', () => {
  it('elimina ruído da covariável, reduz MS_E drasticamente e revela diferença ajustada entre grupos', () => {
    // 3 operadores com verdadeira diferença de média (+2,0 para Op2), mas contaminados por
    // temperatura ambiente (slope = +1.5 por °C)
    const data = [
      { group: 'Op1', x: 20, y: 100.0 + 1.5 * 20 + 0.1 },
      { group: 'Op1', x: 22, y: 100.0 + 1.5 * 22 - 0.1 },
      { group: 'Op1', x: 24, y: 100.0 + 1.5 * 24 + 0.05 },
      { group: 'Op1', x: 26, y: 100.0 + 1.5 * 26 - 0.05 },
      { group: 'Op2', x: 19, y: 102.0 + 1.5 * 19 - 0.08 },
      { group: 'Op2', x: 21, y: 102.0 + 1.5 * 21 + 0.08 },
      { group: 'Op2', x: 23, y: 102.0 + 1.5 * 23 - 0.04 },
      { group: 'Op2', x: 25, y: 102.0 + 1.5 * 25 + 0.04 },
      { group: 'Op3', x: 20, y: 100.2 + 1.5 * 20 + 0.06 },
      { group: 'Op3', x: 22, y: 100.2 + 1.5 * 22 - 0.06 },
      { group: 'Op3', x: 24, y: 100.2 + 1.5 * 24 + 0.03 },
      { group: 'Op3', x: 26, y: 100.2 + 1.5 * 26 - 0.03 },
    ];
    const res = analyzeAncova(data, 0.05);
    expect(res).not.toBeNull();
    expect(res!.commonSlope).toBeCloseTo(1.5, 2);
    expect(res!.homogeneityOfSlopes.homogeneous).toBe(true);
    expect(res!.mseReductionPct).toBeGreaterThan(95);
    // Grupo ajustado altamente significativo
    const groupRow = res!.rows.find((r) => r.source.startsWith('Grupo'));
    expect(groupRow?.p).toBeLessThan(0.0001);
    // LS-Means: Op2 deve ficar ~2.0 acima de Op1
    const op1 = res!.adjustedMeans.find((m) => m.group === 'Op1')!;
    const op2 = res!.adjustedMeans.find((m) => m.group === 'Op2')!;
    expect(op2.adjustedMeanY - op1.adjustedMeanY).toBeCloseTo(2.0, 1);
  });

  it('detecta violação do pressuposto de homogeneidade de inclinações (interação Grupo × X)', () => {
    const data = [
      // Grupo A: slope = +2.0
      { group: 'MetodoA', x: 10, y: 20.1 },
      { group: 'MetodoA', x: 15, y: 29.9 },
      { group: 'MetodoA', x: 20, y: 40.2 },
      { group: 'MetodoA', x: 25, y: 49.8 },
      // Grupo B: slope = -1.0
      { group: 'MetodoB', x: 10, y: 40.0 },
      { group: 'MetodoB', x: 15, y: 35.1 },
      { group: 'MetodoB', x: 20, y: 29.9 },
      { group: 'MetodoB', x: 25, y: 25.0 },
    ];
    const res = analyzeAncova(data, 0.05);
    expect(res).not.toBeNull();
    expect(res!.homogeneityOfSlopes.homogeneous).toBe(false);
    expect(res!.homogeneityOfSlopes.pValue!).toBeLessThan(0.001);
    expect(res!.warnings.some((w) => w.includes('inclinações paralelas violado'))).toBe(true);
  });
});
