/**
 * Laboratório Interativo DOE Avançado: ANCOVA (Caps. 9–10) & Split-Plot (Cap. 8).
 *
 * Permite:
 * 1. Executar ANCOVA diretamente sobre as medições da validação atual (usando
 *    Temperatura, Umidade, Velocidade, Valor de Referência ou Ordem como covariável)
 *    ou sobre dados CSV colados / exemplo demonstrativo;
 * 2. Executar ANOVA Split-Plot de 2 estratos de erro (Erro A de Parcela Principal vs.
 *    Erro B de Subparcela) em estudos de robustez com fatores difíceis de alterar.
 */

import { useMemo, useState } from 'react';
import { FlaskConical, Layers, Sparkles } from 'lucide-react';
import type { Measurement } from '../../../lib/types';
import { fmt } from '../../../stats/distributions';
import {
  analyzeAncova,
  analyzeSplitPlot,
  type AncovaObservation,
  type SplitPlotObservation,
} from '../../../stats/splitPlotAncova';
import { Alert, Badge, Button, Card, CardBody, CardHeader } from '../../../components/ui';
import { HelpTerm } from '../../../components/StatisticalHelp';

const DEMO_ANCOVA_CSV = `grupo,x,y
Operador_1,20.0,130.1
Operador_1,22.0,132.9
Operador_1,24.0,136.0
Operador_1,26.0,138.9
Operador_2,19.0,130.4
Operador_2,21.0,133.6
Operador_2,23.0,136.5
Operador_2,25.0,139.5
Operador_3,20.0,130.3
Operador_3,22.0,133.1
Operador_3,24.0,136.2
Operador_3,26.0,139.2`;

const DEMO_SPLIT_PLOT_CSV = `bloco,parcela_principal,subparcela,valor
Dia_1,Temp_30C,pH_6.5,98.2
Dia_1,Temp_30C,pH_7.0,100.1
Dia_1,Temp_30C,pH_7.5,102.0
Dia_1,Temp_40C,pH_6.5,94.0
Dia_1,Temp_40C,pH_7.0,96.1
Dia_1,Temp_40C,pH_7.5,98.0
Dia_2,Temp_30C,pH_6.5,96.1
Dia_2,Temp_30C,pH_7.0,98.3
Dia_2,Temp_30C,pH_7.5,100.2
Dia_2,Temp_40C,pH_6.5,100.2
Dia_2,Temp_40C,pH_7.0,102.0
Dia_2,Temp_40C,pH_7.5,104.1
Dia_3,Temp_30C,pH_6.5,98.6
Dia_3,Temp_30C,pH_7.0,100.4
Dia_3,Temp_30C,pH_7.5,102.5
Dia_3,Temp_40C,pH_6.5,95.7
Dia_3,Temp_40C,pH_7.0,97.6
Dia_3,Temp_40C,pH_7.5,99.5`;

function parseAncovaCsv(raw: string): AncovaObservation[] {
  const rows: AncovaObservation[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/[,;\t]/).map((s) => s.trim());
    if (parts.length < 3) continue;
    const x = Number(parts[1].replace(',', '.'));
    const y = Number(parts[2].replace(',', '.'));
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    rows.push({ group: parts[0], x, y });
  }
  return rows;
}

function parseSplitPlotCsv(raw: string): SplitPlotObservation[] {
  const rows: SplitPlotObservation[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/[,;\t]/).map((s) => s.trim());
    if (parts.length < 4) continue;
    const value = Number(parts[3].replace(',', '.'));
    if (!Number.isFinite(value)) continue;
    rows.push({
      block: parts[0],
      wholePlot: parts[1],
      subPlot: parts[2],
      value,
    });
  }
  return rows;
}

type CovariateKey = 'temperature' | 'humidity' | 'testSpeed' | 'refValue' | 'runOrder';

export function DoeAdvancedLabCard({ measurements }: { measurements: Measurement[] }) {
  const [mode, setMode] = useState<'ancova' | 'split_plot'>('ancova');

  // ANCOVA state
  const [ancovaSource, setAncovaSource] = useState<'validation' | 'csv'>('validation');
  const [groupField, setGroupField] = useState<'level' | 'analyst' | 'day'>('level');
  const [covField, setCovField] = useState<CovariateKey>('runOrder');
  const [ancovaCsv, setAncovaCsv] = useState(DEMO_ANCOVA_CSV);

  // Split-Plot state
  const [splitPlotCsv, setSplitPlotCsv] = useState(DEMO_SPLIT_PLOT_CSV);

  const validationAncovaObs = useMemo<AncovaObservation[]>(() => {
    const obs: AncovaObservation[] = [];
    for (const m of measurements) {
      if (m.value === null || !Number.isFinite(m.value)) continue;
      const g =
        groupField === 'analyst'
          ? (m.analyst ?? '').trim()
          : groupField === 'day'
            ? (m.day ?? '').trim()
            : (m.level ?? '').trim();
      if (!g) continue;

      let x: number | null = null;
      if (covField === 'temperature') x = m.condition?.temperature ?? null;
      else if (covField === 'humidity') x = m.condition?.humidity ?? null;
      else if (covField === 'testSpeed') x = m.condition?.testSpeed ?? null;
      else if (covField === 'refValue') x = m.refValue ?? m.referenceValue ?? null;
      else if (covField === 'runOrder') x = Number.isFinite(m.runOrder) ? m.runOrder : null;

      if (x === null || !Number.isFinite(x)) continue;
      obs.push({ group: g, x, y: m.value });
    }
    return obs;
  }, [measurements, groupField, covField]);

  const activeAncovaObs = useMemo(
    () => (ancovaSource === 'validation' ? validationAncovaObs : parseAncovaCsv(ancovaCsv)),
    [ancovaSource, validationAncovaObs, ancovaCsv],
  );

  const ancovaResult = useMemo(() => analyzeAncova(activeAncovaObs, 0.05), [activeAncovaObs]);

  const splitPlotObs = useMemo(() => parseSplitPlotCsv(splitPlotCsv), [splitPlotCsv]);
  const splitPlotResult = useMemo(() => analyzeSplitPlot(splitPlotObs, 0.05), [splitPlotObs]);

  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-1.5">
            <span>Laboratório DOE Avançado: ANCOVA &amp; Split-Plot</span>
            <HelpTerm topic="split_plot_ancova" />
          </span>
        }
        description="Análise de covariância (redução de erro residual via covariável contínua) e ANOVA Split-Plot de dois estratos de erro (parcelas subdivididas)."
        icon={<Layers className="h-4 w-4" />}
        action={
          <div className="inline-flex rounded-lg border border-ink-200 p-0.5 text-xs dark:border-ink-700">
            <button
              type="button"
              onClick={() => setMode('ancova')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                mode === 'ancova'
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
              }`}
            >
              ANCOVA (Covariável)
            </button>
            <button
              type="button"
              onClick={() => setMode('split_plot')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                mode === 'split_plot'
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
              }`}
            >
              Split-Plot (2 Estratos)
            </button>
          </div>
        }
      />

      <CardBody className="space-y-4">
        {mode === 'ancova' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-200 bg-ink-50/60 p-3 dark:border-ink-800 dark:bg-ink-900/40">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="inline-flex rounded-lg border border-ink-200 bg-white p-0.5 dark:border-ink-700 dark:bg-ink-900">
                  <button
                    type="button"
                    onClick={() => setAncovaSource('validation')}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                      ancovaSource === 'validation'
                        ? 'bg-sky-600 text-white'
                        : 'text-ink-600 dark:text-ink-300'
                    }`}
                  >
                    Dados desta validação ({validationAncovaObs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAncovaSource('csv')}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                      ancovaSource === 'csv'
                        ? 'bg-sky-600 text-white'
                        : 'text-ink-600 dark:text-ink-300'
                    }`}
                  >
                    CSV / Exemplo interativo
                  </button>
                </div>

                {ancovaSource === 'validation' ? (
                  <>
                    <label className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                      <span>Grupo:</span>
                      <select
                        value={groupField}
                        onChange={(e) => setGroupField(e.target.value as 'level' | 'analyst' | 'day')}
                        className="rounded-md border border-ink-200 bg-white px-2 py-1 text-xs font-medium text-ink-800 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
                      >
                        <option value="level">Nível</option>
                        <option value="analyst">Analista / Operador</option>
                        <option value="day">Dia / Corrida</option>
                      </select>
                    </label>
                    <label className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                      <span>Covariável (X):</span>
                      <select
                        value={covField}
                        onChange={(e) => setCovField(e.target.value as CovariateKey)}
                        className="rounded-md border border-ink-200 bg-white px-2 py-1 text-xs font-medium text-ink-800 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
                      >
                        <option value="runOrder">Ordem de execução</option>
                        <option value="temperature">Temperatura (°C)</option>
                        <option value="humidity">Umidade (%)</option>
                        <option value="testSpeed">Velocidade de ensaio</option>
                        <option value="refValue">Valor de referência</option>
                      </select>
                    </label>
                  </>
                ) : null}
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setAncovaSource('csv');
                  setAncovaCsv(DEMO_ANCOVA_CSV);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" /> Exemplo (Temperatura como covariável)
              </Button>
            </div>

            {ancovaSource === 'csv' ? (
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-ink-500">
                  Dados ANCOVA (CSV com colunas <code>grupo,x,y</code> — separador vírgula, ponto e vírgula ou tab):
                </label>
                <textarea
                  value={ancovaCsv}
                  onChange={(e) => setAncovaCsv(e.target.value)}
                  rows={5}
                  className="w-full rounded-xl border border-ink-200 bg-white p-2.5 font-mono text-xs text-ink-800 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
                />
              </div>
            ) : null}

            {ancovaResult ? (
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-ink-200 p-2.5 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Redução de MS_E vs. ANOVA</p>
                    <p
                      className={`font-mono text-base font-semibold ${
                        ancovaResult.mseReductionPct > 10
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-ink-800 dark:text-ink-100'
                      }`}
                    >
                      {ancovaResult.mseReductionPct >= 0 ? '−' : '+'}
                      {Math.abs(ancovaResult.mseReductionPct).toFixed(1)}%
                    </p>
                    <p className="font-mono text-[10px] text-ink-400">
                      {fmt(ancovaResult.unadjustedAnovaMsError)} → {fmt(ancovaResult.ancovaMsError)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-2.5 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Inclinação Comum (β̂)</p>
                    <p className="font-mono text-base font-semibold">{fmt(ancovaResult.commonSlope, 4)}</p>
                    <p className="text-[10px] text-ink-400">
                      R² intra-grupo = {(ancovaResult.r2WithinCovariate * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-2.5 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Homogeneidade de Inclinações</p>
                    <div className="mt-1">
                      <Badge tone={ancovaResult.homogeneityOfSlopes.homogeneous ? 'success' : 'danger'}>
                        {ancovaResult.homogeneityOfSlopes.homogeneous
                          ? `Paralelas (p=${fmt(ancovaResult.homogeneityOfSlopes.pValue, 3)})`
                          : `Violada (p=${fmt(ancovaResult.homogeneityOfSlopes.pValue, 4)})`}
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-400">
                      F({ancovaResult.homogeneityOfSlopes.dfNum},{ancovaResult.homogeneityOfSlopes.dfDen}) ={' '}
                      {fmt(ancovaResult.homogeneityOfSlopes.fStat, 2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-2.5 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Ponto de Ajuste (x̄ global)</p>
                    <p className="font-mono text-base font-semibold">{fmt(ancovaResult.grandMeanX, 3)}</p>
                    <p className="text-[10px] text-ink-400">
                      n = {ancovaResult.n} · {ancovaResult.k} grupos
                    </p>
                  </div>
                </div>

                {ancovaResult.warnings.length > 0 ? (
                  <Alert tone="warning" title="Avisos da ANCOVA">
                    <ul className="list-disc space-y-1 pl-4 text-xs">
                      {ancovaResult.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Alert>
                ) : null}

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="text-left text-ink-500">
                        <th className="border-b border-ink-200 px-2 py-1">Fonte de Variação (SS Tipo III)</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">gl</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">SQ</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">QM</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">F</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">p-valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ancovaResult.rows.map((row) => (
                        <tr key={row.source}>
                          <td className="border-b border-ink-100 px-2 py-1 font-medium">{row.source}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{row.df}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.ss)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.ms)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.f, 3)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">
                            {row.p !== null ? (
                              <span className={row.significant ? 'font-semibold text-amber-700 dark:text-amber-300' : ''}>
                                {fmt(row.p, 4)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    Médias Ajustadas (LS-Means em x̄ = {fmt(ancovaResult.grandMeanX, 3)})
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="text-left text-ink-500">
                          <th className="border-b border-ink-200 px-2 py-1">Grupo</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">n</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">x̄ grupo</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">Média Bruta</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">LS-Mean (Ajustada)</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">EP</th>
                          <th className="border-b border-ink-200 px-2 py-1 text-right">IC 95%</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ancovaResult.adjustedMeans.map((m) => (
                          <tr key={m.group}>
                            <td className="border-b border-ink-100 px-2 py-1 font-medium">{m.group}</td>
                            <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{m.n}</td>
                            <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(m.meanX, 3)}</td>
                            <td className="border-b border-ink-100 px-2 py-1 text-right font-mono text-ink-400">
                              {fmt(m.unadjustedMeanY)}
                            </td>
                            <td className="border-b border-ink-100 px-2 py-1 text-right font-mono font-semibold text-brand-700 dark:text-brand-300">
                              {fmt(m.adjustedMeanY)}
                            </td>
                            <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(m.seAdjusted, 4)}</td>
                            <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">
                              [{fmt(m.ciLower)}; {fmt(m.ciUpper)}]
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p className="text-xs text-ink-500">{ancovaResult.summary}</p>
              </div>
            ) : (
              <Alert tone="info" title="Dados insuficientes para ANCOVA nesta seleção">
                São necessários ao menos 2 grupos (cada um com ≥ 2 medições) e variação na covariável X selecionada.
                Selecione outra covariável ou clique em <strong>Exemplo (Temperatura como covariável)</strong> acima.
              </Alert>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink-500">
                Cole os resultados de um experimento de robustez com restrição de aleatorização no formato{' '}
                <code>bloco,parcela_principal,subparcela,valor</code>:
              </p>
              <Button size="sm" variant="outline" onClick={() => setSplitPlotCsv(DEMO_SPLIT_PLOT_CSV)}>
                <FlaskConical className="h-3.5 w-3.5" /> Restaurar exemplo (Temp × pH)
              </Button>
            </div>
            <textarea
              value={splitPlotCsv}
              onChange={(e) => setSplitPlotCsv(e.target.value)}
              rows={6}
              className="w-full rounded-xl border border-ink-200 bg-white p-2.5 font-mono text-xs text-ink-800 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
            />

            {splitPlotResult ? (
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-2.5 dark:border-rose-900/50 dark:bg-rose-950/20">
                    <p className="text-[10px] uppercase tracking-wide text-rose-700 dark:text-rose-300">
                      Estrato 1 — Erro A (Parcela Principal)
                    </p>
                    <p className="font-mono text-sm font-semibold">
                      MS_EA = {fmt(splitPlotResult.msErrorA, 4)} (ν = {splitPlotResult.dfErrorA})
                    </p>
                    <p className="text-[11px] text-ink-500">
                      Fator A: F = {fmt(splitPlotResult.wholePlotF, 2)} · p = {fmt(splitPlotResult.wholePlotP, 4)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <p className="text-[10px] uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Estrato 2 — Erro B (Subparcela)
                    </p>
                    <p className="font-mono text-sm font-semibold">
                      MS_EB = {fmt(splitPlotResult.msErrorB, 4)} (ν = {splitPlotResult.dfErrorB})
                    </p>
                    <p className="text-[11px] text-ink-500">
                      Fator B: F = {fmt(splitPlotResult.subPlotF, 2)} · p = {fmt(splitPlotResult.subPlotP, 4)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-ink-200 p-2.5 dark:border-ink-800">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">
                      Comparação vs. ANOVA Ingênua (Fator A)
                    </p>
                    <p className="font-mono text-sm font-semibold">
                      F_ingênuo = {fmt(splitPlotResult.naiveWholePlotF, 2)} (p = {fmt(splitPlotResult.naiveWholePlotP, 4)})
                    </p>
                    <p className="text-[11px] text-ink-500">
                      Se ignorasse Split-Plot (usando Erro B)
                    </p>
                  </div>
                </div>

                {splitPlotResult.warnings.length > 0 ? (
                  <Alert tone="warning" title="Diagnóstico Split-Plot & Graus de Liberdade">
                    <ul className="list-disc space-y-1 pl-4 text-xs">
                      {splitPlotResult.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Alert>
                ) : null}

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="text-left text-ink-500">
                        <th className="border-b border-ink-200 px-2 py-1">Fonte de Variação</th>
                        <th className="border-b border-ink-200 px-2 py-1">Estrato / Erro</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">gl</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">SQ</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">QM</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">F</th>
                        <th className="border-b border-ink-200 px-2 py-1 text-right">p-valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {splitPlotResult.rows.map((row) => (
                        <tr
                          key={row.source}
                          className={
                            row.source.startsWith('Erro')
                              ? 'bg-ink-50/70 font-medium dark:bg-ink-900/50'
                              : ''
                          }
                        >
                          <td className="border-b border-ink-100 px-2 py-1 font-medium">{row.source}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-ink-500">{row.errorTerm}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{row.df}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.ss)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.ms)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">{fmt(row.f, 3)}</td>
                          <td className="border-b border-ink-100 px-2 py-1 text-right font-mono">
                            {row.p !== null ? (
                              <Badge tone={row.significant ? 'warning' : 'success'}>
                                {fmt(row.p, 4)}
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-ink-500">{splitPlotResult.summary}</p>
              </div>
            ) : (
              <Alert tone="info" title="Formato Split-Plot inválido ou incompleto">
                Informe pelo menos 2 blocos, 2 níveis de Parcela Principal (Fator A) e 2 níveis de Subparcela (Fator B) com valores numéricos.
              </Alert>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
