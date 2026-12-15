/**
 * Diagnóstico de Espaço Amostral, Graus de Liberdade (ν / GL) e Risco de Delineamento.
 *
 * Calcula, antes da execução em bancada, a decomposição de graus de liberdade
 * por fonte de variação, o impacto no fator de abrangência k (t de Student),
 * a largura do intervalo de confiança para σ (via χ²), o erro relativo de s,
 * os riscos α/β e recomendações acionáveis adaptadas a cada família de método.
 *
 * Referências:
 * - JCGM 100:2008 (GUM) §G.4 (Welch–Satterthwaite) e JCGM 101:2008 (Monte Carlo)
 * - AIAG MSA 4th Ed. (2010) — Gage R&R cruzado e concordância de atributo
 * - Montgomery (2020) — Design and Analysis of Experiments (ANOVA aninhada e fatorial)
 * - ISO 5725-2:2019 — Precisão de métodos de medição
 * - Eurachem/CITAC Guide (2012) & ABNT NBR ISO/IEC 17025:2017
 */

import type { DesignInput } from '../lib/types';
import { physicalSchedule } from './physicalSchedule';
import { chi2Inv, fInv, normalInv, tInv } from './distributions';
import { powerTTest } from './sampleSize';

export type DofRiskLevel = 'critical' | 'warning' | 'adequate' | 'robust';

export interface VarianceComponentDof {
  id: string;
  label: string;
  formula: string;
  dof: number;
  risk: DofRiskLevel;
  kFactor: number | null;
  uncertaintyInflationPct: number | null;
  relativeSdErrorPct: number | null;
  sigmaLowerMult: number | null;
  sigmaUpperMult: number | null;
  helpTopic: string;
  note: string;
}

export interface DesignRiskRecommendation {
  id: string;
  kind: 'optimize' | 'mitigate' | 'warning';
  title: string;
  description: string;
  helpTopic?: string;
}

export interface AttributePrecisionRisk {
  samples: number;
  raters: number;
  replicates: number;
  borderlineSamples: number;
  expectedAccuracy: number;
  ciLower: number;
  ciUpper: number;
  ciHalfWidthPct: number;
  risk: DofRiskLevel;
}

export interface DesignRiskAssessment {
  designType: DesignInput['designType'];
  profileId: string;
  overallRisk: DofRiskLevel;
  headline: string;
  bottleneckLabel: string;
  bottleneckDof: number | null;
  effectiveDof: number | null;
  expectedK: number | null;
  uncertaintyInflationPct: number | null;
  expectedRelativeSdErrorPct: number | null;
  sigmaCiMult: [number, number] | null;
  producerRiskAlpha: number;
  consumerRiskBeta: number | null;
  achievedPower: number | null;
  components: VarianceComponentDof[];
  attributeRisk: AttributePrecisionRisk | null;
  recommendations: DesignRiskRecommendation[];
}

export function classifyDofRisk(dof: number): DofRiskLevel {
  if (!Number.isFinite(dof) || dof <= 3) return 'critical';
  if (dof < 10) return 'warning';
  if (dof < 15) return 'adequate';
  return 'robust';
}

export function worstRisk(levels: DofRiskLevel[]): DofRiskLevel {
  const order: Record<DofRiskLevel, number> = {
    critical: 0,
    warning: 1,
    adequate: 2,
    robust: 3,
  };
  let worst: DofRiskLevel = 'robust';
  for (const level of levels) {
    if (order[level] < order[worst]) worst = level;
  }
  return worst;
}

/**
 * Calcula métricas de estabilidade estatística para um dado número de graus de liberdade ν.
 */
export function computeDofMetrics(dof: number, confidence = 0.95): {
  risk: DofRiskLevel;
  kFactor: number | null;
  uncertaintyInflationPct: number | null;
  relativeSdErrorPct: number | null;
  sigmaLowerMult: number | null;
  sigmaUpperMult: number | null;
} {
  if (!Number.isFinite(dof) || dof < 1) {
    return {
      risk: 'critical',
      kFactor: null,
      uncertaintyInflationPct: null,
      relativeSdErrorPct: null,
      sigmaLowerMult: null,
      sigmaUpperMult: null,
    };
  }
  const alpha = Math.max(1e-6, Math.min(0.5, 1 - confidence));
  const zCrit = normalInv(1 - alpha / 2);
  const kFactor = tInv(1 - alpha / 2, dof);
  const uncertaintyInflationPct = zCrit > 0 ? ((kFactor / zCrit) - 1) * 100 : null;
  const relativeSdErrorPct = (1 / Math.sqrt(2 * dof)) * 100;

  const chiUpper = chi2Inv(1 - alpha / 2, dof);
  const chiLower = chi2Inv(alpha / 2, dof);
  const sigmaLowerMult = chiUpper > 0 ? Math.sqrt(dof / chiUpper) : null;
  const sigmaUpperMult = chiLower > 0 ? Math.sqrt(dof / chiLower) : null;

  return {
    risk: classifyDofRisk(dof),
    kFactor,
    uncertaintyInflationPct,
    relativeSdErrorPct,
    sigmaLowerMult,
    sigmaUpperMult,
  };
}

function makeComponent(
  id: string,
  label: string,
  formula: string,
  dof: number,
  confidence: number,
  helpTopic: string,
  note: string,
): VarianceComponentDof {
  const metrics = computeDofMetrics(dof, confidence);
  return {
    id,
    label,
    formula,
    dof: Number.isFinite(dof) ? Math.max(0, dof) : 0,
    ...metrics,
    helpTopic,
    note,
  };
}

/** Intervalo exato de Clopper–Pearson para proporção k/n. */
function clopperPearson(successes: number, n: number, confidence = 0.95): [number, number] {
  if (n <= 0) return [0, 1];
  const alpha = 1 - confidence;
  const lower =
    successes <= 0
      ? 0
      : 1 / (1 + ((n - successes + 1) / successes) * fInv(1 - alpha / 2, 2 * (n - successes + 1), 2 * successes));
  const upper =
    successes >= n
      ? 1
      : 1 / (1 + ((n - successes) / ((successes + 1) * fInv(1 - alpha / 2, 2 * (successes + 1), 2 * (n - successes)))));
  return [Math.max(0, Math.min(1, lower)), Math.max(0, Math.min(1, upper))];
}

/**
 * Avalia o risco de graus de liberdade e espaço amostral para qualquer delineamento do sistema.
 */
export function evaluateDesignRisk(
  input: DesignInput,
  profileId = 'analytical',
): DesignRiskAssessment {
  const confidence = input.confidence > 0 && input.confidence < 1 ? input.confidence : 0.95;
  const alpha = input.alpha > 0 && input.alpha < 1 ? input.alpha : 1 - confidence;
  const reps = Math.max(1, Math.round(input.nReplicates));
  const analysts = Math.max(1, Math.round(input.nAnalysts));
  const days = Math.max(1, Math.round(input.nDays));
  const labs = Math.max(1, Math.round(input.nLabs));
  const samples = Math.max(1, Math.round(input.nSamples));
  const levelsCount = Math.max(1, input.levels.length || input.nLevels || 1);
  const ratio = Math.max(0.05, Number.isFinite(input.varianceRatio) ? input.varianceRatio : 0.5);
  const labRatio = Math.max(0.05, Number.isFinite(input.betweenLabRatio) ? input.betweenLabRatio : 0.5);

  const components: VarianceComponentDof[] = [];
  const recommendations: DesignRiskRecommendation[] = [];
  let effectiveDof: number | null = null;
  let attributeRisk: AttributePrecisionRisk | null = null;
  let nPerGroupForPower = reps;

  if (input.designType === 'nested_destructive') {
    const a = Math.max(2, analysts);
    const b = Math.max(1, samples);
    const n = Math.max(2, reps);
    const dofE = a * b * (n - 1);
    const dofBA = a * (b - 1);
    const dofA = a - 1;
    nPerGroupForPower = b * n;

    components.push(
      makeComponent(
        'repeatability',
        'Repetibilidade / Corpos de prova (Erro interno)',
        `a·b·(n − 1) = ${a}·${b}·(${n} − 1)`,
        dofE,
        confidence,
        'nested_destructive',
        'Em ensaios destrutivos, inclui a variação intrínseca entre corpos de prova do mesmo lote.',
      ),
    );
    components.push(
      makeComponent(
        'samples_in_operator',
        'Entre amostras dentro de operador — B(A)',
        `a·(b − 1) = ${a}·(${b} − 1)`,
        dofBA,
        confidence,
        'homogeneity_lot',
        dofBA === 0
          ? 'Com b = 1 amostra/operador, a heterogeneidade entre amostras não é separável.'
          : 'Captura heterogeneidade entre amostras/sublotes retirados para cada operador.',
      ),
    );
    components.push(
      makeComponent(
        'operators',
        'Entre operadores (Reprodutibilidade — A)',
        `a − 1 = ${a} − 1`,
        dofA,
        confidence,
        'fixed_vs_random',
        'Poucos operadores restringem fortemente o GL da reprodutibilidade se tratados como fator aleatório.',
      ),
    );

    // Satterthwaite esperado para σ²_GRR = σ²_e + σ²_A (assumindo σ_sample ≈ 0,5·σ_e e σ_op ≈ ratio·σ_e)
    const sigmaE2 = 1;
    const sigmaSample2 = 0.25;
    const sigmaOp2 = ratio * ratio;
    const msE = sigmaE2;
    const msBA = sigmaE2 + n * sigmaSample2;
    const msA = sigmaE2 + n * sigmaSample2 + b * n * sigmaOp2;
    const sigmaGrr2 = sigmaE2 + sigmaOp2;

    if (dofBA > 0 && dofA > 0 && dofE > 0) {
      const termE = (msE * msE) / dofE;
      const termBA = ((msBA / (b * n)) ** 2) / dofBA;
      const termA = ((msA / (b * n)) ** 2) / dofA;
      effectiveDof = (sigmaGrr2 * sigmaGrr2) / (termE + termBA + termA);
    } else if (dofA > 0 && dofE > 0) {
      // Colapsa para modelo aninhado 2 níveis (operador -> corpos de prova)
      const msA2 = sigmaE2 + n * sigmaOp2;
      const termE = (((1 - 1 / n) * msE) ** 2) / dofE;
      const termA = ((msA2 / n) ** 2) / dofA;
      effectiveDof = (sigmaGrr2 * sigmaGrr2) / (termE + termA);
    } else {
      effectiveDof = dofE;
    }

    components.push(
      makeComponent(
        'effective_grr',
        'ν efetivo esperado de σ_GRR (Welch–Satterthwaite)',
        `Satterthwaite (σ_op/σ_e = ${ratio.toFixed(2)})`,
        effectiveDof,
        confidence,
        'welch_satterthwaite',
        'Controla diretamente o fator k de abrangência e a largura do IC do Gage R&R destrutivo.',
      ),
    );

    // Recomendações específicas para ensaio destrutivo
    if (dofBA < 6) {
      const nextB = Math.max(b + 2, 4);
      const nextDofBA = a * (nextB - 1);
      recommendations.push({
        id: 'destr-samples',
        kind: 'optimize',
        title: `Aumente amostras por operador (b = ${b} → ${nextB})`,
        description: `Elevar b de ${b} para ${nextB} sobe ν_B(A) de ${dofBA} para ${nextDofBA} e melhora a estabilidade do termo intermediário da ANOVA aninhada sem exigir novos operadores.`,
        helpTopic: 'nested_destructive',
      });
    }
    if (dofE < 12) {
      const nextN = Math.max(n + 1, 3);
      recommendations.push({
        id: 'destr-reps',
        kind: 'optimize',
        title: `Eleve corpos de prova por amostra (n = ${n} → ${nextN})`,
        description: `Com n = ${nextN}, ν_repetibilidade sobe de ${dofE} para ${a * b * (nextN - 1)}, reduzindo o erro relativo de s_r para ${(100 / Math.sqrt(2 * a * b * (nextN - 1))).toFixed(1)}%.`,
        helpTopic: 'chi2_sigma_ci',
      });
    }
    if (dofA <= 2) {
      recommendations.push({
        id: 'destr-fixed-op',
        kind: 'mitigate',
        title: `Apenas ${a} operadores disponíveis (ν_A = ${dofA})? Avalie Fator Fixo`,
        description: `Quando o laboratório possui apenas ${a} técnicos qualificados, a componente aleatória entre operadores tem IC muito largo. Documente operador como fator fixo (comparação de viés entre operadores) ou incorpore variabilidade histórica de lote como Tipo B.`,
        helpTopic: 'fixed_vs_random',
      });
    }
    recommendations.push({
      id: 'destr-homog',
      kind: 'mitigate',
      title: 'Confirme homogeneidade prévia do lote e considere Monte Carlo',
      description: 'Em ensaios destrutivos caros onde não é possível ampliar N, verifique homogeneidade do lote (evitando confundir variação da peça com erro do método) e valide a incerteza final via Monte Carlo (JCGM 101).',
      helpTopic: 'monte_carlo_jcgm101',
    });
  } else if (input.designType === 'gage_rr') {
    const p = Math.max(2, samples);
    const a = Math.max(2, analysts);
    const n = Math.max(2, reps);
    const dofE = p * a * (n - 1);
    const dofPA = (p - 1) * (a - 1);
    const dofP = p - 1;
    const dofA = a - 1;
    nPerGroupForPower = p * n;

    components.push(
      makeComponent(
        'repeatability',
        'Repetibilidade do equipamento — EV',
        `p·a·(n − 1) = ${p}·${a}·(${n} − 1)`,
        dofE,
        confidence,
        'gage_rr_crossed',
        'Geralmente é o componente com mais GL no Gage R&R cruzado.',
      ),
    );
    components.push(
      makeComponent(
        'parts',
        'Variação Peça-a-Peça — PV',
        `p − 1 = ${p} − 1`,
        dofP,
        confidence,
        'gage_rr_crossed',
        'Controla a estabilidade de %GRR (variação total) e do número de categorias distintas (ndc). AIAG recomenda p ≥ 10 (ν_P ≥ 9).',
      ),
    );
    components.push(
      makeComponent(
        'interaction',
        'Interação Peça × Operador — PA',
        `(p − 1)·(a − 1) = ${p - 1}·${a - 1}`,
        dofPA,
        confidence,
        'gage_rr_crossed',
        'Usada como denominador do teste F de Operador e Peça quando a interação é significativa.',
      ),
    );
    components.push(
      makeComponent(
        'operators',
        'Entre Operadores — AV (Reprodutibilidade)',
        `a − 1 = ${a} − 1`,
        dofA,
        confidence,
        'fixed_vs_random',
        'Gargalo clássico do Gage R&R: mesmo com 90 leituras (10×3×3), ν_A = 2!',
      ),
    );

    // Welch-Satterthwaite esperado para σ²_GRR = σ²_e + σ²_PA + σ²_A
    const sigmaE2 = 1;
    const sigmaPA2 = 0.1;
    const sigmaA2 = ratio * ratio;
    const msE = sigmaE2;
    const msPA = sigmaE2 + n * sigmaPA2;
    const msA = sigmaE2 + n * sigmaPA2 + p * n * sigmaA2;
    const sigmaGrr2 = sigmaE2 + sigmaPA2 + sigmaA2;
    const cE = 1 - 1 / n;
    const cPA = 1 / n - 1 / (p * n);
    const cA = 1 / (p * n);
    const denom =
      ((cE * msE) ** 2) / Math.max(1, dofE) +
      ((cPA * msPA) ** 2) / Math.max(1, dofPA) +
      ((cA * msA) ** 2) / Math.max(1, dofA);
    effectiveDof = denom > 0 ? (sigmaGrr2 * sigmaGrr2) / denom : dofE;

    components.push(
      makeComponent(
        'effective_grr',
        'ν efetivo esperado de σ_GRR (Welch–Satterthwaite)',
        `Satterthwaite (σ_AV/σ_EV = ${ratio.toFixed(2)})`,
        effectiveDof,
        confidence,
        'welch_satterthwaite',
        'Se a variação entre operadores (AV) for grande frente à repetibilidade (EV), ν_eff cai em direção a ν_A.',
      ),
    );

    if (p < 10) {
      recommendations.push({
        id: 'grr-parts',
        kind: 'optimize',
        title: `Amplie o número de peças (p = ${p} → 10)`,
        description: `Com ${p} peças (ν_P = ${dofP}), o erro relativo na variação do processo é de ${(100 / Math.sqrt(2 * dofP)).toFixed(1)}%, podendo distorcer %GRR e ndc. Subir para 10 peças reduz esse erro para 23,6% (padrão AIAG MSA).`,
        helpTopic: 'gage_rr_crossed',
      });
    }
    if (a <= 3) {
      recommendations.push({
        id: 'grr-operators',
        kind: 'mitigate',
        title: `Gargalo inerente em Operadores (a = ${a} → ν_A = ${dofA})`,
        description: `Mesmo no desenho clássico AIAG (10×3×3 = 90 medições), ν_A = 2. Se %AV dominar %GRR, a incerteza expandida sofrerá alta penalidade de k. Se todos os técnicos do setor participam do estudo, interprete Operador como fator fixo ou avalie o critério %GRR sobre Tolerância (usando σ_tol).`,
        helpTopic: 'fixed_vs_random',
      });
    }
    if (n < 3 && p * a < 20) {
      recommendations.push({
        id: 'grr-reps',
        kind: 'optimize',
        title: `Aumente réplicas por peça×operador (n = ${n} → 3)`,
        description: `Como o ensaio dimensional é não destrutivo, adicionar a 3ª réplica dobra ν_repetibilidade de ${dofE} para ${p * a * 2} com baixo custo marginal.`,
        helpTopic: 'degrees_of_freedom',
      });
    }
  } else if (input.designType === 'iso5725') {
    const p = Math.max(2, labs);
    const n = Math.max(2, reps);
    const dofR = p * (n - 1);
    const dofL = p - 1;
    const dofBigR =
      ((1 + labRatio * labRatio) ** 2) /
      (1 / Math.max(1, dofR) + (labRatio ** 4) / Math.max(1, dofL));
    effectiveDof = dofBigR;
    nPerGroupForPower = n;

    components.push(
      makeComponent(
        'repeatability',
        'Repetibilidade intralaboratorial (s_r)',
        `p·(n − 1) = ${p}·(${n} − 1)`,
        dofR,
        confidence,
        'degrees_of_freedom',
        'Combina as variâncias internas dos p laboratórios participantes (por nível).',
      ),
    );
    components.push(
      makeComponent(
        'between_labs',
        'Entre laboratórios (s_L)',
        `p − 1 = ${p} − 1`,
        dofL,
        confidence,
        'degrees_of_freedom',
        'ISO 5725-2 recomenda p ≥ 8 laboratórios (ν_L ≥ 7) para reprodutibilidade confiável.',
      ),
    );
    components.push(
      makeComponent(
        'reproducibility',
        'ν efetivo de Reprodutibilidade (s_R)',
        `Satterthwaite (s_L/s_r = ${labRatio.toFixed(2)})`,
        dofBigR,
        confidence,
        'welch_satterthwaite',
        'Define a estabilidade do limite de reprodutibilidade R = 2,8·s_R.',
      ),
    );

    if (p < 8) {
      recommendations.push({
        id: 'iso-labs',
        kind: 'optimize',
        title: `Aumente o número de laboratórios participantes (p = ${p} → 8)`,
        description: `Com ${p} laboratórios, ν_L = ${dofL} gera erro relativo de ${(100 / Math.sqrt(2 * dofL)).toFixed(1)}% em s_L. A ISO 5725-2 preconiza p ≥ 8 para estimar s_R com precisão adequada.`,
        helpTopic: 'degrees_of_freedom',
      });
    }
  } else if (input.designType === 'attribute_agreement') {
    const raters = Math.max(2, analysts);
    const items = Math.max(2, samples);
    const r = Math.max(2, reps);
    const borderline = Math.min(items, Math.max(0, Math.round(input.nBorderlineSamples ?? 0)));
    const expectedAcc = 0.9;
    const expectedSuccesses = Math.round(items * expectedAcc);
    const [ciLower, ciUpper] = clopperPearson(expectedSuccesses, items, confidence);
    const ciHalfWidthPct = ((ciUpper - ciLower) / 2) * 100;

    let risk: DofRiskLevel = 'robust';
    if (items < 15 || ciHalfWidthPct > 15) risk = 'critical';
    else if (items < 30 || ciHalfWidthPct > 10) risk = 'warning';
    else if (items < 50) risk = 'adequate';

    attributeRisk = {
      samples: items,
      raters,
      replicates: r,
      borderlineSamples: borderline,
      expectedAccuracy: expectedAcc,
      ciLower,
      ciUpper,
      ciHalfWidthPct,
      risk,
    };

    if (items < 30) {
      recommendations.push({
        id: 'attr-items',
        kind: 'optimize',
        title: `Aumente o número de itens avaliados (N = ${items} → 30 ou 50)`,
        description: `Para uma taxa de acerto esperada de 90%, com ${items} itens o IC 95% exato vai de ${(ciLower * 100).toFixed(1)}% a ${(ciUpper * 100).toFixed(1)}% (±${ciHalfWidthPct.toFixed(1)} p.p.). AIAG MSA recomenda 30 a 50 itens.`,
        helpTopic: 'attribute_kappa_ci',
      });
    }
    if (borderline < Math.max(4, Math.round(items * 0.2))) {
      recommendations.push({
        id: 'attr-borderline',
        kind: 'mitigate',
        title: 'Inclua ao menos 20% a 30% de amostras limítrofes (borderline)',
        description: 'Sem itens próximos à fronteira de decisão, o índice Kappa pode parecer artificialmente alto (próximo de 1,0) mesmo que o critério visual/qualitativo seja ambíguo.',
        helpTopic: 'attribute_kappa_ci',
      });
    }
  } else if (input.designType === 'split_plot') {
    const blocks = Math.max(2, days);
    const wpLevels = 2;
    const spLevels = Math.max(2, levelsCount);
    const dofBlocks = blocks - 1;
    const dofErrorA = (blocks - 1) * (wpLevels - 1);
    const dofErrorB = wpLevels * (blocks - 1) * (spLevels - 1);
    effectiveDof = dofErrorA;
    nPerGroupForPower = blocks * spLevels;

    components.push(
      makeComponent(
        'blocks',
        'Blocos / Corridas Completas (r)',
        `r − 1 = ${blocks} − 1`,
        dofBlocks,
        confidence,
        'split_plot_ancova',
        'Cada bloco representa uma replicação completa do fator difícil de alterar.',
      ),
    );
    components.push(
      makeComponent(
        'whole_plot_error',
        'Erro A — Parcela Principal (Bloco × A)',
        `(r − 1)·(a − 1) = (${blocks} − 1)·(${wpLevels} − 1)`,
        dofErrorA,
        confidence,
        'split_plot_ancova',
        'Gargalo clássico do Split-Plot: testa o Fator A (difícil). Recomenda-se r ≥ 4 blocos para evitar colapso de GL.',
      ),
    );
    components.push(
      makeComponent(
        'sub_plot_error',
        'Erro B — Subparcela (Residual)',
        `a·(r − 1)·(b − 1) = ${wpLevels}·${blocks - 1}·(${spLevels} − 1)`,
        dofErrorB,
        confidence,
        'split_plot_ancova',
        'Testa o Fator B (fácil) e a interação A × B com maior precisão e mais graus de liberdade.',
      ),
    );

    if (dofErrorA < 4) {
      recommendations.push({
        id: 'sp-blocks',
        kind: 'optimize',
        title: `Amplie o número de blocos/corridas (r = ${blocks} → ${Math.max(5, blocks + 2)})`,
        description: `Com ${blocks} blocos, o Erro A tem apenas ν_EA = ${dofErrorA}. Aumentar blocos eleva diretamente os GL do teste F para o fator difícil de alterar (Parcela Principal).`,
        helpTopic: 'split_plot_ancova',
      });
    }
  } else {
    // crossed, crd, rbd, factorial
    const a = Math.max(1, analysts);
    const d = Math.max(1, days);
    const r = Math.max(2, reps);
    const eq = Math.max(1, Math.round(input.nEquipments));
    const groupsPerLevel =
      input.designType === 'crossed'
        ? a * d * eq
        : input.designType === 'rbd'
          ? d
          : input.designType === 'factorial'
            ? 1 << Math.max(1, input.factors.length || 2)
            : 1;

    const dofRepSingleLevel = groupsPerLevel * (r - 1);
    const dofRepPooled = levelsCount * dofRepSingleLevel;
    const dofBetweenGroups = Math.max(0, groupsPerLevel - 1);
    const dofDays = Math.max(0, d - 1);
    nPerGroupForPower = Math.max(2, r * Math.max(1, d));

    components.push(
      makeComponent(
        'repeatability_level',
        'Repetibilidade por nível isolado',
        `${groupsPerLevel} grupo(s) × (${r} − 1)`,
        dofRepSingleLevel,
        confidence,
        'degrees_of_freedom',
        'GL disponível ao avaliar a precisão de um único nível de concentração/faixa.',
      ),
    );
    if (levelsCount > 1) {
      components.push(
        makeComponent(
          'repeatability_pooled',
          `Repetibilidade agrupada — Pooled (${levelsCount} níveis)`,
          `${levelsCount} níveis × ${dofRepSingleLevel}`,
          dofRepPooled,
          confidence,
          'variance_pooling',
          'Válida quando os níveis possuem variância homogênea (Cochran/Levene não significativo).',
        ),
      );
    }
    if (input.designType === 'crossed' || input.designType === 'rbd') {
      components.push(
        makeComponent(
          'between_days',
          'Entre dias / corridas independentes',
          `d − 1 = ${d} − 1`,
          dofDays,
          confidence,
          'degrees_of_freedom',
          'Componente mais crítico em precisão intermediária: poucos dias elevam fortemente k.',
        ),
      );
      if (input.designType === 'crossed' && a > 1) {
        components.push(
          makeComponent(
            'between_analysts',
            'Entre analistas',
            `a − 1 = ${a} − 1`,
            a - 1,
            confidence,
            'fixed_vs_random',
            'Se o laboratório possui apenas 2 analistas, considere efeito fixo ou combine com múltiplos dias.',
          ),
        );
      }
      // Welch-Satterthwaite aproximado para precisão intermediária (s²_PI = s²_r + s²_entre)
      const dofBetweenEff = Math.max(1, dofBetweenGroups);
      const s2r = 1;
      const s2b = ratio * ratio;
      const msE = s2r;
      const msB = s2r + r * s2b;
      const s2pi = s2r + s2b;
      const denom =
        (((1 - 1 / r) * msE) ** 2) / Math.max(1, dofRepSingleLevel) +
        ((msB / r) ** 2) / dofBetweenEff;
      effectiveDof = denom > 0 ? (s2pi * s2pi) / denom : dofRepSingleLevel;

      components.push(
        makeComponent(
          'effective_pi',
          'ν efetivo esperado de Precisão Intermediária (s_PI)',
          `Satterthwaite (σ_entre/σ_r = ${ratio.toFixed(2)})`,
          effectiveDof,
          confidence,
          'welch_satterthwaite',
          'Determina o fator k para incerteza top-down e intervalos de tolerância (perfil de exatidão).',
        ),
      );
    } else {
      effectiveDof = levelsCount > 1 ? dofRepPooled : dofRepSingleLevel;
    }

    // Trade-off inteligente: muitas réplicas e poucos dias
    if ((input.designType === 'crossed' || input.designType === 'rbd') && d <= 2 && r >= 4) {
      const totalPerCell = d * r;
      const suggestedDays = Math.min(totalPerCell, Math.max(4, Math.floor(totalPerCell / 2)));
      const suggestedReps = Math.max(2, Math.floor(totalPerCell / suggestedDays));
      recommendations.push({
        id: 'tradeoff-days-reps',
        kind: 'optimize',
        title: `Troca de mesmo custo: ${d} dias × ${r} réplicas → ${suggestedDays} dias × ${suggestedReps} réplicas`,
        description: `Mantendo praticamente o mesmo número de ensaios (${suggestedDays * suggestedReps} vs. ${totalPerCell}), ν_dias sobe de ${dofDays} para ${suggestedDays - 1}, reduzindo drasticamente a inflação de k.`,
        helpTopic: 'degrees_of_freedom',
      });
    }
    if (dofRepSingleLevel < 6 && levelsCount > 1) {
      recommendations.push({
        id: 'pool-levels',
        kind: 'mitigate',
        title: `Aproveite a Variância Agrupada (Pooled: ν = ${dofRepPooled})`,
        description: `Cada nível isolado tem apenas ν = ${dofRepSingleLevel}. Confirmando homocedasticidade na etapa de Análise (Cochran/Levene), o pooling eleva os graus de liberdade para ${dofRepPooled}.`,
        helpTopic: 'variance_pooling',
      });
    }
  }

  // Recomendação transversal de Monte Carlo se ν efetivo < 10
  if (effectiveDof !== null && effectiveDof < 10) {
    recommendations.push({
      id: 'use-monte-carlo',
      kind: 'mitigate',
      title: `ν efetivo baixo (${effectiveDof.toFixed(1)} < 10): valide a incerteza por Monte Carlo`,
      description: 'Com poucos graus de liberdade, a aproximação linear de Welch–Satterthwaite é sensível e penaliza k. Na etapa Análise → Incerteza, execute a Simulação de Monte Carlo (JCGM 101) para propagar a distribuição t exata.',
      helpTopic: 'monte_carlo_jcgm101',
    });
  }

  // Poder estatístico e risco do consumidor β (para métodos quantitativos)
  let achievedPower: number | null = null;
  let consumerRiskBeta: number | null = null;
  if (input.designType !== 'attribute_agreement') {
    const sigma = input.sigma > 0 ? input.sigma : 1;
    const effect = input.effect > 0 ? input.effect : sigma * 0.5;
    achievedPower = powerTTest(Math.max(2, nPerGroupForPower), effect, sigma, {
      alpha,
      sides: 2,
      design: 'two_sample',
    });
    consumerRiskBeta = Math.max(0, 1 - achievedPower);
    if (achievedPower < 0.8) {
      recommendations.push({
        id: 'low-power',
        kind: 'warning',
        title: `Risco do Consumidor elevado (β = ${(consumerRiskBeta * 100).toFixed(1)}%)`,
        description: `O poder estimado (${(achievedPower * 100).toFixed(1)}%) está abaixo de 80% para detectar um efeito de ${effect} (com σ = ${sigma}). Há chance elevada de não detectar desvios reais do método.`,
        helpTopic: 'power_alpha_beta',
      });
    }
  }

  // Identifica o gargalo principal e o nível global
  let overallRisk: DofRiskLevel = 'robust';
  let bottleneckLabel = 'Espaço amostral equilibrado';
  let bottleneckDof: number | null = effectiveDof;

  if (attributeRisk) {
    overallRisk = attributeRisk.risk;
    bottleneckLabel = `Amostras de atributo (N = ${attributeRisk.samples})`;
    bottleneckDof = null;
  } else if (components.length > 0) {
    // O risco global considera o ν efetivo (se existir) e os componentes estruturais
    const sortedByDof = [...components].sort((x, y) => x.dof - y.dof);
    const lowest = sortedByDof[0];
    bottleneckLabel = lowest.label;
    bottleneckDof = lowest.dof;
    overallRisk = worstRisk(components.map((c) => c.risk));
  }

  const effMetrics =
    effectiveDof !== null ? computeDofMetrics(effectiveDof, confidence) : null;

  const headline =
    attributeRisk
      ? attributeRisk.risk === 'critical'
        ? `Precisão binomial crítica (±${attributeRisk.ciHalfWidthPct.toFixed(1)} p.p. no IC 95%) — amplie o número de itens.`
        : attributeRisk.risk === 'warning'
          ? `Atenção à precisão do Kappa/acerto (±${attributeRisk.ciHalfWidthPct.toFixed(1)} p.p.) — AIAG recomenda ≥ 30 itens.`
          : `Espaço amostral de atributo adequado (${attributeRisk.samples} itens; IC ±${attributeRisk.ciHalfWidthPct.toFixed(1)} p.p.).`
      : overallRisk === 'critical'
        ? `Gargalo crítico de Graus de Liberdade em "${bottleneckLabel}" (ν = ${bottleneckDof !== null ? bottleneckDof.toFixed(1).replace(/\.0$/, '') : '0'}).`
        : overallRisk === 'warning'
          ? `Graus de liberdade moderados/baixos em "${bottleneckLabel}" (ν = ${bottleneckDof !== null ? bottleneckDof.toFixed(1).replace(/\.0$/, '') : '—'}) — verifique impacto no fator k.`
          : overallRisk === 'adequate'
            ? `Delineamento equilibrado (ν efetivo ≈ ${effectiveDof?.toFixed(1) ?? '—'}), adequado para validação rotineira.`
            : `Espaço amostral robusto (ν efetivo ≈ ${effectiveDof?.toFixed(1) ?? '—'}) com baixa penalidade em k.`;

  return {
    designType: input.designType,
    profileId,
    overallRisk,
    headline,
    bottleneckLabel,
    bottleneckDof,
    effectiveDof,
    expectedK: effMetrics?.kFactor ?? null,
    uncertaintyInflationPct: effMetrics?.uncertaintyInflationPct ?? null,
    expectedRelativeSdErrorPct: effMetrics?.relativeSdErrorPct ?? null,
    sigmaCiMult:
      effMetrics?.sigmaLowerMult !== null &&
      effMetrics?.sigmaUpperMult !== null &&
      effMetrics
        ? [effMetrics.sigmaLowerMult, effMetrics.sigmaUpperMult]
        : null,
    producerRiskAlpha: alpha,
    consumerRiskBeta,
    achievedPower,
    components,
    attributeRisk,
    recommendations,
  };
}

// ── Otimizador Automático de Delineamento para Graus de Liberdade (GL) ─────

export interface DesignOptimizationOptions {
  /** Meta de graus de liberdade efetivos ν_eff (padrão: 10). */
  targetEffectiveDof?: number;
  /** Mantém fixo o número atual de operadores/analistas (restrição real de equipe). */
  lockAnalysts?: boolean;
}

export interface OptimizedDesignScenario {
  id: 'same_budget' | 'balanced' | 'robust';
  badge: string;
  title: string;
  subtitle: string;
  patch: Partial<DesignInput>;
  configLabel: string;
  currentRuns: number;
  proposedRuns: number;
  deltaRuns: number;
  unitLabel: string;
  beforeEffectiveDof: number | null;
  afterEffectiveDof: number | null;
  beforeK: number | null;
  afterK: number | null;
  beforeInflationPct: number | null;
  afterInflationPct: number | null;
  beforeWorstDof: number | null;
  afterWorstDof: number | null;
  afterRisk: DofRiskLevel;
  caveat?: string;
}

export function estimateDesignRuns(input: DesignInput): { runs: number; unitLabel: string } {
  const levelsCount = Math.max(1, input.levels.length || input.nLevels || 1);
  const a = Math.max(1, Math.round(input.nAnalysts));
  const d = Math.max(1, Math.round(input.nDays));
  const eq = Math.max(1, Math.round(input.nEquipments));
  const r = Math.max(2, Math.round(input.nReplicates));
  const s = Math.max(1, Math.round(input.nSamples));
  const labs = Math.max(2, Math.round(input.nLabs));

  switch (input.designType) {
    case 'nested_destructive':
      return { runs: physicalSchedule(input).runs, unitLabel: 'corpos de prova' };
    case 'gage_rr':
      return { runs: physicalSchedule(input).runs, unitLabel: 'medições' };
    case 'attribute_agreement':
      return { runs: Math.max(2, s) * Math.max(2, a) * r, unitLabel: 'classificações' };
    case 'iso5725':
      return { runs: labs * r * levelsCount, unitLabel: 'medições' };
    case 'rbd':
      return { runs: levelsCount * d * r, unitLabel: 'medições' };
    case 'split_plot':
      return { runs: Math.max(2, d) * 2 * Math.max(2, levelsCount), unitLabel: 'medições' };
    case 'factorial': {
      const fCount = Math.max(1, input.factors.length || 2);
      return { runs: (1 << fCount) * r, unitLabel: 'medições' };
    }
    case 'crd':
      return { runs: levelsCount * r, unitLabel: 'medições' };
    case 'crossed':
    default:
      return { runs: levelsCount * a * d * eq * r, unitLabel: 'medições' };
  }
}

function formatConfigLabel(input: DesignInput): string {
  const levelsCount = Math.max(1, input.levels.length || input.nLevels || 1);
  const a = Math.max(1, Math.round(input.nAnalysts));
  const d = Math.max(1, Math.round(input.nDays));
  const r = Math.max(2, Math.round(input.nReplicates));
  const s = Math.max(1, Math.round(input.nSamples));
  const labs = Math.max(2, Math.round(input.nLabs));

  switch (input.designType) {
    case 'nested_destructive':
      return `${Math.max(2, a)} op × ${s} amostras/op × ${r} CPs`;
    case 'gage_rr':
      return `${Math.max(2, s)} peças × ${Math.max(2, a)} op × ${r} réplicas`;
    case 'attribute_agreement':
      return `${Math.max(2, s)} itens (${input.nBorderlineSamples ?? 0} lim.) × ${Math.max(2, a)} aval. × ${r} rép.`;
    case 'iso5725':
      return `${labs} labs × ${r} réplicas × ${levelsCount} níveis`;
    case 'rbd':
      return `${d} dias × ${r} réplicas × ${levelsCount} níveis`;
    case 'split_plot':
      return `${Math.max(2, d)} blocos × 2 parcelas × ${Math.max(2, levelsCount)} subparcelas`;
    case 'factorial':
      return `2^${Math.max(1, input.factors.length || 2)} combinações × ${r} réplicas`;
    case 'crd':
      return `${levelsCount} níveis × ${r} réplicas`;
    case 'crossed':
    default:
      return `${a} anal. × ${d} dias × ${r} réplicas (${levelsCount} níveis)`;
  }
}

interface CandidateEval {
  patch: Partial<DesignInput>;
  candidateInput: DesignInput;
  runs: number;
  assessment: DesignRiskAssessment;
  worstDof: number;
  structuralOk: boolean;
}

function patchKey(patch: Partial<DesignInput>): string {
  return JSON.stringify(
    Object.keys(patch)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = patch[k as keyof DesignInput];
        return acc;
      }, {}),
  );
}

/**
 * Gera cenários otimizados de delineamento para eliminar gargalos de Graus de Liberdade (GL)
 * com o menor custo experimental possível, respeitando restrições de equipe quando solicitadas.
 */
export function optimizeDesignForDof(
  input: DesignInput,
  profileId = 'analytical',
  options: DesignOptimizationOptions = {},
): OptimizedDesignScenario[] {
  const targetDof = Math.max(6, Math.min(30, Math.round(options.targetEffectiveDof ?? 10)));
  const robustTargetDof = Math.max(15, targetDof + 5);
  const lockAnalysts = Boolean(options.lockAnalysts);

  const currentAssessment = evaluateDesignRisk(input, profileId);
  const { runs: currentRuns, unitLabel } = estimateDesignRuns(input);

  const curA = Math.max(2, Math.round(input.nAnalysts));
  const curACrossed = Math.max(1, Math.round(input.nAnalysts));

  const candidatePatches: Partial<DesignInput>[] = [];

  if (input.designType === 'nested_destructive') {
    const opsGrid = lockAnalysts ? [curA] : [...new Set([curA, 2, 3, 4, 5, 6])].sort((x, y) => x - y);
    const samplesGrid = [2, 3, 4, 5, 6, 8, 10];
    const repsGrid = [2, 3, 4, 5];
    for (const nAnalysts of opsGrid) {
      for (const nSamples of samplesGrid) {
        for (const nReplicates of repsGrid) {
          candidatePatches.push({ nAnalysts, nSamples, nReplicates });
        }
      }
    }
  } else if (input.designType === 'gage_rr') {
    const partsGrid = [6, 8, 10, 12, 15, 20];
    const opsGrid = lockAnalysts ? [curA] : [...new Set([curA, 2, 3, 4, 5])].sort((x, y) => x - y);
    const repsGrid = [2, 3, 4];
    for (const nSamples of partsGrid) {
      for (const nAnalysts of opsGrid) {
        for (const nReplicates of repsGrid) {
          candidatePatches.push({ nSamples, nAnalysts, nReplicates });
        }
      }
    }
  } else if (input.designType === 'iso5725') {
    const labsGrid = [6, 8, 10, 12, 15];
    const repsGrid = [2, 3, 4];
    for (const nLabs of labsGrid) {
      for (const nReplicates of repsGrid) {
        candidatePatches.push({ nLabs, nReplicates });
      }
    }
  } else if (input.designType === 'attribute_agreement') {
    const samplesGrid = [20, 30, 40, 50];
    const ratersGrid = lockAnalysts ? [curA] : [2, 3];
    const repsGrid = [2, 3];
    for (const nSamples of samplesGrid) {
      for (const nAnalysts of ratersGrid) {
        for (const nReplicates of repsGrid) {
          const nBorderlineSamples = Math.max(6, Math.round(nSamples * 0.25));
          candidatePatches.push({ nSamples, nAnalysts, nReplicates, nBorderlineSamples });
        }
      }
    }
  } else if (input.designType === 'crossed') {
    const analystsGrid = lockAnalysts
      ? [curACrossed]
      : [...new Set([curACrossed, 2, 3])].sort((x, y) => x - y);
    const daysGrid = [2, 3, 4, 5, 6, 8, 10, 12];
    const repsGrid = [2, 3, 4, 5];
    for (const nAnalysts of analystsGrid) {
      for (const nDays of daysGrid) {
        for (const nReplicates of repsGrid) {
          candidatePatches.push({ nAnalysts, nDays, nReplicates });
        }
      }
    }
  } else if (input.designType === 'rbd') {
    const daysGrid = [2, 3, 4, 5, 6, 8, 10, 12];
    const repsGrid = [2, 3, 4, 5];
    for (const nDays of daysGrid) {
      for (const nReplicates of repsGrid) {
        candidatePatches.push({ nDays, nReplicates });
      }
    }
  } else if (input.designType === 'split_plot') {
    const blocksGrid = [3, 4, 5, 6, 8, 10, 12];
    for (const nDays of blocksGrid) {
      candidatePatches.push({ nDays });
    }
  } else {
    // crd / factorial
    const repsGrid = [3, 4, 5, 6, 8, 10, 12, 16];
    for (const nReplicates of repsGrid) {
      candidatePatches.push({ nReplicates });
    }
  }

  const evaluated: CandidateEval[] = candidatePatches.map((patch) => {
    const candidateInput: DesignInput = { ...input, ...patch };
    const assessment = evaluateDesignRisk(candidateInput, profileId);
    const { runs } = estimateDesignRuns(candidateInput);
    const worstDof =
      assessment.components.length > 0
        ? Math.min(...assessment.components.map((c) => c.dof))
        : 0;

    let structuralOk = true;
    if (input.designType === 'nested_destructive') {
      const rep = assessment.components.find((c) => c.id === 'repeatability')?.dof ?? 0;
      const ba = assessment.components.find((c) => c.id === 'samples_in_operator')?.dof ?? 0;
      structuralOk = rep >= 12 && ba >= 6;
    } else if (input.designType === 'gage_rr') {
      const parts = assessment.components.find((c) => c.id === 'parts')?.dof ?? 0;
      const rep = assessment.components.find((c) => c.id === 'repeatability')?.dof ?? 0;
      structuralOk = parts >= 9 && rep >= 18;
    } else if (input.designType === 'iso5725') {
      structuralOk = Math.round(candidateInput.nLabs) >= 8;
    } else if (input.designType === 'attribute_agreement') {
      structuralOk = Math.round(candidateInput.nSamples) >= 30;
    } else if (input.designType === 'crossed' || input.designType === 'rbd') {
      const daysDof = assessment.components.find((c) => c.id === 'between_days')?.dof ?? 0;
      structuralOk = daysDof >= 4;
    }

    return { patch, candidateInput, runs, assessment, worstDof, structuralOk };
  });

  const scenarios: OptimizedDesignScenario[] = [];
  const usedKeys = new Set<string>();

  const toScenario = (
    id: OptimizedDesignScenario['id'],
    badge: string,
    title: string,
    subtitle: string,
    ev: CandidateEval,
    caveat?: string,
  ): OptimizedDesignScenario => ({
    id,
    badge,
    title,
    subtitle,
    patch: ev.patch,
    configLabel: formatConfigLabel(ev.candidateInput),
    currentRuns,
    proposedRuns: ev.runs,
    deltaRuns: ev.runs - currentRuns,
    unitLabel,
    beforeEffectiveDof: currentAssessment.effectiveDof,
    afterEffectiveDof: ev.assessment.effectiveDof,
    beforeK: currentAssessment.expectedK,
    afterK: ev.assessment.expectedK,
    beforeInflationPct: currentAssessment.uncertaintyInflationPct,
    afterInflationPct: ev.assessment.uncertaintyInflationPct,
    beforeWorstDof: currentAssessment.bottleneckDof,
    afterWorstDof: ev.assessment.bottleneckDof,
    afterRisk: ev.assessment.overallRisk,
    caveat,
  });

  // 1) Cenário "Mesmo Orçamento" (runs <= currentRuns com melhora real em GL / precisão)
  if (input.designType === 'attribute_agreement') {
    const curHalf = currentAssessment.attributeRisk?.ciHalfWidthPct ?? 100;
    const sameBudget = evaluated
      .filter(
        (e) =>
          e.runs <= currentRuns &&
          (e.assessment.attributeRisk?.ciHalfWidthPct ?? 100) < curHalf - 0.5,
      )
      .sort(
        (x, y) =>
          (x.assessment.attributeRisk?.ciHalfWidthPct ?? 100) -
          (y.assessment.attributeRisk?.ciHalfWidthPct ?? 100),
      )[0];
    if (sameBudget) {
      usedKeys.add(patchKey(sameBudget.patch));
      scenarios.push(
        toScenario(
          'same_budget',
          'Custo zero extra',
          'Mesmo Orçamento (Mais Itens)',
          'Redistribui classificações para ampliar o nº de itens avaliados sem aumentar o esforço total.',
          sameBudget,
        ),
      );
    }
  } else {
    const curEff = currentAssessment.effectiveDof ?? 0;
    const curWorst = currentAssessment.bottleneckDof ?? 0;
    const sameBudget = evaluated
      .filter((e) => {
        if (e.runs > currentRuns) return false;
        const effGain = (e.assessment.effectiveDof ?? 0) - curEff;
        const worstGain = e.worstDof - curWorst;
        return effGain >= 0.4 || (worstGain >= 2 && effGain >= -0.2);
      })
      .sort((x, y) => {
        const effDiff = (y.assessment.effectiveDof ?? 0) - (x.assessment.effectiveDof ?? 0);
        if (Math.abs(effDiff) > 0.3) return effDiff;
        return y.worstDof - x.worstDof;
      })[0];

    if (sameBudget) {
      usedKeys.add(patchKey(sameBudget.patch));
      scenarios.push(
        toScenario(
          'same_budget',
          'Custo zero extra',
          'Redistribuição no Mesmo Orçamento',
          `Reorganiza os fatores mantendo ≤ ${currentRuns} ${unitLabel}, elevando o equilíbrio de GL.`,
          sameBudget,
        ),
      );
    }
  }

  // 2) Cenário "Equilibrado (Menor Custo para Meta ν_eff)"
  const pickTarget = (goal: number): { candidate: CandidateEval | null; capped: boolean } => {
    if (input.designType === 'attribute_agreement') {
      const minItems = goal >= 15 ? 50 : 30;
      const matches = evaluated
        .filter((e) => Math.round(e.candidateInput.nSamples) >= minItems)
        .sort((x, y) => x.runs - y.runs);
      return { candidate: matches[0] ?? null, capped: false };
    }

    const strict = evaluated
      .filter((e) => e.structuralOk && (e.assessment.effectiveDof ?? 0) >= goal)
      .sort((x, y) => x.runs - y.runs || (y.assessment.effectiveDof ?? 0) - (x.assessment.effectiveDof ?? 0));
    if (strict.length) return { candidate: strict[0], capped: false };

    const relaxed = evaluated
      .filter((e) => (e.assessment.effectiveDof ?? 0) >= goal)
      .sort((x, y) => x.runs - y.runs || (y.assessment.effectiveDof ?? 0) - (x.assessment.effectiveDof ?? 0));
    if (relaxed.length) return { candidate: relaxed[0], capped: false };

    // Caso a restrição (ex.: operadores travados em 2 ou 3) crie um teto assintótico em ν_eff:
    // escolhe o melhor candidato viável estruturalmente com maior ν_eff e menor custo.
    const bestFeasible = evaluated
      .filter((e) => e.structuralOk)
      .sort((x, y) => {
        const effDiff = (y.assessment.effectiveDof ?? 0) - (x.assessment.effectiveDof ?? 0);
        if (Math.abs(effDiff) > 0.4) return effDiff;
        return x.runs - y.runs;
      })[0];
    return { candidate: bestFeasible ?? null, capped: true };
  };

  const balancedPick = pickTarget(targetDof);
  if (balancedPick.candidate) {
    const k = patchKey(balancedPick.candidate.patch);
    if (!usedKeys.has(k)) {
      usedKeys.add(k);
      const caveat = balancedPick.capped
        ? `Com ${Math.round(balancedPick.candidate.candidateInput.nAnalysts)} operadores travados (ν_A = ${
            Math.round(balancedPick.candidate.candidateInput.nAnalysts) - 1
          }), ν_eff atinge o teto prático de ${
            balancedPick.candidate.assessment.effectiveDof?.toFixed(1) ?? '—'
          } sob fator aleatório. Destrave operadores ou trate operador como Fator Fixo.`
        : undefined;
      scenarios.push(
        toScenario(
          'balanced',
          'Recomendado',
          input.designType === 'attribute_agreement'
            ? 'Padrão Normativo AIAG (≥ 30 itens)'
            : `Equilibrado (Meta ν_eff ≥ ${targetDof})`,
          'Menor esforço experimental que estabiliza o fator k e os componentes estruturais da ANOVA.',
          balancedPick.candidate,
          caveat,
        ),
      );
    }
  }

  // 3) Cenário "Robusto / Auditoria"
  const robustPick = pickTarget(robustTargetDof);
  if (robustPick.candidate) {
    const k = patchKey(robustPick.candidate.patch);
    if (!usedKeys.has(k) && !robustPick.capped) {
      usedKeys.add(k);
      scenarios.push(
        toScenario(
          'robust',
          'Auditoria / Rigor Alto',
          input.designType === 'attribute_agreement'
            ? 'Padrão Ouro AIAG (50 itens)'
            : `Robusto (Meta ν_eff ≥ ${robustTargetDof})`,
          'Indicada para validações completas críticas (ISO 17025 §7.2.2 / FDA) com mínima inflação em U.',
          robustPick.candidate,
        ),
      );
    }
  }

  return scenarios;
}
