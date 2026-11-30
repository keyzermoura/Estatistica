/**
 * Comparações Múltiplas Pós-ANOVA (Post-Hoc) e Detector de Pseudorréplica.
 *
 * Implementa:
 * 1. Distribuição da Amplitude Estudentizada (Studentized Range — Q(k, ν))
 *    por quadratura de Gauss–Legendre exata.
 * 2. Teste de Tukey HSD / Tukey–Kramer (todos os pares) com intervalos de
 *    confiança simultâneos e Compact Letter Display (letras A, B, AB...).
 * 3. Teste de Dunnett bilateral (todos os grupos contra um controle/referência)
 *    usando a integral t-multivariada exata com correlação ρ_i = √(n_i/(n_i+n_0)).
 * 4. Diagnóstico de risco de pseudorréplica (Unidade Experimental vs. Amostral).
 *
 * Referências:
 * - Penn State STAT 502 (LibreTexts) — Cap. 2 (2.3–2.5) e Cap. 7 (7.1)
 * - Tukey, J. W. (1953); Kramer, C. Y. (1956) — Tukey–Kramer HSD
 * - Dunnett, C. W. (1955) — A Multiple Comparison Procedure for Comparing Several
 *   Treatments with a Control, JASA 50(272):1096–1121
 * - Piepho, H.-P. (2004) — An algorithm for a letter-based representation of
 *   all-pairwise comparisons, JCGS 13(2):456–466
 */

import { mean, variance } from './descriptive';
import { chi2Inv, normalCdf, normalPdf, tInv } from './distributions';

export type PostHocGroupInput =
  | { group: string; values: number[]; name?: string }
  | { name: string; values: number[]; group?: string };

function groupLabelOf(item: PostHocGroupInput): string {
  return item.group ?? item.name ?? '';
}

// Nós e pesos de Gauss–Legendre de 16 pontos em [-1, 1]
const GL16_X = [
  -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.755404408355003,
  -0.6178762444026438, -0.4580167776572274, -0.2816035507792589, -0.0950125098376374,
  0.0950125098376374, 0.2816035507792589, 0.4580167776572274, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
];
const GL16_W = [
  0.0271524594117541, 0.0622535239386479, 0.0951585116824928, 0.1246289712555339,
  0.1495959888165767, 0.1691565193950025, 0.1826034150449236, 0.1894506104550685,
  0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767,
  0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541,
];

/** P(Range de k normais padrão ≤ w) via quadratura composta em [-6, 6]. */
function normalRangeCdf(w: number, k: number): number {
  if (w <= 0) return 0;
  if (k <= 1) return 1;
  // Divide [-6, 6] em 2 subintervalos [-6, 0] e [0, 6] para alta precisão
  let total = 0;
  const intervals: Array<[number, number]> = [
    [-6, 0],
    [0, 6],
  ];
  for (const [a, b] of intervals) {
    const half = (b - a) / 2;
    const mid = (a + b) / 2;
    for (let i = 0; i < GL16_X.length; i++) {
      const z = mid + half * GL16_X[i];
      const diff = Math.max(0, normalCdf(z + w) - normalCdf(z));
      total += GL16_W[i] * half * k * normalPdf(z) * diff ** (k - 1);
    }
  }
  return Math.max(0, Math.min(1, total));
}

/**
 * FDA da distribuição da amplitude estudentizada P(Q_{k, df} ≤ q).
 */
export function studentizedRangeCdf(q: number, k: number, df: number): number {
  if (!Number.isFinite(q) || q <= 0) return 0;
  if (k <= 1) return 1;
  if (!Number.isFinite(df) || df > 300) {
    return normalRangeCdf(q, k);
  }
  const safeDf = Math.max(1, df);
  // Integração por mudança de variável u = F_S(s) em (0, 1) -> s(u) = √(χ²_df(u)/df)
  let acc = 0;
  for (let i = 0; i < GL16_X.length; i++) {
    const u = 0.5 + 0.5 * GL16_X[i];
    const s = Math.sqrt(chi2Inv(u, safeDf) / safeDf);
    acc += 0.5 * GL16_W[i] * normalRangeCdf(q * s, k);
  }
  return Math.max(0, Math.min(1, acc));
}

/**
 * Quantil da distribuição da amplitude estudentizada q_{p}(k, df).
 */
export function studentizedRangeInv(p: number, k: number, df: number): number {
  if (p <= 0) return 0;
  if (k <= 1) return 0;
  if (k === 2) {
    // Para k = 2, Q = √2 · |t_df|
    return Math.SQRT2 * tInv(0.5 + p / 2, Math.max(1, df));
  }
  let lo = 0;
  let hi = Math.max(8, Math.SQRT2 * tInv(Math.min(0.9999, 0.5 + p / 2), Math.max(1, df)) * 2.5);
  while (studentizedRangeCdf(hi, k, df) < p && hi < 200) {
    hi *= 1.6;
  }
  for (let iter = 0; iter < 36; iter++) {
    const mid = (lo + hi) / 2;
    if (studentizedRangeCdf(mid, k, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * FDA da distribuição t-multivariada bilateral de Dunnett para m tratamentos vs. controle,
 * com correlações ρ_i = n_i / (n_i + n_0) (ou vetor de rhos).
 */
export function dunnettCdf(d: number, rhos: readonly number[], df: number): number {
  if (!Number.isFinite(d) || d <= 0) return 0;
  if (rhos.length === 0) return 1;

  const innerProb = (c: number): number => {
    let total = 0;
    const intervals: Array<[number, number]> = [
      [-6, 0],
      [0, 6],
    ];
    for (const [a, b] of intervals) {
      const half = (b - a) / 2;
      const mid = (a + b) / 2;
      for (let i = 0; i < GL16_X.length; i++) {
        const z = mid + half * GL16_X[i];
        let prod = 1;
        for (const rho of rhos) {
          const r = Math.max(1e-6, Math.min(1 - 1e-6, rho));
          const sr = Math.sqrt(r);
          const denom = Math.sqrt(1 - r);
          const upper = normalCdf((c + sr * z) / denom);
          const lower = normalCdf((-c + sr * z) / denom);
          prod *= Math.max(0, upper - lower);
        }
        total += GL16_W[i] * half * normalPdf(z) * prod;
      }
    }
    return Math.max(0, Math.min(1, total));
  };

  if (!Number.isFinite(df) || df > 300) {
    return innerProb(d);
  }
  const safeDf = Math.max(1, df);
  let acc = 0;
  for (let i = 0; i < GL16_X.length; i++) {
    const u = 0.5 + 0.5 * GL16_X[i];
    const s = Math.sqrt(chi2Inv(u, safeDf) / safeDf);
    acc += 0.5 * GL16_W[i] * innerProb(d * s);
  }
  return Math.max(0, Math.min(1, acc));
}

export function dunnettInv(p: number, rhos: readonly number[], df: number): number {
  if (p <= 0 || rhos.length === 0) return 0;
  if (rhos.length === 1) {
    return tInv(0.5 + p / 2, Math.max(1, df));
  }
  let lo = 0;
  let hi = Math.max(6, tInv(Math.min(0.9999, 0.5 + p / 2), Math.max(1, df)) * 2);
  while (dunnettCdf(hi, rhos, df) < p && hi < 200) {
    hi *= 1.6;
  }
  for (let iter = 0; iter < 36; iter++) {
    const mid = (lo + hi) / 2;
    if (dunnettCdf(mid, rhos, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// ── Tukey HSD / Tukey–Kramer ───────────────────────────────────────────────

export interface TukeyPair {
  groupA: string;
  groupB: string;
  meanA: number;
  meanB: number;
  diff: number;
  se: number;
  qStat: number;
  qCrit: number;
  pValue: number;
  ciLower: number;
  ciUpper: number;
  significant: boolean;
}

export interface GroupLetterSummary {
  group: string;
  n: number;
  mean: number;
  letters: string;
}

export interface TukeyResult {
  alpha: number;
  k: number;
  dfError: number;
  msError: number;
  qCrit: number;
  pairs: TukeyPair[];
  groups: GroupLetterSummary[];
  hasSignificantPairs: boolean;
  method: string;
  reference: string;
}

/**
 * Gera Compact Letter Display (letras A, B, AB...) ordenadas da maior para a menor média.
 * Grupos que compartilham ao menos uma letra não diferem estatisticamente ao nível α.
 */
function buildCompactLetters(
  sortedGroups: Array<{ group: string; n: number; mean: number }>,
  sigMap: Map<string, boolean>,
): GroupLetterSummary[] {
  const k = sortedGroups.length;
  const isDiff = (i: number, j: number): boolean => {
    if (i === j) return false;
    const a = sortedGroups[i].group;
    const b = sortedGroups[j].group;
    return sigMap.get(`${a}||${b}`) === true || sigMap.get(`${b}||${a}`) === true;
  };

  // Encontra blocos contíguos/cliques maximais de grupos não significativamente diferentes
  const cliques: number[][] = [];
  for (let start = 0; start < k; start++) {
    const clique = [start];
    for (let j = start + 1; j < k; j++) {
      if (clique.every((idx) => !isDiff(idx, j))) {
        clique.push(j);
      }
    }
    // Verifica se já está contido em um clique anterior
    const redundant = cliques.some((prev) => clique.every((idx) => prev.includes(idx)));
    if (!redundant) {
      cliques.push(clique);
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return sortedGroups.map((g, idx) => {
    const letters = cliques
      .map((clique, cIdx) => (clique.includes(idx) ? alphabet[cIdx % alphabet.length] : ''))
      .filter(Boolean)
      .join('');
    return {
      ...g,
      letters: letters || 'A',
    };
  });
}

export function tukeyHsd(
  groups: PostHocGroupInput[],
  alpha = 0.05,
  options: { msError?: number; dfError?: number } = {},
): TukeyResult | null {
  const valid = groups
    .map((g) => ({
      group: groupLabelOf(g),
      values: g.values.filter((v) => Number.isFinite(v)),
    }))
    .filter((g) => g.values.length > 0);

  const k = valid.length;
  if (k < 2) return null;

  const totalN = valid.reduce((acc, g) => acc + g.values.length, 0);
  const computedDf = totalN - k;
  const dfError = options.dfError ?? computedDf;
  if (dfError < 1) return null;

  let msError = options.msError;
  if (msError === undefined) {
    const ssError = valid.reduce((acc, g) => {
      if (g.values.length < 2) return acc;
      return acc + (g.values.length - 1) * variance(g.values);
    }, 0);
    msError = ssError / dfError;
  }
  if (!Number.isFinite(msError) || msError < 0) return null;

  const summaries = valid
    .map((g) => ({ group: g.group, n: g.values.length, mean: mean(g.values) }))
    .sort((a, b) => b.mean - a.mean);

  const qCrit = studentizedRangeInv(1 - alpha, k, dfError);
  const pairs: TukeyPair[] = [];
  const sigMap = new Map<string, boolean>();

  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const a = summaries[i];
      const b = summaries[j];
      const diff = a.mean - b.mean;
      // Tukey-Kramer SE para grupos balanceados ou desbalanceados
      const se = Math.sqrt((msError / 2) * (1 / a.n + 1 / b.n));
      const qStat = se > 0 ? Math.abs(diff) / se : diff === 0 ? 0 : Infinity;
      const pValue =
        qStat === Infinity ? 0 : Math.max(0, Math.min(1, 1 - studentizedRangeCdf(qStat, k, dfError)));
      const halfWidth = qCrit * se;
      const significant = pValue < alpha;
      sigMap.set(`${a.group}||${b.group}`, significant);
      pairs.push({
        groupA: a.group,
        groupB: b.group,
        meanA: a.mean,
        meanB: b.mean,
        diff,
        se,
        qStat,
        qCrit,
        pValue,
        ciLower: diff - halfWidth,
        ciUpper: diff + halfWidth,
        significant,
      });
    }
  }

  return {
    alpha,
    k,
    dfError,
    msError,
    qCrit,
    pairs,
    groups: buildCompactLetters(summaries, sigMap),
    hasSignificantPairs: pairs.some((p) => p.significant),
    method: 'Tukey–Kramer HSD (comparações múltiplas simultâneas)',
    reference: 'Tukey (1953); Kramer (1956); PSU STAT 502 Cap. 2.3; Piepho (2004)',
  };
}

// ── Teste de Dunnett (Todos contra um Controle / Referência) ───────────────

export interface DunnettComparison {
  treatment: string;
  control: string;
  meanTreatment: number;
  meanControl: number;
  diff: number;
  se: number;
  tStat: number;
  dCrit: number;
  pValue: number;
  ciLower: number;
  ciUpper: number;
  significant: boolean;
}

export interface DunnettResult {
  alpha: number;
  control: string;
  dfError: number;
  msError: number;
  dCrit: number;
  comparisons: DunnettComparison[];
  hasSignificant: boolean;
  method: string;
  reference: string;
}

export function dunnettTest(
  groups: PostHocGroupInput[],
  controlGroup?: string,
  alpha = 0.05,
  options: { msError?: number; dfError?: number } = {},
): DunnettResult | null {
  const valid = groups
    .map((g) => ({
      group: groupLabelOf(g),
      values: g.values.filter((v) => Number.isFinite(v)),
    }))
    .filter((g) => g.values.length > 0);

  if (valid.length < 2) return null;

  const ctrl =
    valid.find((g) => g.group === controlGroup) ?? valid[0];
  const treatments = valid.filter((g) => g.group !== ctrl.group);
  if (!treatments.length) return null;

  const totalN = valid.reduce((acc, g) => acc + g.values.length, 0);
  const dfError = options.dfError ?? totalN - valid.length;
  if (dfError < 1) return null;

  let msError = options.msError;
  if (msError === undefined) {
    const ssError = valid.reduce((acc, g) => {
      if (g.values.length < 2) return acc;
      return acc + (g.values.length - 1) * variance(g.values);
    }, 0);
    msError = ssError / dfError;
  }
  if (!Number.isFinite(msError) || msError < 0) return null;

  const n0 = ctrl.values.length;
  const mean0 = mean(ctrl.values);
  const rhos = treatments.map((t) => t.values.length / (t.values.length + n0));
  const dCrit = dunnettInv(1 - alpha, rhos, dfError);

  const comparisons: DunnettComparison[] = treatments.map((tr) => {
    const mTr = mean(tr.values);
    const diff = mTr - mean0;
    const se = Math.sqrt(msError * (1 / tr.values.length + 1 / n0));
    const tStat = se > 0 ? Math.abs(diff) / se : diff === 0 ? 0 : Infinity;
    const pValue =
      tStat === Infinity ? 0 : Math.max(0, Math.min(1, 1 - dunnettCdf(tStat, rhos, dfError)));
    const halfWidth = dCrit * se;
    return {
      treatment: tr.group,
      control: ctrl.group,
      meanTreatment: mTr,
      meanControl: mean0,
      diff,
      se,
      tStat,
      dCrit,
      pValue,
      ciLower: diff - halfWidth,
      ciUpper: diff + halfWidth,
      significant: pValue < alpha,
    };
  });

  return {
    alpha,
    control: ctrl.group,
    dfError,
    msError,
    dCrit,
    comparisons,
    hasSignificant: comparisons.some((c) => c.significant),
    method: 'Dunnett bilateral (tratamentos vs. controle/referência)',
    reference: 'Dunnett (1955), JASA 50:1096–1121; PSU STAT 502 Cap. 2.4',
  };
}

// ── Diagnóstico de Pseudorréplica (Unidade Experimental vs. Amostral) ──────

export interface PseudoreplicationDiagnostic {
  suspected: boolean;
  severity: 'none' | 'warning';
  icc: number | null;
  withinSd: number | null;
  betweenSd: number | null;
  identicalCellsCount: number;
  totalCells: number;
  message: string;
}

/**
 * Avalia sinais estatísticos de possível pseudorréplica (ex.: leituras instrumentais
 * repetidas na mesma preparação tratadas como réplicas independentes — Cap. 7.1).
 */
export function detectPseudoreplicationRisk(groups: PostHocGroupInput[]): PseudoreplicationDiagnostic {
  const valid = groups
    .map((g) => ({ group: groupLabelOf(g), values: g.values.filter((v) => Number.isFinite(v)) }))
    .filter((g) => g.values.length >= 2);

  if (valid.length < 2) {
    return {
      suspected: false,
      severity: 'none',
      icc: null,
      withinSd: null,
      betweenSd: null,
      identicalCellsCount: 0,
      totalCells: valid.length,
      message: 'Dados insuficientes para diagnóstico de subamostragem/pseudorréplica.',
    };
  }

  const identicalCellsCount = valid.filter((g) => {
    const minV = Math.min(...g.values);
    const maxV = Math.max(...g.values);
    return maxV - minV === 0;
  }).length;

  const totalN = valid.reduce((acc, g) => acc + g.values.length, 0);
  const grandMean =
    valid.reduce((acc, g) => acc + g.values.reduce((s, v) => s + v, 0), 0) / totalN;
  const ssBetween = valid.reduce(
    (acc, g) => acc + g.values.length * (mean(g.values) - grandMean) ** 2,
    0,
  );
  const ssWithin = valid.reduce((acc, g) => {
    const m = mean(g.values);
    return acc + g.values.reduce((s, v) => s + (v - m) ** 2, 0);
  }, 0);

  const dfB = valid.length - 1;
  const dfW = totalN - valid.length;
  const msB = ssBetween / dfB;
  const msW = ssWithin / dfW;
  const n0 =
    (totalN - valid.reduce((acc, g) => acc + g.values.length ** 2, 0) / totalN) / dfB;
  const varBetween = Math.max(0, (msB - msW) / Math.max(1, n0));
  const totalVar = varBetween + msW;
  const icc = totalVar > 0 ? varBetween / totalVar : null;
  const withinSd = Math.sqrt(Math.max(0, msW));
  const betweenSd = Math.sqrt(varBetween);

  const highIdenticalRatio = identicalCellsCount >= Math.max(2, Math.ceil(valid.length * 0.5));
  if (highIdenticalRatio) {
    return {
      suspected: true,
      severity: 'warning',
      icc,
      withinSd,
      betweenSd,
      identicalCellsCount,
      totalCells: valid.length,
      message: `Atenção a possível pseudorréplica ou baixa resolução: ${identicalCellsCount} de ${valid.length} grupos possuem réplicas 100% idênticas (variância interna nula). Confirme que cada réplica representa uma unidade experimental independente (Cap. 7.1).`,
    };
  }

  return {
    suspected: false,
    severity: 'none',
    icc,
    withinSd,
    betweenSd,
    identicalCellsCount,
    totalCells: valid.length,
    message:
      'Variabilidade intra-grupo compatível com réplicas experimentais (sem indício de células idênticas / subamostragem degenerada).',
  };
}
