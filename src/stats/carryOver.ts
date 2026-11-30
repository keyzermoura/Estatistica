/**
 * Diagnóstico de Efeito de Ordem de Execução (Deriva Temporal) e Arraste (Carry-Over).
 *
 * Inspirado no Cap. 12 (Crossover & Carry-Over Designs) do Penn State STAT 502 e em
 * boas práticas de validação de métodos analíticos/dimensionais (ISO/IEC 17025,
 * ICH Q2(R2), Eurachem).
 *
 * A partir da sequência real de execução (`runOrder`), calcula os resíduos centrados
 * por nível (`e_t = y_t - ȳ_nível`) e avalia:
 * 1. Deriva linear ao longo da ordem de execução (`e_t = γ_0 + γ_1 · order_t`);
 * 2. Efeito de arraste / memória da medição anterior (`e_t = β_0 + β_1 · y_{t-1}`);
 * 3. Autocorrelação lag-1 (`r_1`) e estatística de Durbin–Watson (`d`).
 */

import type { Measurement } from '../lib/types';
import { mean } from './descriptive';
import { tCdf } from './distributions';

export interface SimpleLinearTest {
  n: number;
  slope: number;
  intercept: number;
  r: number;
  r2: number;
  tStat: number;
  df: number;
  pValue: number;
  significant: boolean;
}

export interface CarryOverPoint {
  runOrder: number;
  level: string;
  value: number;
  residual: number;
  prevValue: number | null;
}

export interface OrderCarryOverDiagnostic {
  n: number;
  alpha: number;
  orderDrift: SimpleLinearTest | null;
  carryOver: (SimpleLinearTest & {
    meanResidualAfterHigh: number | null;
    meanResidualAfterLow: number | null;
    highLowDelta: number | null;
  }) | null;
  durbinWatson: number | null;
  lag1Autocorr: number | null;
  autocorrStatus: 'independent' | 'positive_autocorr' | 'negative_autocorr' | 'insufficient';
  status: 'ok' | 'warning';
  warnings: string[];
  summary: string;
  points: CarryOverPoint[];
  reference: string;
}

function fitSimpleLinear(xs: number[], ys: number[], alpha: number): SimpleLinearTest | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 4) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx <= 1e-15) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const df = n - 2;
  const sse = Math.max(0, syy - slope * sxy);
  const mse = sse / df;
  const seSlope = Math.sqrt(mse / sxx);
  const r = syy > 1e-15 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))) : 0;
  const r2 = r * r;
  const tStat = seSlope > 1e-15 ? slope / seSlope : Math.abs(slope) > 1e-12 ? Math.sign(slope) * 1e6 : 0;
  const pValue =
    Math.abs(tStat) >= 1e5 ? 0 : Math.max(0, Math.min(1, 2 * (1 - tCdf(Math.abs(tStat), df))));

  return {
    n,
    slope,
    intercept,
    r,
    r2,
    tStat,
    df,
    pValue,
    significant: pValue < alpha,
  };
}

/**
 * Avalia efeito de ordem de execução (deriva), efeito de arraste (carry-over) e
 * independência sequencial (Durbin–Watson / autocorrelação lag-1).
 */
export function analyzeOrderAndCarryOver(
  measurements: ReadonlyArray<Pick<Measurement, 'runOrder' | 'level' | 'value'>>,
  alpha = 0.05,
): OrderCarryOverDiagnostic | null {
  const valid = measurements
    .map((m, idx) => ({
      runOrder: Number.isFinite(m.runOrder) && m.runOrder > 0 ? m.runOrder : idx + 1,
      level: (m.level ?? '').trim() || 'Geral',
      value: m.value,
      origIdx: idx,
    }))
    .filter((m): m is { runOrder: number; level: string; value: number; origIdx: number } =>
      m.value !== null && Number.isFinite(m.value),
    )
    .sort((a, b) => a.runOrder - b.runOrder || a.origIdx - b.origIdx);

  if (valid.length < 5) return null;

  // Calcula médias por nível para isolar o resíduo e_t = y_t - ȳ_nível
  const levelBuckets = new Map<string, number[]>();
  for (const row of valid) {
    const arr = levelBuckets.get(row.level) ?? [];
    arr.push(row.value);
    levelBuckets.set(row.level, arr);
  }
  const levelMeans = new Map<string, number>();
  for (const [lvl, vals] of levelBuckets.entries()) {
    levelMeans.set(lvl, mean(vals));
  }

  const points: CarryOverPoint[] = valid.map((row, i) => ({
    runOrder: row.runOrder,
    level: row.level,
    value: row.value,
    residual: row.value - (levelMeans.get(row.level) ?? 0),
    prevValue: i > 0 ? valid[i - 1].value : null,
  }));

  const orders = points.map((p) => p.runOrder);
  const residuals = points.map((p) => p.residual);

  // 1. Deriva temporal vs. ordem de execução
  const orderDrift = fitSimpleLinear(orders, residuals, alpha);

  // 2. Arraste (carry-over): resíduo atual e_t vs. leitura imediatamente anterior y_{t-1}
  const prevXs: number[] = [];
  const currRes: number[] = [];
  for (let i = 1; i < points.length; i++) {
    prevXs.push(points[i - 1].value);
    currRes.push(points[i].residual);
  }
  const carryFit = fitSimpleLinear(prevXs, currRes, alpha);

  let meanResidualAfterHigh: number | null = null;
  let meanResidualAfterLow: number | null = null;
  let highLowDelta: number | null = null;
  if (prevXs.length >= 4) {
    const sortedPrev = [...prevXs].sort((a, b) => a - b);
    const mid = Math.floor(sortedPrev.length / 2);
    const medianPrev =
      sortedPrev.length % 2 === 1
        ? sortedPrev[mid]
        : (sortedPrev[mid - 1] + sortedPrev[mid]) / 2;
    const afterHigh: number[] = [];
    const afterLow: number[] = [];
    for (let i = 0; i < prevXs.length; i++) {
      if (prevXs[i] > medianPrev) afterHigh.push(currRes[i]);
      else if (prevXs[i] < medianPrev) afterLow.push(currRes[i]);
    }
    if (afterHigh.length > 0 && afterLow.length > 0) {
      meanResidualAfterHigh = mean(afterHigh);
      meanResidualAfterLow = mean(afterLow);
      highLowDelta = meanResidualAfterHigh - meanResidualAfterLow;
    }
  }

  const carryOver = carryFit
    ? {
        ...carryFit,
        meanResidualAfterHigh,
        meanResidualAfterLow,
        highLowDelta,
      }
    : null;

  // 3. Durbin–Watson e autocorrelação lag-1
  const sumSq = residuals.reduce((acc, e) => acc + e * e, 0);
  let durbinWatson: number | null = null;
  let lag1Autocorr: number | null = null;
  let autocorrStatus: OrderCarryOverDiagnostic['autocorrStatus'] = 'insufficient';

  if (sumSq > 1e-15 && residuals.length >= 5) {
    let diffSq = 0;
    let cross = 0;
    for (let i = 1; i < residuals.length; i++) {
      const d = residuals[i] - residuals[i - 1];
      diffSq += d * d;
      cross += residuals[i] * residuals[i - 1];
    }
    durbinWatson = diffSq / sumSq;
    lag1Autocorr = Math.max(-1, Math.min(1, cross / sumSq));
    if (durbinWatson < 1.45) autocorrStatus = 'positive_autocorr';
    else if (durbinWatson > 2.55) autocorrStatus = 'negative_autocorr';
    else autocorrStatus = 'independent';
  }

  const warnings: string[] = [];
  if (orderDrift?.significant) {
    warnings.push(
      `Deriva significativa ao longo da ordem de execução (r = ${orderDrift.r.toFixed(3)}, p = ${orderDrift.pValue.toFixed(4)}). Verifique aquecimento do equipamento, fadiga do operador ou degradação da amostra.`,
    );
  }
  if (carryOver?.significant) {
    warnings.push(
      `Possível efeito de arraste (carry-over) da leitura anterior (r = ${carryOver.r.toFixed(3)}, p = ${carryOver.pValue.toFixed(4)}). Verifique lavagem/branco entre corridas ou tempo de estabilização.`,
    );
  }
  if (autocorrStatus === 'positive_autocorr' && durbinWatson !== null) {
    warnings.push(
      `Autocorrelação positiva nos resíduos (Durbin–Watson d = ${durbinWatson.toFixed(2)}, r₁ = ${(lag1Autocorr ?? 0).toFixed(2)}). Leituras consecutivas não parecem totalmente independentes.`,
    );
  } else if (autocorrStatus === 'negative_autocorr' && durbinWatson !== null) {
    warnings.push(
      `Autocorrelação negativa acentuada (Durbin–Watson d = ${durbinWatson.toFixed(2)}, r₁ = ${(lag1Autocorr ?? 0).toFixed(2)}), sugerindo alternância sistemática entre leituras.`,
    );
  }

  const status: 'ok' | 'warning' = warnings.length > 0 ? 'warning' : 'ok';
  const summary =
    status === 'ok'
      ? 'Sem evidência estatística de deriva temporal, efeito de arraste (carry-over) ou autocorrelação relevante ao longo da ordem de execução.'
      : `Detectado(s) ${warnings.length} sinal(is) de dependência sequencial na ordem de execução — revise aleatorização, brancos intermediários e estabilidade do equipamento.`;

  return {
    n: points.length,
    alpha,
    orderDrift,
    carryOver,
    durbinWatson,
    lag1Autocorr,
    autocorrStatus,
    status,
    warnings,
    summary,
    points,
    reference: 'Penn State STAT 502 Cap. 12 (Carry-Over); Durbin & Watson (1950); ISO/IEC 17025',
  };
}
