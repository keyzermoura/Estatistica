/**
 * Delineamentos Avançados (DOE): Split-Plot (Parcelas Subdivididas — Cap. 8)
 * e ANCOVA (Análise de Covariância — Caps. 9 e 10).
 *
 * Implementação 100% pura em TypeScript, sem dependências externas, para execução
 * offline reprodutível.
 *
 * Referências:
 * - Penn State STAT 502 (LibreTexts) — Cap. 8 (Split-Plot) e Caps. 9–10 (ANCOVA)
 * - Montgomery, D. C. (2020) — Design and Analysis of Experiments, 10th ed.
 * - Kuehl, R. O. (2000) — Design of Experiments: Statistical Principles of Research Design
 */

import { mean } from './descriptive';
import { fCdf, tInv } from './distributions';

// ── Split-Plot (Parcelas Subdivididas — 2 Estratos de Erro) ────────────────

export interface SplitPlotObservation {
  block: string;
  wholePlot: string;
  subPlot: string;
  value: number;
}

export interface SplitPlotAnovaRow {
  source: string;
  stratum: 'whole_plot' | 'sub_plot' | 'total';
  df: number;
  ss: number;
  ms: number | null;
  f: number | null;
  p: number | null;
  errorTerm: string;
  significant?: boolean;
}

export interface SplitPlotResult {
  n: number;
  alpha: number;
  blocks: string[];
  wholePlotLevels: string[];
  subPlotLevels: string[];
  balanced: boolean;
  rows: SplitPlotAnovaRow[];
  msErrorA: number;
  dfErrorA: number;
  msErrorB: number;
  dfErrorB: number;
  wholePlotF: number | null;
  wholePlotP: number | null;
  naiveWholePlotF: number | null;
  naiveWholePlotP: number | null;
  subPlotF: number | null;
  subPlotP: number | null;
  interactionF: number | null;
  interactionP: number | null;
  wholePlotMeans: Array<{ level: string; n: number; mean: number }>;
  subPlotMeans: Array<{ level: string; n: number; mean: number }>;
  warnings: string[];
  summary: string;
  reference: string;
}

function fPValue(f: number | null, d1: number, d2: number): number | null {
  if (f === null || d1 <= 0 || d2 <= 0) return null;
  if (f === Infinity) return 0;
  if (!Number.isFinite(f)) return null;
  if (f <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - fCdf(f, d1, d2)));
}

function safeFRatio(msNum: number, msDen: number): number | null {
  if (msDen > 1e-15) return msNum / msDen;
  if (msNum > 1e-12) return Infinity;
  return 0;
}

/**
 * Executa ANOVA Split-Plot em blocos casualizados (RCBD Split-Plot) com dois estratos de erro:
 * - Erro A (Bloco × Parcela Principal) para testar o Fator A (difícil de alterar);
 * - Erro B (Erro de Subparcela) para testar o Fator B (fácil) e a interação A × B.
 */
export function analyzeSplitPlot(
  observations: readonly SplitPlotObservation[],
  alpha = 0.05,
): SplitPlotResult | null {
  const valid = observations.filter(
    (o) =>
      o.block.trim() !== '' &&
      o.wholePlot.trim() !== '' &&
      o.subPlot.trim() !== '' &&
      Number.isFinite(o.value),
  );
  if (valid.length < 8) return null;

  const blocks = Array.from(new Set(valid.map((o) => o.block.trim())));
  const wholePlotLevels = Array.from(new Set(valid.map((o) => o.wholePlot.trim())));
  const subPlotLevels = Array.from(new Set(valid.map((o) => o.subPlot.trim())));

  const r = blocks.length;
  const a = wholePlotLevels.length;
  const b = subPlotLevels.length;

  if (r < 2 || a < 2 || b < 2) return null;

  // Verifica balanceamento por célula (block, wholePlot, subPlot)
  const cellMap = new Map<string, number[]>();
  for (const o of valid) {
    const key = `${o.block.trim()}||${o.wholePlot.trim()}||${o.subPlot.trim()}`;
    const arr = cellMap.get(key) ?? [];
    arr.push(o.value);
    cellMap.set(key, arr);
  }

  const expectedCells = r * a * b;
  const cellCounts = Array.from(cellMap.values()).map((arr) => arr.length);
  const minCell = cellMap.size === expectedCells ? Math.min(...cellCounts) : 0;
  const maxCell = cellCounts.length ? Math.max(...cellCounts) : 0;
  const balanced = cellMap.size === expectedCells && minCell === maxCell && minCell >= 1;

  const warnings: string[] = [];
  if (!balanced) {
    warnings.push(
      'Dados desbalanceados entre blocos/parcelas/subparcelas: a decomposição de SQ abaixo utiliza médias marginais ponderadas (aproximação Tipo I). Para inferência exata, complete todas as células bloco × A × B.',
    );
  }

  const N = valid.length;
  const grandMean = mean(valid.map((o) => o.value));
  const ssTotal = valid.reduce((acc, o) => acc + (o.value - grandMean) ** 2, 0);

  // Somas e médias marginais
  const groupStats = (keyFn: (o: SplitPlotObservation) => string) => {
    const map = new Map<string, number[]>();
    for (const o of valid) {
      const k = keyFn(o);
      const arr = map.get(k) ?? [];
      arr.push(o.value);
      map.set(k, arr);
    }
    return map;
  };

  const byBlock = groupStats((o) => o.block.trim());
  const byA = groupStats((o) => o.wholePlot.trim());
  const byB = groupStats((o) => o.subPlot.trim());
  const byBlockA = groupStats((o) => `${o.block.trim()}||${o.wholePlot.trim()}`);
  const byAB = groupStats((o) => `${o.wholePlot.trim()}||${o.subPlot.trim()}`);

  const ssOf = (map: Map<string, number[]>) => {
    let ss = 0;
    for (const vals of map.values()) {
      const m = mean(vals);
      ss += vals.length * (m - grandMean) ** 2;
    }
    return ss;
  };

  const ssBlock = ssOf(byBlock);
  const ssA = ssOf(byA);
  const ssB = ssOf(byB);

  // Erro A = SS(Block, A) - SS(Block) - SS(A)
  const ssBlockACombined = ssOf(byBlockA);
  const ssErrorA = Math.max(0, ssBlockACombined - ssBlock - ssA);

  // Interação A × B = SS(A, B) - SS(A) - SS(B)
  const ssABCombined = ssOf(byAB);
  const ssAB = Math.max(0, ssABCombined - ssA - ssB);

  // Erro B = SS_Total - SS_Block - SS_A - SS_ErrorA - SS_B - SS_AB
  const ssErrorB = Math.max(0, ssTotal - ssBlock - ssA - ssErrorA - ssB - ssAB);

  const dfBlock = r - 1;
  const dfA = a - 1;
  const dfErrorA = (r - 1) * (a - 1);
  const dfB = b - 1;
  const dfAB = (a - 1) * (b - 1);
  const dfErrorB = N - 1 - dfBlock - dfA - dfErrorA - dfB - dfAB;

  if (dfErrorA < 1 || dfErrorB < 1) return null;

  const msBlock = ssBlock / dfBlock;
  const msA = ssA / dfA;
  const msErrorA = ssErrorA / dfErrorA;
  const msB = ssB / dfB;
  const msAB = ssAB / dfAB;
  const msErrorB = ssErrorB / dfErrorB;

  const wholePlotF = safeFRatio(msA, msErrorA);
  const wholePlotP = fPValue(wholePlotF, dfA, dfErrorA);

  const naiveWholePlotF = safeFRatio(msA, msErrorB);
  const naiveWholePlotP = fPValue(naiveWholePlotF, dfA, dfErrorB);

  const subPlotF = safeFRatio(msB, msErrorB);
  const subPlotP = fPValue(subPlotF, dfB, dfErrorB);

  const interactionF = safeFRatio(msAB, msErrorB);
  const interactionP = fPValue(interactionF, dfAB, dfErrorB);

  if (dfErrorA <= 3) {
    warnings.push(
      `Graus de liberdade críticos no Erro de Parcela Principal (ν_EA = ${dfErrorA} ≤ 3): o teste F para o Fator A (difícil) possui baixa potência estatística. Considere adicionar mais blocos/corridas completas (r > ${r}).`,
    );
  }
  if (
    wholePlotP !== null &&
    naiveWholePlotP !== null &&
    naiveWholePlotP < alpha &&
    wholePlotP >= alpha
  ) {
    warnings.push(
      `Armadilha evitada pelo Split-Plot: uma ANOVA comum (usando Erro B = ${msErrorB.toFixed(4)}) acusaria falsamente o Fator A como significativo (p_ingênuo = ${naiveWholePlotP.toFixed(4)}), enquanto o teste correto contra o Erro A (${msErrorA.toFixed(4)}) mostra p = ${wholePlotP.toFixed(4)} (não significativo).`,
    );
  }

  const rows: SplitPlotAnovaRow[] = [
    {
      source: 'Blocos / Corridas',
      stratum: 'whole_plot',
      df: dfBlock,
      ss: ssBlock,
      ms: msBlock,
      f: null,
      p: null,
      errorTerm: '—',
    },
    {
      source: 'Fator A (Parcela Principal — difícil)',
      stratum: 'whole_plot',
      df: dfA,
      ss: ssA,
      ms: msA,
      f: wholePlotF,
      p: wholePlotP,
      errorTerm: 'Erro A (MS_EA)',
      significant: wholePlotP !== null && wholePlotP < alpha,
    },
    {
      source: 'Erro A — Parcela Principal (Bloco × A)',
      stratum: 'whole_plot',
      df: dfErrorA,
      ss: ssErrorA,
      ms: msErrorA,
      f: null,
      p: null,
      errorTerm: 'Denominador de A',
    },
    {
      source: 'Fator B (Subparcela — fácil)',
      stratum: 'sub_plot',
      df: dfB,
      ss: ssB,
      ms: msB,
      f: subPlotF,
      p: subPlotP,
      errorTerm: 'Erro B (MS_EB)',
      significant: subPlotP !== null && subPlotP < alpha,
    },
    {
      source: 'Interação A × B',
      stratum: 'sub_plot',
      df: dfAB,
      ss: ssAB,
      ms: msAB,
      f: interactionF,
      p: interactionP,
      errorTerm: 'Erro B (MS_EB)',
      significant: interactionP !== null && interactionP < alpha,
    },
    {
      source: 'Erro B — Subparcela (Residual)',
      stratum: 'sub_plot',
      df: dfErrorB,
      ss: ssErrorB,
      ms: msErrorB,
      f: null,
      p: null,
      errorTerm: 'Denominador de B e A×B',
    },
    {
      source: 'Total',
      stratum: 'total',
      df: N - 1,
      ss: ssTotal,
      ms: null,
      f: null,
      p: null,
      errorTerm: '—',
    },
  ];

  const wholePlotMeans = wholePlotLevels.map((level) => {
    const vals = byA.get(level) ?? [];
    return { level, n: vals.length, mean: mean(vals) };
  });
  const subPlotMeans = subPlotLevels.map((level) => {
    const vals = byB.get(level) ?? [];
    return { level, n: vals.length, mean: mean(vals) };
  });

  const sigParts: string[] = [];
  if (wholePlotP !== null && wholePlotP < alpha) sigParts.push('Fator A (Parcela Principal)');
  if (subPlotP !== null && subPlotP < alpha) sigParts.push('Fator B (Subparcela)');
  if (interactionP !== null && interactionP < alpha) sigParts.push('Interação A × B');

  const summary = sigParts.length
    ? `Efeito(s) estatisticamente significativo(s) a α = ${(alpha * 100).toFixed(0)}%: ${sigParts.join(', ')}. MS_EA = ${msErrorA.toFixed(4)} (ν = ${dfErrorA}); MS_EB = ${msErrorB.toFixed(4)} (ν = ${dfErrorB}).`
    : `Nenhum efeito principal ou interação significativo a α = ${(alpha * 100).toFixed(0)}% (método robusto frente às variações testadas). MS_EA = ${msErrorA.toFixed(4)} (ν = ${dfErrorA}); MS_EB = ${msErrorB.toFixed(4)} (ν = ${dfErrorB}).`;

  return {
    n: N,
    alpha,
    blocks,
    wholePlotLevels,
    subPlotLevels,
    balanced,
    rows,
    msErrorA,
    dfErrorA,
    msErrorB,
    dfErrorB,
    wholePlotF,
    wholePlotP,
    naiveWholePlotF,
    naiveWholePlotP,
    subPlotF,
    subPlotP,
    interactionF,
    interactionP,
    wholePlotMeans,
    subPlotMeans,
    warnings,
    summary,
    reference: 'Penn State STAT 502 Cap. 8 (Split-Plot Designs); Montgomery (2020) Cap. 14',
  };
}

// ── ANCOVA (Análise de Covariância — 1 Fator + 1 Covariável Contínua) ──────

export interface AncovaObservation {
  group: string;
  x: number;
  y: number;
}

export interface AncovaAdjustedMean {
  group: string;
  n: number;
  meanX: number;
  unadjustedMeanY: number;
  adjustedMeanY: number;
  seAdjusted: number;
  ciLower: number;
  ciUpper: number;
  groupSlope: number | null;
}

export interface AncovaRow {
  source: string;
  df: number;
  ss: number;
  ms: number | null;
  f: number | null;
  p: number | null;
  significant?: boolean;
}

export interface AncovaResult {
  n: number;
  k: number;
  alpha: number;
  grandMeanX: number;
  grandMeanY: number;
  commonSlope: number;
  homogeneityOfSlopes: {
    fStat: number | null;
    dfNum: number;
    dfDen: number;
    pValue: number | null;
    homogeneous: boolean;
  };
  rows: AncovaRow[];
  unadjustedAnovaMsError: number;
  ancovaMsError: number;
  mseReductionPct: number;
  r2WithinCovariate: number;
  adjustedMeans: AncovaAdjustedMean[];
  warnings: string[];
  summary: string;
  reference: string;
}

/**
 * Executa ANCOVA de 1 fator com 1 covariável contínua (Caps. 9–10 STAT 502):
 * 1. Testa homogeneidade de inclinações (interação Grupo × Covariável);
 * 2. Estima inclinação comum β̂ e SS Tipo III (Grupo ajustado por X, e X ajustado por Grupo);
 * 3. Compara o erro residual MS_E contra a ANOVA sem covariável (% redução de variância);
 * 4. Calcula as Médias Ajustadas (LS-Means) na média global x̄ com EP e IC 95%.
 */
export function analyzeAncova(
  observations: readonly AncovaObservation[],
  alpha = 0.05,
): AncovaResult | null {
  const valid = observations.filter(
    (o) => o.group.trim() !== '' && Number.isFinite(o.x) && Number.isFinite(o.y),
  );
  if (valid.length < 6) return null;

  const groupMap = new Map<string, Array<{ x: number; y: number }>>();
  for (const o of valid) {
    const g = o.group.trim();
    const arr = groupMap.get(g) ?? [];
    arr.push({ x: o.x, y: o.y });
    groupMap.set(g, arr);
  }

  const groups = Array.from(groupMap.entries()).filter(([, pts]) => pts.length >= 2);
  const k = groups.length;
  if (k < 2) return null;

  const N = groups.reduce((acc, [, pts]) => acc + pts.length, 0);
  const dfAncovaError = N - k - 1;
  const dfFullError = N - 2 * k;
  if (dfAncovaError < 1) return null;

  const allX = groups.flatMap(([, pts]) => pts.map((p) => p.x));
  const allY = groups.flatMap(([, pts]) => pts.map((p) => p.y));
  const grandMeanX = mean(allX);
  const grandMeanY = mean(allY);

  // Somas de quadrados e produtos totais (Txx, Txy, Tyy)
  let txx = 0;
  let txy = 0;
  let tyy = 0;
  for (let i = 0; i < N; i++) {
    const dx = allX[i] - grandMeanX;
    const dy = allY[i] - grandMeanY;
    txx += dx * dx;
    txy += dx * dy;
    tyy += dy * dy;
  }
  if (txx <= 1e-15) return null;

  // Somas dentro de cada grupo (Exx, Exy, Eyy) + ajuste individual de inclinação por grupo
  let exx = 0;
  let exy = 0;
  let eyy = 0;
  let sseFull = 0;

  const groupSummaries = groups.map(([group, pts]) => {
    const mx = mean(pts.map((p) => p.x));
    const my = mean(pts.map((p) => p.y));
    let sxx = 0;
    let sxy = 0;
    let syy = 0;
    for (const p of pts) {
      const dx = p.x - mx;
      const dy = p.y - my;
      sxx += dx * dx;
      sxy += dx * dy;
      syy += dy * dy;
    }
    exx += sxx;
    exy += sxy;
    eyy += syy;
    const slope = sxx > 1e-15 ? sxy / sxx : null;
    const groupSse = slope !== null ? Math.max(0, syy - slope * sxy) : syy;
    sseFull += groupSse;
    return { group, n: pts.length, meanX: mx, meanY: my, sxx, sxy, syy, slope };
  });

  if (exx <= 1e-15) return null;

  // 1. Modelo de inclinações paralelas (ANCOVA clássico)
  const commonSlope = exy / exx;
  const sseParallel = Math.max(0, eyy - commonSlope * exy);
  const msAncovaError = sseParallel / dfAncovaError;

  // Regressão simples ignorando grupos (Y ~ X) para SS Tipo III do Grupo ajustado por X
  const sseSimpleX = Math.max(0, tyy - (txy * txy) / txx);
  const ssGroupAdj = Math.max(0, sseSimpleX - sseParallel);
  const ssCovariateAdj = Math.max(0, commonSlope * exy); // β̂² · Exx = SS(X | Group)

  const dfGroup = k - 1;
  const dfCov = 1;
  const msGroupAdj = ssGroupAdj / dfGroup;
  const msCovAdj = ssCovariateAdj / dfCov;

  const fGroup = msAncovaError > 1e-15 ? msGroupAdj / msAncovaError : null;
  const pGroup = fPValue(fGroup, dfGroup, dfAncovaError);

  const fCov = msAncovaError > 1e-15 ? msCovAdj / msAncovaError : null;
  const pCov = fPValue(fCov, dfCov, dfAncovaError);

  // 2. Teste de Homogeneidade de Inclinações (Interação Grupo × X)
  const dfSlopesNum = k - 1;
  let fSlopes: number | null = null;
  let pSlopes: number | null = null;
  if (dfFullError >= 1) {
    const ssSlopes = Math.max(0, sseParallel - sseFull);
    const msSlopes = ssSlopes / dfSlopesNum;
    const msFull = sseFull / dfFullError;
    fSlopes = msFull > 1e-15 ? msSlopes / msFull : null;
    pSlopes = fPValue(fSlopes, dfSlopesNum, dfFullError);
  }
  const homogeneous = pSlopes === null ? true : pSlopes >= alpha;

  // 3. Comparação contra ANOVA sem covariável
  const unadjustedAnovaMsError = eyy / Math.max(1, N - k);
  const mseReductionPct =
    unadjustedAnovaMsError > 1e-15
      ? ((unadjustedAnovaMsError - msAncovaError) / unadjustedAnovaMsError) * 100
      : 0;
  const r2WithinCovariate = eyy > 1e-15 ? Math.max(0, Math.min(1, ssCovariateAdj / eyy)) : 0;

  // 4. Médias Ajustadas (LS-Means avaliadas em x̄_global)
  const tCrit = tInv(1 - alpha / 2, dfAncovaError);
  const adjustedMeans: AncovaAdjustedMean[] = groupSummaries.map((g) => {
    const adjustedMeanY = g.meanY - commonSlope * (g.meanX - grandMeanX);
    const seAdjusted = Math.sqrt(
      Math.max(0, msAncovaError * (1 / g.n + ((g.meanX - grandMeanX) ** 2) / exx)),
    );
    return {
      group: g.group,
      n: g.n,
      meanX: g.meanX,
      unadjustedMeanY: g.meanY,
      adjustedMeanY,
      seAdjusted,
      ciLower: adjustedMeanY - tCrit * seAdjusted,
      ciUpper: adjustedMeanY + tCrit * seAdjusted,
      groupSlope: g.slope,
    };
  });

  const warnings: string[] = [];
  if (!homogeneous && pSlopes !== null) {
    warnings.push(
      `Pressuposto de inclinações paralelas violado (Grupo × Covariável: F = ${fSlopes?.toFixed(2)}, p = ${pSlopes.toFixed(4)}). Os grupos respondem de modo diferente à covariável — interprete as médias ajustadas com cautela ou avalie o efeito em valores específicos de X.`,
    );
  }
  if (dfFullError < 1) {
    warnings.push(
      'Graus de liberdade insuficientes (N ≤ 2k) para testar formalmente a homogeneidade de inclinações (interação Grupo × Covariável).',
    );
  }
  if (pCov !== null && pCov >= alpha) {
    warnings.push(
      `A covariável não apresentou efeito linear significativo (p = ${pCov.toFixed(4)}). Incluir uma covariável irrelevante consome 1 grau de liberdade sem reduzir substancialmente o erro residual.`,
    );
  }

  const rows: AncovaRow[] = [
    {
      source: 'Covariável (X ajustada por Grupo — Tipo III)',
      df: dfCov,
      ss: ssCovariateAdj,
      ms: msCovAdj,
      f: fCov,
      p: pCov,
      significant: pCov !== null && pCov < alpha,
    },
    {
      source: 'Grupo (ajustado pela Covariável — Tipo III)',
      df: dfGroup,
      ss: ssGroupAdj,
      ms: msGroupAdj,
      f: fGroup,
      p: pGroup,
      significant: pGroup !== null && pGroup < alpha,
    },
    {
      source: 'Erro Residual (ANCOVA)',
      df: dfAncovaError,
      ss: sseParallel,
      ms: msAncovaError,
      f: null,
      p: null,
    },
    {
      source: 'Total Corrigido',
      df: N - 1,
      ss: tyy,
      ms: null,
      f: null,
      p: null,
    },
  ];

  const summary =
    mseReductionPct > 0
      ? `Controlar a covariável reduziu a variância residual (MS_E) em ${mseReductionPct.toFixed(1)}% (de ${unadjustedAnovaMsError.toFixed(4)} para ${msAncovaError.toFixed(4)}, β̂ = ${commonSlope.toFixed(4)}). Diferença ajustada entre grupos: p = ${pGroup !== null ? pGroup.toFixed(4) : '—'}.`
      : `A covariável não reduziu o erro residual (MS_E variou ${mseReductionPct.toFixed(1)}%, β̂ = ${commonSlope.toFixed(4)}). Diferença ajustada entre grupos: p = ${pGroup !== null ? pGroup.toFixed(4) : '—'}.`;

  return {
    n: N,
    k,
    alpha,
    grandMeanX,
    grandMeanY,
    commonSlope,
    homogeneityOfSlopes: {
      fStat: fSlopes,
      dfNum: dfSlopesNum,
      dfDen: Math.max(0, dfFullError),
      pValue: pSlopes,
      homogeneous,
    },
    rows,
    unadjustedAnovaMsError,
    ancovaMsError: msAncovaError,
    mseReductionPct,
    r2WithinCovariate,
    adjustedMeans,
    warnings,
    summary,
    reference: 'Penn State STAT 502 Caps. 9–10 (ANCOVA); Montgomery (2020) Cap. 15',
  };
}
