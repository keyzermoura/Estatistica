import { useMemo, useState } from 'react';
import { Archive, BarChart3, HelpCircle } from 'lucide-react';
import type { Measurement } from '../../../lib/types';
import type { ValidationAnalysis } from '../../../stats/analysis';
import type { HistogramResult, NormalProbabilityPlotResult } from '../../../stats/normality';
import type { AnalysisChart } from '../../../stats/analysis-types';
import { fmt } from '../../../stats/distributions';
import { mandelHCritical, mandelKCritical } from '../../../stats/iso5725';
import {
  detectPseudoreplicationRisk,
  dunnettTest,
  tukeyHsd,
} from '../../../stats/postHoc';
import { analyzeOrderAndCarryOver } from '../../../stats/carryOver';
import { Alert, Badge, Button, Card, CardBody, CardHeader, useToast } from '../../../components/ui';
import {
  ExportableChartCard,
  HistogramWithNormalCurveChart,
  MandelConsistencyPlotChart,
  NormalProbabilityPlotChart,
  ResidualPlot,
  ScatterPlot,
  exportAllChartsAsZip,
} from '../../../components/charts';
import {
  ExplainableDecisionDrawer,
  type ExplainableDecisionData,
} from '../../../components/ExplainableDecisionDrawer';
import { HelpTerm } from '../../../components/StatisticalHelp';
import { DoeAdvancedLabCard } from './DoeAdvancedLabCard';

export function AnalysisQcTab({
  analysis,
  attribute,
  measurements = [],
  measurementValues,
  histogramResult,
  qqResult,
  outlierIndices,
  mandelCharts,
}: {
  analysis: ValidationAnalysis;
  attribute: boolean;
  measurements?: Measurement[];
  measurementValues: number[];
  histogramResult: HistogramResult | null;
  qqResult: NormalProbabilityPlotResult | null;
  outlierIndices: Set<number>;
  mandelCharts: { hChart: AnalysisChart | null; kChart: AnalysisChart | null } | null;
}) {
  const [selectedDecision, setSelectedDecision] = useState<ExplainableDecisionData | null>(null);
  const [exportingAllCharts, setExportingAllCharts] = useState(false);
  const [postHocFactor, setPostHocFactor] = useState<'level' | 'analyst'>('level');
  const [postHocMethod, setPostHocMethod] = useState<'tukey' | 'dunnett'>('tukey');
  const [dunnettControl, setDunnettControl] = useState<string>('');
  const toast = useToast();

  const activeNumericMeasurements = useMemo(
    () =>
      measurements.filter(
        (m) => m.value !== null && Number.isFinite(m.value),
      ),
    [measurements],
  );

  const groupedByLevel = useMemo<Array<{ group: string; values: number[] }>>(() => {
    const map = new Map<string, number[]>();
    for (const m of activeNumericMeasurements) {
      const key = m.level?.trim() || 'Geral';
      const arr = map.get(key) ?? [];
      arr.push(m.value as number);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([group, values]) => ({ group, values }));
  }, [activeNumericMeasurements]);

  const groupedByAnalyst = useMemo<Array<{ group: string; values: number[] }>>(() => {
    const map = new Map<string, number[]>();
    for (const m of activeNumericMeasurements) {
      const key = m.analyst?.trim() || '';
      if (!key) continue;
      const arr = map.get(key) ?? [];
      arr.push(m.value as number);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([group, values]) => ({ group, values }));
  }, [activeNumericMeasurements]);

  const cellGroups = useMemo<Array<{ group: string; values: number[] }>>(() => {
    const map = new Map<string, number[]>();
    for (const m of activeNumericMeasurements) {
      const key = [m.level?.trim() || 'Geral', m.analyst?.trim() || ''].filter(Boolean).join(' · ');
      const arr = map.get(key) ?? [];
      arr.push(m.value as number);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([group, values]) => ({ group, values }));
  }, [activeNumericMeasurements]);

  const effectivePostHocFactor =
    postHocFactor === 'analyst' && groupedByAnalyst.length >= 2
      ? 'analyst'
      : groupedByLevel.length >= 2
        ? 'level'
        : groupedByAnalyst.length >= 2
          ? 'analyst'
          : 'level';

  const activePostHocGroups =
    effectivePostHocFactor === 'analyst' ? groupedByAnalyst : groupedByLevel;

  const tukeyResult = useMemo(
    () => (activePostHocGroups.length >= 2 ? tukeyHsd(activePostHocGroups, 0.05) : null),
    [activePostHocGroups],
  );

  const resolvedControl = useMemo(() => {
    if (!activePostHocGroups.length) return '';
    if (dunnettControl && activePostHocGroups.some((g) => g.group === dunnettControl)) {
      return dunnettControl;
    }
    return activePostHocGroups[0].group;
  }, [activePostHocGroups, dunnettControl]);

  const dunnettResult = useMemo(
    () =>
      activePostHocGroups.length >= 2 && resolvedControl
        ? dunnettTest(activePostHocGroups, resolvedControl, 0.05)
        : null,
    [activePostHocGroups, resolvedControl],
  );

  const pseudorepDiagnostic = useMemo(
    () =>
      detectPseudoreplicationRisk(
        cellGroups.filter((g) => g.values.length >= 2).length >= 2 ? cellGroups : groupedByLevel,
      ),
    [cellGroups, groupedByLevel],
  );

  const carryOverDiagnostic = useMemo(
    () => analyzeOrderAndCarryOver(activeNumericMeasurements, 0.05),
    [activeNumericMeasurements],
  );

  const handleExportAllChartsZip = async () => {
    setExportingAllCharts(true);
    try {
      const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-export-chart-card]'));
      if (!cards.length) {
        toast.push('Nenhum gráfico disponível para exportação.', 'danger');
        return;
      }
      const items = cards.map((card) => ({
        filename: card.getAttribute('data-export-filename') || 'grafico-metrologico',
        target: card,
      }));
      await exportAllChartsAsZip(items, 'figuras-validacao-alta-resolucao.zip');
      toast.push(`Pacote com ${items.length} figuras exportado com sucesso (ZIP com SVG e PNG 300 DPI).`);
    } catch (err) {
      toast.push(
        err instanceof Error ? err.message : 'Falha ao exportar pacote de gráficos.',
        'danger',
      );
    } finally {
      setExportingAllCharts(false);
    }
  };

  const descriptive = analysis.qc.descriptive;
  const calibration = analysis.qc.regression;
  const attributeQc = analysis.qc.attribute;
  const attributeData = attributeQc?.data ?? null;
  const attributeStudy = attributeQc?.study ?? null;

  const finiteValues = (values: Array<number | null>) =>
    values.filter((value): value is number => value !== null && Number.isFinite(value));

  const intraKappas = finiteValues(
    attributeStudy?.intraRater.map((result) => result.kappa.kappa) ?? [],
  );
  const referenceKappas = finiteValues(
    attributeStudy?.vsReference.map((result) => result.kappa.kappa) ?? [],
  );
  const worstIntra = intraKappas.length ? Math.min(...intraKappas) : null;
  const worstReference = referenceKappas.length ? Math.min(...referenceKappas) : null;

  return (
    <>
      {attribute ? (
        <Card>
          <CardHeader
            title="Diagnóstico do estudo de atributo"
            description="Itens, avaliadores, referências e concordância observada. Nenhuma classificação é removida automaticamente."
            icon={<BarChart3 className="h-4 w-4" />}
          />
          <CardBody className="space-y-4">
            {attributeQc?.error ? (
              <Alert tone="danger" title="Estudo de atributo não avaliado">
                {attributeQc.error}
              </Alert>
            ) : null}
            {attributeData ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Itens (amostras)</p>
                    <p className="font-mono text-lg">{attributeData.items.length}</p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Avaliadores</p>
                    <p className="font-mono text-lg">{attributeData.raters.length}</p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Categorias</p>
                    <p className="font-mono text-lg">{attributeData.categories.length}</p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Classificações válidas</p>
                    <p className="font-mono text-lg">{attributeData.validRows}</p>
                  </div>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Cobertura e referência</p>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <span className="text-ink-500">Itens com referência</span>
                      <span className="font-mono">{attributeData.items.length - attributeData.itemsWithoutReference} / {attributeData.items.length}</span>
                      <span className="text-ink-500">Cobertura</span>
                      <span className="font-mono">{attributeStudy ? `${fmt(attributeStudy.referenceCoveragePct)}%` : '—'}</span>
                      <span className="text-ink-500">Sem referência</span>
                      <span className="font-mono">{attributeData.missingReference}</span>
                      <span className="text-ink-500">Referências conflitantes</span>
                      <span className="font-mono">{attributeData.referenceConflicts.length}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Qualidade dos registros</p>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <span className="text-ink-500">Sem categoria</span>
                      <span className="font-mono">{attributeData.missingCategory}</span>
                      <span className="text-ink-500">Sem amostra</span>
                      <span className="font-mono">{attributeData.missingItem}</span>
                      <span className="text-ink-500">Sem avaliador</span>
                      <span className="font-mono">{attributeData.missingRater}</span>
                      <span className="text-ink-500">Duplicidades</span>
                      <span className="font-mono">{attributeData.duplicateCells}</span>
                      <span className="text-ink-500">Réplicas inválidas</span>
                      <span className="font-mono">{attributeData.invalidReplicates}</span>
                    </div>
                  </div>
                </div>
                {attributeStudy ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">κ interavaliadores</p>
                      <p className="font-mono text-lg">{fmt(attributeStudy.interRater.kappa)}</p>
                      <p className="text-[11px] text-ink-500">IC {fmt(attributeStudy.interRater.ciLow)}–{fmt(attributeStudy.interRater.ciHigh)}</p>
                    </div>
                    <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">Pior κ intra-avaliador</p>
                      <p className="font-mono text-lg">{fmt(worstIntra)}</p>
                      <p className="text-[11px] text-ink-500">{attributeStudy.intraRater.length} avaliador(es)</p>
                    </div>
                    <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">Pior κ com a referência</p>
                      <p className="font-mono text-lg">{fmt(worstReference)}</p>
                      <p className="text-[11px] text-ink-500">{attributeStudy.vsReference.length} avaliador(es)</p>
                    </div>
                  </div>
                ) : null}
                {attributeData.warnings.length ? (
                  <ul className="list-disc space-y-1 pl-4 text-xs text-ink-500">
                    {attributeData.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : (
              <p className="text-xs text-ink-500">Sem dados de atributo mapeados.</p>
            )}
          </CardBody>
        </Card>
      ) : null}

      {!attribute ? (
        <Card>
          <CardHeader
            title="Controle de qualidade dos dados"
            description="Testes exploratórios usados como diagnóstico estatístico; não substituem a decisão registrada."
            icon={<BarChart3 className="h-4 w-4" />}
          />
          <CardBody className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Descritiva</p>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <span className="text-ink-500">n</span><span className="font-mono">{descriptive.n}</span>
                <span className="text-ink-500">Média</span><span className="font-mono">{fmt(descriptive.mean)}</span>
                <span className="text-ink-500">s</span><span className="font-mono">{fmt(descriptive.sd)}</span>
                <span className="text-ink-500">CV</span><span className="font-mono">{descriptive.cv === null ? '—' : `${descriptive.cv.toFixed(2)}%`}</span>
                <span className="text-ink-500">Mín / máx</span><span className="font-mono">{fmt(descriptive.min)} / {fmt(descriptive.max)}</span>
                <span className="text-ink-500">Q1 / mediana / Q3</span><span className="font-mono">{fmt(descriptive.q1)} / {fmt(descriptive.median)} / {fmt(descriptive.q3)}</span>
                <span className="text-ink-500">Assimetria / curtose</span><span className="font-mono">{fmt(descriptive.skewness)} / {fmt(descriptive.kurtosis)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Outliers (Grubbs bilateral)</p>
                {analysis.qc.outliers ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDecision({
                        title: 'Teste de Outliers de Grubbs (ISO 5725-2 / ASTM E178)',
                        parameterLabel: 'Controle de Qualidade',
                        verdict: analysis.qc.outliers?.outlier ? 'warning' : 'pass',
                        formulaText: 'G = max |x_i - x̄| / s,   G_crítico = (n-1)/√n · √[ t²/(n-2+t²) ]',
                        observedValueText: `G = ${fmt(analysis.qc.outliers?.g)} (crítico = ${fmt(analysis.qc.outliers?.gCrit)})`,
                        criterionText: 'G ≤ G_crítico (α = 0,05, bilateral)',
                        stepByStepText: [
                          `n = ${descriptive.n}, média x̄ = ${fmt(descriptive.mean)}, desvio padrão s = ${fmt(descriptive.sd)}`,
                          `Maior desvio absoluto: |x_extremo - x̄|`,
                          `Estatística calculada G = ${fmt(analysis.qc.outliers?.g)}`,
                          `Limiar crítico de Grubbs G_crit = ${fmt(analysis.qc.outliers?.gCrit)} (p-valor = ${fmt(analysis.qc.outliers?.pValue)})`,
                          `Decisão: ${analysis.qc.outliers?.outlier ? 'Outlier detectado com p < 0,05' : 'Nenhum ponto ultrapassa G_crítico'}`,
                        ],
                        normativeReference: 'ISO 5725-2:2019 §7.3; ASTM E178-16a; Grubbs, F. E. (1969)',
                        interpretationText: analysis.qc.outliers?.outlier
                          ? 'Pelo menos um ponto foi sinalizado como inconsistente estatisticamente. Regra de ouro: nenhum ponto deve ser excluído sem causa técnica investigada e justificada.'
                          : 'A amostra não apresenta evidência estatística de valores discrepantes no nível de significância de 5%.',
                      })
                    }
                    className="rounded-lg p-1 text-ink-400 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/50 dark:hover:text-brand-300 transition"
                    title="Ver demonstração da decisão de Grubbs"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
              {analysis.qc.outliers ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="font-mono">G = {fmt(analysis.qc.outliers.g)} (crítico {fmt(analysis.qc.outliers.gCrit)})</p>
                  <p>p = {fmt(analysis.qc.outliers.pValue)}</p>
                  <p className={analysis.qc.outliers.outlier ? 'font-medium text-rose-600' : 'font-medium text-emerald-700'}>
                    {analysis.qc.outliers.outlier
                      ? `Outlier(s) sinalizado(s): ${analysis.qc.outliers.flags.filter((flag) => flag.outlier).map((flag) => flag.value).join(', ')}`
                      : 'Nenhum outlier sinalizado.'}
                  </p>
                  <p className="text-ink-400">Nenhum ponto é removido automaticamente.</p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-ink-500">Dados insuficientes (n &lt; 3).</p>
              )}
            </div>

            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Normalidade dos resíduos</p>
                {analysis.qc.normality ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDecision({
                        title: `Teste de Normalidade (${analysis.qc.normality?.method})`,
                        parameterLabel: 'Controle de Qualidade',
                        verdict: analysis.qc.normality?.normal ? 'pass' : 'warning',
                        formulaText: 'H0: Dados seguem distribuição Normal vs H1: Distribuição não é normal',
                        observedValueText: `Estatística = ${fmt(analysis.qc.normality?.statistic)}, p = ${fmt(analysis.qc.normality?.pValue)}`,
                        criterionText: 'p-valor > 0,05 para não rejeitar H0 (Normalidade)',
                        stepByStepText: [
                          `Método aplicado: ${analysis.qc.normality?.method}`,
                          `Estatística de teste calculada: ${fmt(analysis.qc.normality?.statistic)}`,
                          `p-valor calculado: ${fmt(analysis.qc.normality?.pValue)}`,
                          `Conclusão do teste formal: ${analysis.qc.normality?.normal ? 'Compatível com a curva normal (p > 0,05)' : 'Desvio da normalidade detectado (p ≤ 0,05)'}`,
                        ],
                        normativeReference: analysis.qc.normality?.reference || 'Shapiro & Wilk (1965); Royston (1995); Anderson & Darling (1954)',
                        interpretationText: analysis.qc.normality?.interpretation || '',
                      })
                    }
                    className="rounded-lg p-1 text-ink-400 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/50 dark:hover:text-brand-300 transition"
                    title="Ver demonstração do teste de normalidade"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
              {analysis.qc.normality ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="font-mono">{analysis.qc.normality.method}</p>
                  <p className="font-mono">W = {fmt(analysis.qc.normality.statistic)}; p = {fmt(analysis.qc.normality.pValue)}</p>
                  <p className={analysis.qc.normality.normal ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                    {analysis.qc.normality.interpretation}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-ink-500">Resíduos insuficientes.</p>
              )}
            </div>

            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                  Homogeneidade de variâncias
                </p>
                <HelpTerm topic="variance_pooling" />
              </div>
              {analysis.qc.homogeneity ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="font-mono">{analysis.qc.homogeneity.method}</p>
                  <p className="font-mono">p = {fmt(analysis.qc.homogeneity.pValue)}</p>
                  <p className={analysis.qc.homogeneity.homogeneous ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                    {analysis.qc.homogeneity.interpretation}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-ink-500">São necessários ao menos dois níveis com réplicas.</p>
              )}
            </div>

            {/* Diagnóstico Visual de Normalidade e Frequência */}
            {measurementValues.length >= 3 && (histogramResult || qqResult) ? (
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 pb-2 dark:border-ink-800">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                      Diagnóstico Visual de Normalidade e Frequência
                    </p>
                    <p className="text-[11px] text-ink-400">
                      Histograma com distribuição normal teórica N(x̄, s²) e Gráfico de Probabilidade Normal (Q-Q) com posições de Blom e bandas de confiança de 95%.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {analysis.qc.normality ? (
                      <Badge tone={analysis.qc.normality.normal ? 'success' : 'warning'}>
                        {analysis.qc.normality.normal
                          ? `Normal (${analysis.qc.normality.method.includes('Anderson') ? 'A*' : 'W'} = ${fmt(analysis.qc.normality.statistic)}, p = ${fmt(analysis.qc.normality.pValue)})`
                          : `Não normal (${analysis.qc.normality.method.includes('Anderson') ? 'A*' : 'W'} = ${fmt(analysis.qc.normality.statistic)}, p = ${fmt(analysis.qc.normality.pValue)})`}
                      </Badge>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleExportAllChartsZip}
                      loading={exportingAllCharts}
                      title="Exportar todas as figuras da análise em um pacote ZIP contendo arquivos .svg e .png (300 DPI)"
                    >
                      <Archive className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                      <span>Exportar Figuras (ZIP 300 DPI)</span>
                    </Button>
                  </div>
                </div>

                <div className="mt-2 rounded-lg bg-ink-50 p-2.5 text-[11px] text-ink-600 dark:bg-ink-900/60 dark:text-ink-300">
                  <p className="font-medium text-ink-700 dark:text-ink-200">Interpretação conjunta com testes formais (Shapiro-Wilk / Anderson-Darling):</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    <li>
                      <strong>Hipótese nula (H₀):</strong> Os dados seguem uma distribuição normal.
                    </li>
                    <li>
                      <strong>p-value &gt; 0,05:</strong> Não há evidência estatística para rejeitar a normalidade (os dados são compatíveis com a curva normal).
                    </li>
                    <li>
                      <strong>p-value &le; 0,05:</strong> Rejeita-se a normalidade (investigue desvios, assimetria, caudas pesadas ou outliers).
                    </li>
                    <li>
                      <strong>Gráfico de Probabilidade Normal:</strong> Se os pontos formarem uma linha reta dentro das bandas de confiança de 95%, a distribuição é normal. Pontos que se afastam ou fazem curvas nas extremidades indicam desvio de normalidade.
                    </li>
                  </ul>
                </div>

                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  {histogramResult ? (
                    <ExportableChartCard
                      title="Histograma com Curva Normal N(x̄, s²)"
                      subtitle="Frequência empírica vs. teórica gaussiana"
                      filenameBase="histograma-curva-normal"
                    >
                      <HistogramWithNormalCurveChart result={histogramResult} height={240} />
                    </ExportableChartCard>
                  ) : null}
                  {qqResult ? (
                    <ExportableChartCard
                      title="Gráfico de Probabilidade Normal (Q-Q)"
                      subtitle="Posições de Blom vs. quantis teóricos com IC de 95%"
                      filenameBase="qq-plot-normalidade"
                    >
                      <NormalProbabilityPlotChart result={qqResult} outlierIndices={outlierIndices} height={240} />
                    </ExportableChartCard>
                  ) : null}
                </div>
              </div>
            ) : null}

            {analysis.qc.anova ? (
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800 lg:col-span-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                  <span>ANOVA de um fator (nível)</span>
                  <HelpTerm topic="degrees_of_freedom" />
                </p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="text-left text-ink-500">
                        <th className="border-b border-ink-200 px-2 py-1">Fonte</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">gl</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">SQ</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">QM</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">F</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">p</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.qc.anova.rows.map((row) => (
                        <tr key={row.source}>
                          <td className="border-b border-ink-100 px-2 py-1">{row.source}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{row.df}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.ss)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.ms)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.f)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.p)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-1 text-[11px] text-ink-500">{analysis.qc.anova.interpretation}</p>
              </div>
            ) : null}

            {/* Pós-ANOVA: Comparações Múltiplas (Tukey–Kramer HSD & Dunnett) */}
            {(tukeyResult || dunnettResult) ? (
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 pb-2 dark:border-ink-800">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                      <span>Comparações múltiplas pós-ANOVA (Tukey HSD &amp; Dunnett)</span>
                      <HelpTerm topic="post_hoc_tukey_dunnett" />
                    </p>
                    <p className="text-[11px] text-ink-400">
                      Controle da taxa de erro familiar (FWER = 5%) — identifica exatamente quais níveis ou operadores diferem entre si ou de um controle.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {groupedByLevel.length >= 2 && groupedByAnalyst.length >= 2 ? (
                      <div className="inline-flex rounded-lg border border-ink-200 p-0.5 text-[11px] dark:border-ink-700">
                        <button
                          type="button"
                          onClick={() => setPostHocFactor('level')}
                          className={`rounded-md px-2 py-0.5 font-medium transition ${
                            effectivePostHocFactor === 'level'
                              ? 'bg-brand-600 text-white'
                              : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
                          }`}
                        >
                          Por Nível ({groupedByLevel.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPostHocFactor('analyst')}
                          className={`rounded-md px-2 py-0.5 font-medium transition ${
                            effectivePostHocFactor === 'analyst'
                              ? 'bg-brand-600 text-white'
                              : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
                          }`}
                        >
                          Por Analista/Op. ({groupedByAnalyst.length})
                        </button>
                      </div>
                    ) : null}
                    <div className="inline-flex rounded-lg border border-ink-200 p-0.5 text-[11px] dark:border-ink-700">
                      <button
                        type="button"
                        onClick={() => setPostHocMethod('tukey')}
                        className={`rounded-md px-2 py-0.5 font-medium transition ${
                          postHocMethod === 'tukey'
                            ? 'bg-sky-600 text-white'
                            : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
                        }`}
                      >
                        Tukey HSD (todos pares)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPostHocMethod('dunnett')}
                        className={`rounded-md px-2 py-0.5 font-medium transition ${
                          postHocMethod === 'dunnett'
                            ? 'bg-sky-600 text-white'
                            : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
                        }`}
                      >
                        Dunnett (vs. Controle)
                      </button>
                    </div>
                  </div>
                </div>

                {postHocMethod === 'tukey' && tukeyResult ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-medium text-ink-500">
                        Agrupamento por letras (CLD, α = 5%):
                      </span>
                      {tukeyResult.groups.map((g) => (
                        <span
                          key={g.group}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-50 px-2 py-1 text-[11px] dark:border-ink-700 dark:bg-ink-900/50"
                        >
                          <span className="font-semibold text-ink-800 dark:text-ink-100">{g.group}</span>
                          <span className="font-mono text-ink-500">x̄={fmt(g.mean)}</span>
                          <Badge tone="info" className="px-1.5 py-0 font-mono text-[10px]">
                            {g.letters}
                          </Badge>
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-400">
                      Grupos que compartilham ao menos uma letra não diferem estatisticamente entre si (q_crítico = {fmt(tukeyResult.qCrit, 3)}, gl_erro = {tukeyResult.dfError}, QM_erro = {fmt(tukeyResult.msError)}).
                    </p>
                    <div className="max-h-56 overflow-auto">
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="text-left text-ink-500">
                            <th className="border-b border-ink-200 px-2 py-1">Comparação</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">Diferença</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">q</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">p-valor</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">IC 95%</th>
                            <th className="border-b border-ink-200 px-2 py-1">Decisão</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tukeyResult.pairs.map((p) => (
                            <tr key={`${p.groupA}-${p.groupB}`}>
                              <td className="border-b border-ink-100 px-2 py-1 font-medium">
                                {p.groupA} vs. {p.groupB}
                              </td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(p.diff)}</td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(p.qStat, 3)}</td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(p.pValue, 4)}</td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">
                                [{fmt(p.ciLower)}; {fmt(p.ciUpper)}]
                              </td>
                              <td className="border-b border-ink-100 px-2 py-1">
                                <Badge tone={p.significant ? 'warning' : 'success'}>
                                  {p.significant ? 'Diferença signif.' : 'Não signif.'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}

                {postHocMethod === 'dunnett' && dunnettResult ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <label htmlFor="dunnett-control-select" className="text-[11px] font-medium text-ink-500">
                        Grupo de Controle / Referência:
                      </label>
                      <select
                        id="dunnett-control-select"
                        value={resolvedControl}
                        onChange={(e) => setDunnettControl(e.target.value)}
                        className="rounded-lg border border-ink-200 bg-white px-2 py-1 text-xs font-medium text-ink-800 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
                      >
                        {activePostHocGroups.map((g) => (
                          <option key={g.group} value={g.group}>
                            {g.group} (n={g.values.length})
                          </option>
                        ))}
                      </select>
                      <span className="text-[11px] text-ink-400">
                        d_crítico (bilateral, α = 5%) = <strong className="font-mono">{fmt(dunnettResult.dCrit, 3)}</strong> · gl_erro = {dunnettResult.dfError}
                      </span>
                    </div>
                    <div className="max-h-56 overflow-auto">
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="text-left text-ink-500">
                            <th className="border-b border-ink-200 px-2 py-1">Tratamento vs. Controle</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">Diferença</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">|t|</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">p-valor</th>
                            <th className="border-b border-ink-200 px-2 py-1 text-right">IC 95%</th>
                            <th className="border-b border-ink-200 px-2 py-1">Decisão</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dunnettResult.comparisons.map((c) => (
                            <tr key={c.treatment}>
                              <td className="border-b border-ink-100 px-2 py-1 font-medium">
                                {c.treatment} vs. {c.control}
                              </td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(c.diff)}</td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(c.tStat, 3)}</td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(c.pValue, 4)}</td>
                              <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">
                                [{fmt(c.ciLower)}; {fmt(c.ciUpper)}]
                              </td>
                              <td className="border-b border-ink-100 px-2 py-1">
                                <Badge tone={c.significant ? 'warning' : 'success'}>
                                  {c.significant ? 'Difere do controle' : 'Equivalente ao controle'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Diagnóstico de Pseudorréplica (Unidade Experimental vs. Amostral) */}
            {pseudorepDiagnostic.totalCells >= 2 ? (
              <div
                className={`rounded-xl border p-3 lg:col-span-2 ${
                  pseudorepDiagnostic.suspected
                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                    : 'border-ink-200 dark:border-ink-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-600 dark:text-ink-300">
                    <span>Diagnóstico de pseudorréplica (Unidade Experimental vs. Amostral)</span>
                    <HelpTerm topic="pseudoreplication" />
                  </p>
                  <Badge tone={pseudorepDiagnostic.suspected ? 'warning' : 'success'}>
                    {pseudorepDiagnostic.suspected ? 'Risco de pseudorréplica / resolução' : 'Réplicas compatíveis'}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-ink-600 dark:text-ink-300">
                  {pseudorepDiagnostic.message}
                </p>
                <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-ink-500">
                  <span>
                    Células analisadas: <strong className="font-mono">{pseudorepDiagnostic.totalCells}</strong>
                  </span>
                  <span>
                    Células com variância zero: <strong className="font-mono">{pseudorepDiagnostic.identicalCellsCount}</strong>
                  </span>
                  {pseudorepDiagnostic.icc !== null ? (
                    <span>
                      ICC (correlação intraclasse): <strong className="font-mono">{(pseudorepDiagnostic.icc * 100).toFixed(1)}%</strong>
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Diagnóstico de Ordem de Execução (Deriva Temporal) & Arraste (Carry-Over — Cap. 12) */}
            {carryOverDiagnostic ? (
              <div
                className={`rounded-xl border p-3 lg:col-span-2 ${
                  carryOverDiagnostic.status === 'warning'
                    ? 'border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/25'
                    : 'border-ink-200 dark:border-ink-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 pb-2 dark:border-ink-800">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-600 dark:text-ink-300">
                      <span>Ordem de execução, deriva temporal &amp; arraste (Carry-Over)</span>
                      <HelpTerm topic="carryover_order_effect" />
                    </p>
                    <p className="text-[11px] text-ink-400">
                      Avalia independência sequencial dos resíduos centrados por nível (e_t = y_t − ȳ_nível) ao longo da ordem real de ensaio (n = {carryOverDiagnostic.n}).
                    </p>
                  </div>
                  <Badge tone={carryOverDiagnostic.status === 'warning' ? 'warning' : 'success'}>
                    {carryOverDiagnostic.status === 'warning'
                      ? 'Dependência sequencial detectada'
                      : 'Ordem independente'}
                  </Badge>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-lg border border-ink-200/80 bg-white/70 p-2.5 text-xs dark:border-ink-800 dark:bg-ink-900/50">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                      Deriva por ordem (e_t vs. ordem)
                    </p>
                    {carryOverDiagnostic.orderDrift ? (
                      <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                        <p>
                          r = {fmt(carryOverDiagnostic.orderDrift.r, 3)} · p = {fmt(carryOverDiagnostic.orderDrift.pValue, 4)}
                        </p>
                        <p className="text-ink-500">
                          inclinação = {fmt(carryOverDiagnostic.orderDrift.slope, 4)} / corrida
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-400">Dados insuficientes</p>
                    )}
                  </div>

                  <div className="rounded-lg border border-ink-200/80 bg-white/70 p-2.5 text-xs dark:border-ink-800 dark:bg-ink-900/50">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                      Arraste / Carry-Over (e_t vs. y_&#123;t−1&#125;)
                    </p>
                    {carryOverDiagnostic.carryOver ? (
                      <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                        <p>
                          r = {fmt(carryOverDiagnostic.carryOver.r, 3)} · p = {fmt(carryOverDiagnostic.carryOver.pValue, 4)}
                        </p>
                        <p className="text-ink-500">
                          Δ (após alto − baixo) = {fmt(carryOverDiagnostic.carryOver.highLowDelta, 4)}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-400">Variação insuficiente em y_(t−1)</p>
                    )}
                  </div>

                  <div className="rounded-lg border border-ink-200/80 bg-white/70 p-2.5 text-xs dark:border-ink-800 dark:bg-ink-900/50">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                      Durbin–Watson &amp; Autocorrelação lag-1
                    </p>
                    {carryOverDiagnostic.durbinWatson !== null ? (
                      <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                        <p>
                          d = {fmt(carryOverDiagnostic.durbinWatson, 2)} · r₁ = {fmt(carryOverDiagnostic.lag1Autocorr, 3)}
                        </p>
                        <p className="text-ink-500">
                          {carryOverDiagnostic.autocorrStatus === 'independent'
                            ? 'Faixa independente (1,45–2,55)'
                            : carryOverDiagnostic.autocorrStatus === 'positive_autocorr'
                              ? 'Autocorrelação positiva (d < 1,45)'
                              : 'Autocorrelação negativa (d > 2,55)'}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-400">Resíduos constantes</p>
                    )}
                  </div>
                </div>

                {carryOverDiagnostic.warnings.length > 0 ? (
                  <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs text-amber-800 dark:text-amber-300">
                    {carryOverDiagnostic.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                    {carryOverDiagnostic.summary}
                  </p>
                )}

                {carryOverDiagnostic.points.length >= 5 ? (
                  <div className="mt-3">
                    <ExportableChartCard
                      title="Resíduos Centrados por Ordem de Execução"
                      subtitle="e_t = y_t − ȳ_nível vs. sequência real de ensaio (busca por deriva ou padrões cíclicos)"
                      filenameBase="residuos-ordem-execucao-carryover"
                    >
                      <ResidualPlot
                        data={carryOverDiagnostic.points.map((pt) => ({
                          x: pt.runOrder,
                          y: pt.residual,
                        }))}
                        height={180}
                      />
                    </ExportableChartCard>
                  </div>
                ) : null}
              </div>
            ) : null}

            {analysis.qc.iso5725 ? (
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800 lg:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                  ISO 5725-2 — precisão entre laboratórios / analistas e consistência de Mandel (h e k)
                </p>
                {analysis.qc.iso5725.poolingDecision?.pooled !== false ? (
                  <div className="mt-2 grid gap-2 sm:grid-cols-5">
                    <div><p className="text-[10px] uppercase text-ink-400">s_r</p><p className="font-mono text-xs">{fmt(analysis.qc.iso5725.pooled.sr)}</p></div>
                    <div><p className="text-[10px] uppercase text-ink-400">s_L</p><p className="font-mono text-xs">{fmt(analysis.qc.iso5725.pooled.sL)}</p></div>
                    <div><p className="text-[10px] uppercase text-ink-400">s_R</p><p className="font-mono text-xs">{fmt(analysis.qc.iso5725.pooled.sR)}</p></div>
                    <div><p className="text-[10px] uppercase text-ink-400">r (2,8·s_r)</p><p className="font-mono text-xs">{fmt(analysis.qc.iso5725.pooled.repeatabilityLimit)}</p></div>
                    <div><p className="text-[10px] uppercase text-ink-400">R (2,8·s_R)</p><p className="font-mono text-xs">{fmt(analysis.qc.iso5725.pooled.reproducibilityLimit)}</p></div>
                  </div>
                ) : (
                  <div className="mt-2 rounded-lg bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-300">
                    <p className="font-semibold">Agregação global suprimida (ISO 5725-2 Cl. 7)</p>
                    <p className="mt-0.5 text-[11px]">{analysis.qc.iso5725.poolingDecision?.reason ?? 'Dependência estatística entre desvio-padrão e concentração média.'}</p>
                  </div>
                )}
                {analysis.qc.iso5725.poolingDecision?.pooled && analysis.qc.iso5725.levels.length > 1 ? (
                  <p className="mt-1 text-[10px] text-ink-400">{analysis.qc.iso5725.poolingDecision.reason}</p>
                ) : null}
                <p className="mt-2 text-[11px] text-ink-500">{analysis.qc.iso5725.interpretation}</p>
                {analysis.qc.iso5725.levels.some((l) => l.labMeans.length > 0) ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="text-left text-ink-500">
                          <th className="border-b border-ink-200 px-2 py-1">Nível</th>
                          <th className="border-b border-ink-200 px-2 py-1">Lab / Analista</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">Média</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">DP</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">Mandel h</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">Mandel k</th>
                          <th className="border-b border-ink-200 px-2 py-1">Consistência</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysis.qc.iso5725.levels.flatMap((lvl) => {
                          const hCrit05 = lvl.p >= 3 ? mandelHCritical(lvl.p, 0.05) : null;
                          const hCrit01 = lvl.p >= 3 ? mandelHCritical(lvl.p, 0.01) : null;
                          const kCrit05 = lvl.p >= 2 && lvl.n >= 2 ? mandelKCritical(lvl.p, lvl.n, 0.05) : null;
                          const kCrit01 = lvl.p >= 2 && lvl.n >= 2 ? mandelKCritical(lvl.p, lvl.n, 0.01) : null;
                          return lvl.labMeans.map((lm) => {
                            const hOutlier = lm.hFlag || (hCrit01 !== null && Math.abs(lm.h) > hCrit01);
                            const hStraggler = !hOutlier && hCrit05 !== null && Math.abs(lm.h) > hCrit05;
                            const kOutlier = lm.kFlag || (kCrit01 !== null && lm.k > kCrit01);
                            const kStraggler = !kOutlier && kCrit05 !== null && lm.k > kCrit05;
                            const hasOutlier = hOutlier || kOutlier;
                            const hasStraggler = hStraggler || kStraggler;
                            const tags = [
                              hOutlier
                                ? `|h| > ${hCrit01 !== null ? fmt(hCrit01, 2) : '2'} (1%)`
                                : hStraggler && hCrit05 !== null
                                  ? `|h| > ${fmt(hCrit05, 2)} (5%)`
                                  : '',
                              kOutlier
                                ? `k > ${kCrit01 !== null ? fmt(kCrit01, 2) : '2'} (1%)`
                                : kStraggler && kCrit05 !== null
                                  ? `k > ${fmt(kCrit05, 2)} (5%)`
                                  : '',
                            ].filter(Boolean);
                            return (
                              <tr key={`${lvl.level}-${lm.lab}`}>
                                <td className="border-b border-ink-100 px-2 py-1">{lvl.level}</td>
                                <td className="border-b border-ink-100 px-2 py-1 font-medium">{lm.lab}</td>
                                <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(lm.mean)}</td>
                                <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(lm.sd)}</td>
                                <td
                                  className={`border-b border-ink-100 px-2 py-1 text-right font-mono ${
                                    hOutlier
                                      ? 'font-semibold text-rose-700 dark:text-rose-300'
                                      : hStraggler
                                        ? 'font-semibold text-amber-700 dark:text-amber-300'
                                        : ''
                                  }`}
                                >
                                  {fmt(lm.h)}
                                </td>
                                <td
                                  className={`border-b border-ink-100 px-2 py-1 text-right font-mono ${
                                    kOutlier
                                      ? 'font-semibold text-rose-700 dark:text-rose-300'
                                      : kStraggler
                                        ? 'font-semibold text-amber-700 dark:text-amber-300'
                                        : ''
                                  }`}
                                >
                                  {fmt(lm.k)}
                                </td>
                                <td className="border-b border-ink-100 px-2 py-1">
                                  {hasOutlier || hasStraggler ? (
                                    <Badge tone={hasOutlier ? 'danger' : 'warning'}>{tags.join(' · ')}</Badge>
                                  ) : (
                                    <Badge tone="success">Consistente</Badge>
                                  )}
                                </td>
                              </tr>
                            );
                          });
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {analysis.qc.iso5725.warnings.length ? (
                  <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-amber-700 dark:text-amber-300">
                    {analysis.qc.iso5725.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                ) : null}
                {mandelCharts ? (
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <ExportableChartCard
                      title="Estatística de Mandel h (Entre-Grupos)"
                      subtitle="Consistência entre médias com limites 95% e 99%"
                      filenameBase="mandel-h-consistencia"
                    >
                      <MandelConsistencyPlotChart chart={mandelCharts.hChart} height={220} />
                    </ExportableChartCard>
                    <ExportableChartCard
                      title="Estatística de Mandel k (Dentro dos Grupos)"
                      subtitle="Consistência de dispersão interna com limites 95% e 99%"
                      filenameBase="mandel-k-consistencia"
                    >
                      <MandelConsistencyPlotChart chart={mandelCharts.kChart} height={220} />
                    </ExportableChartCard>
                  </div>
                ) : null}
              </div>
            ) : null}

            {calibration ? (
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800 lg:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Regressão linear</p>
                <p className="mt-1 font-mono text-xs">
                  y = {fmt(calibration.intercept)} + {fmt(calibration.slope)}·x · R² = {fmt(calibration.r2)} · s_yx = {fmt(calibration.syx)}
                </p>
                <div className="mt-2 grid gap-3 lg:grid-cols-2">
                  {analysis.qc.calibrationChart ? (
                    <ExportableChartCard
                      title="Curva de Calibração / Regressão"
                      subtitle="Pontos experimentais e reta linear ajustada"
                      filenameBase="regressao-linear-calibracao"
                    >
                      <ScatterPlot
                        data={analysis.qc.calibrationChart.data
                          .map((point) => ({ x: Number(point.x), y: Number(point.y) }))
                          .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))}
                        xLabel={analysis.qc.calibrationChart.xLabel}
                        yLabel={analysis.qc.calibrationChart.yLabel}
                        height={210}
                      />
                    </ExportableChartCard>
                  ) : null}
                  {analysis.qc.residualChart ? (
                    <ExportableChartCard
                      title="Gráfico de Resíduos"
                      subtitle="Dispersão residual ao redor do zero"
                      filenameBase="residuos-regressao"
                    >
                      <ResidualPlot
                        data={analysis.qc.residualChart.data
                          .map((point) => ({ x: Number(point.x), y: Number(point.y) }))
                          .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))}
                        height={210}
                      />
                    </ExportableChartCard>
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      {!attribute ? (
        <Card>
          <CardHeader title="Por nível" description="Médias e dispersões observadas em cada nível." />
          <div className="max-h-[360px] overflow-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nível</th>
                  <th className="text-right">n</th>
                  <th className="text-right">Média</th>
                  <th className="text-right">s</th>
                  <th className="text-right">CV</th>
                  <th className="text-right">Mín</th>
                  <th className="text-right">Máx</th>
                </tr>
              </thead>
              <tbody>
                {analysis.qc.byLevel.map((group) => (
                  <tr key={group.group}>
                    <td className="font-medium">{group.group}</td>
                    <td className="text-right font-mono text-xs">{group.stats.n}</td>
                    <td className="text-right font-mono text-xs">{fmt(group.stats.mean)}</td>
                    <td className="text-right font-mono text-xs">{fmt(group.stats.sd)}</td>
                    <td className="text-right font-mono text-xs">{group.stats.cv === null ? '—' : `${group.stats.cv.toFixed(2)}%`}</td>
                    <td className="text-right font-mono text-xs">{fmt(group.stats.min)}</td>
                    <td className="text-right font-mono text-xs">{fmt(group.stats.max)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {!attribute ? <DoeAdvancedLabCard measurements={measurements} /> : null}

      <ExplainableDecisionDrawer
        isOpen={Boolean(selectedDecision)}
        onClose={() => setSelectedDecision(null)}
        data={selectedDecision}
      />
    </>
  );
}
