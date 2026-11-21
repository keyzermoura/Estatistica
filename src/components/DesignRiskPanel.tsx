import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Gauge,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { DesignRiskAssessment, DofRiskLevel } from '../stats/designRisk';
import type { GlossaryTopicId } from '../lib/statisticalGlossary';
import { HelpTerm, useStatisticalHelp } from './StatisticalHelp';
import { Badge, Button, Card, CardBody, CardHeader } from './ui';

const RISK_META: Record<
  DofRiskLevel,
  {
    label: string;
    badgeTone: 'danger' | 'warning' | 'success' | 'brand';
    barClass: string;
    bannerClass: string;
  }
> = {
  critical: {
    label: 'Risco Crítico de GL',
    badgeTone: 'danger',
    barClass: 'bg-rose-500',
    bannerClass:
      'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-100',
  },
  warning: {
    label: 'Atenção aos GL',
    badgeTone: 'warning',
    barClass: 'bg-amber-500',
    bannerClass:
      'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-100',
  },
  adequate: {
    label: 'GL Adequados',
    badgeTone: 'success',
    barClass: 'bg-emerald-500',
    bannerClass:
      'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-100',
  },
  robust: {
    label: 'Espaço Amostral Robusto',
    badgeTone: 'brand',
    barClass: 'bg-brand-600',
    bannerClass:
      'border-brand-200 bg-brand-50/80 text-brand-900 dark:border-brand-900/70 dark:bg-brand-950/40 dark:text-brand-100',
  },
};

function fmtDof(dof: number): string {
  if (!Number.isFinite(dof)) return '∞';
  return Number.isInteger(dof) ? String(dof) : dof.toFixed(1).replace('.', ',');
}

export function DesignRiskPanel({ assessment }: { assessment: DesignRiskAssessment }) {
  const { openGlossary } = useStatisticalHelp();
  const meta = RISK_META[assessment.overallRisk];

  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-1.5">
            <span>Diagnóstico de Espaço Amostral & Risco de Graus de Liberdade (GL)</span>
            <HelpTerm topic="degrees_of_freedom" />
          </span>
        }
        description="Avaliação preventiva antes da coleta em bancada. Clique em qualquer ícone (?) para consultar a teoria completa e o impacto no estudo."
        icon={<Gauge className="h-4 w-4" />}
        action={
          <div className="flex items-center gap-2">
            <Badge tone={meta.badgeTone}>{meta.label}</Badge>
            <Button variant="outline" size="sm" onClick={openGlossary}>
              <BookOpen className="h-3.5 w-3.5" /> Glossário (?)
            </Button>
          </div>
        }
      />

      <CardBody className="space-y-4">
        {/* Banner de diagnóstico principal */}
        <div className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${meta.bannerClass}`}>
          {assessment.overallRisk === 'critical' || assessment.overallRisk === 'warning' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold">{assessment.headline}</p>
            {assessment.designType === 'nested_destructive' ? (
              <p className="opacity-85">
                Em ensaios destrutivos aninhados, o modelo depende simultaneamente de ν_E (corpos de prova),
                ν_B(A) (amostras/operador) e ν_A (operadores).{' '}
                <HelpTerm topic="nested_destructive" label="Entender ANOVA destrutiva" />
              </p>
            ) : assessment.designType === 'gage_rr' ? (
              <p className="opacity-85">
                No Gage R&R dimensional, ν_A (operadores) e ν_P (peças) costumam ser os principais detratores da
                incerteza e do %GRR mesmo quando o N total é alto.{' '}
                <HelpTerm topic="gage_rr_crossed" label="Entender Gage R&R" />
              </p>
            ) : null}
          </div>
        </div>

        {/* KPIs traduzidos de risco */}
        {assessment.attributeRisk ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>Itens & Limítrofes</span>
                <HelpTerm topic="attribute_kappa_ci" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                {assessment.attributeRisk.samples} itens
              </p>
              <p className="text-[11px] text-ink-400">
                {assessment.attributeRisk.borderlineSamples} limítrofes ·{' '}
                {assessment.attributeRisk.raters} avaliadores × {assessment.attributeRisk.replicates} réplicas
              </p>
            </div>
            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>IC 95% p/ 90% de acerto</span>
                <HelpTerm topic="attribute_kappa_ci" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                {(assessment.attributeRisk.ciLower * 100).toFixed(1)}% –{' '}
                {(assessment.attributeRisk.ciUpper * 100).toFixed(1)}%
              </p>
              <p className="text-[11px] text-ink-400">Intervalo exato binomial (Clopper–Pearson)</p>
            </div>
            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>Margem de incerteza</span>
                <HelpTerm topic="attribute_kappa_ci" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                ±{assessment.attributeRisk.ciHalfWidthPct.toFixed(1)} p.p.
              </p>
              <p className="text-[11px] text-ink-400">Recomendado AIAG: N ≥ 30 a 50 itens</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>ν efetivo esperado</span>
                <HelpTerm topic="welch_satterthwaite" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                {assessment.effectiveDof !== null ? `ν = ${fmtDof(assessment.effectiveDof)}` : '—'}
              </p>
              <p className="text-[11px] text-ink-400">
                {assessment.expectedRelativeSdErrorPct !== null
                  ? `Erro relativo em s: ±${assessment.expectedRelativeSdErrorPct.toFixed(1)}%`
                  : 'Welch–Satterthwaite'}
              </p>
            </div>

            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>Fator k & inflação em U</span>
                <HelpTerm topic="coverage_factor_k" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                {assessment.expectedK !== null ? `k = ${assessment.expectedK.toFixed(2).replace('.', ',')}` : '—'}
              </p>
              <p className="text-[11px] text-ink-400">
                {assessment.uncertaintyInflationPct !== null
                  ? `+${assessment.uncertaintyInflationPct.toFixed(1)}% vs. normal (z = 1,96)`
                  : 'Distribuição t de Student'}
              </p>
            </div>

            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>Faixa real de σ (IC 95%)</span>
                <HelpTerm topic="chi2_sigma_ci" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                {assessment.sigmaCiMult
                  ? `${assessment.sigmaCiMult[0].toFixed(2).replace('.', ',')}× a ${assessment.sigmaCiMult[1].toFixed(2).replace('.', ',')}× s`
                  : '—'}
              </p>
              <p className="text-[11px] text-ink-400">Multiplicador χ² sobre o s medido</p>
            </div>

            <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-500">
                <span>Riscos α (Prod.) / β (Cons.)</span>
                <HelpTerm topic="power_alpha_beta" />
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-ink-900 dark:text-white">
                {(assessment.producerRiskAlpha * 100).toFixed(1)}% /{' '}
                {assessment.consumerRiskBeta !== null
                  ? `${(assessment.consumerRiskBeta * 100).toFixed(1)}%`
                  : '—'}
              </p>
              <p className="text-[11px] text-ink-400">
                {assessment.achievedPower !== null
                  ? `Poder estimado: ${(assessment.achievedPower * 100).toFixed(1)}%`
                  : 'Poder do teste de hipótese'}
              </p>
            </div>
          </div>
        )}

        {/* Tabela de decomposição de GL por fonte de variação */}
        {assessment.components.length > 0 ? (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                Decomposição de Graus de Liberdade por Componente
              </p>
              <span className="text-[10px] text-ink-400">
                Referência: 🔴 ≤ 3 · 🟡 4–9 · 🟢 10–14 · 🔵 ≥ 15
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-ink-200 dark:border-ink-800">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fonte de variação</th>
                    <th>Fórmula de ν</th>
                    <th className="w-[140px]">GL (ν)</th>
                    <th className="text-right">
                      <span className="inline-flex items-center gap-1">
                        k (95%) <HelpTerm topic="coverage_factor_k" />
                      </span>
                    </th>
                    <th className="text-right">
                      <span className="inline-flex items-center gap-1">
                        EP(s)/s <HelpTerm topic="chi2_sigma_ci" />
                      </span>
                    </th>
                    <th className="text-right">IC 95% de σ</th>
                  </tr>
                </thead>
                <tbody>
                  {assessment.components.map((comp) => {
                    const compMeta = RISK_META[comp.risk];
                    const barPct = Math.min(100, Math.round((comp.dof / 30) * 100));
                    return (
                      <tr key={comp.id}>
                        <td>
                          <div className="flex items-center gap-1">
                            <span className="font-medium text-ink-900 dark:text-ink-100">
                              {comp.label}
                            </span>
                            <HelpTerm topic={comp.helpTopic as GlossaryTopicId} />
                          </div>
                          <p className="text-[11px] text-ink-400">{comp.note}</p>
                        </td>
                        <td className="font-mono text-[11px] text-ink-500">{comp.formula}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                              <div
                                className={`h-full rounded-full transition-all ${compMeta.barClass}`}
                                style={{ width: `${Math.max(comp.dof > 0 ? 6 : 0, barPct)}%` }}
                              />
                            </div>
                            <Badge tone={compMeta.badgeTone}>ν = {fmtDof(comp.dof)}</Badge>
                          </div>
                        </td>
                        <td className="text-right font-mono text-xs">
                          {comp.kFactor !== null ? comp.kFactor.toFixed(2).replace('.', ',') : '—'}
                        </td>
                        <td className="text-right font-mono text-xs">
                          {comp.relativeSdErrorPct !== null
                            ? `±${comp.relativeSdErrorPct.toFixed(1)}%`
                            : '—'}
                        </td>
                        <td className="text-right font-mono text-xs whitespace-nowrap">
                          {comp.sigmaLowerMult !== null && comp.sigmaUpperMult !== null
                            ? `${comp.sigmaLowerMult.toFixed(2).replace('.', ',')}× – ${comp.sigmaUpperMult.toFixed(2).replace('.', ',')}×`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Recomendações acionáveis ("O que fazer neste cenário?") */}
        {assessment.recommendations.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              Estratégias Recomendadas para este Cenário
            </p>
            <div className="grid gap-2.5 md:grid-cols-2">
              {assessment.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-start gap-2.5 rounded-xl border border-ink-200 bg-ink-50/50 p-3 text-xs dark:border-ink-800 dark:bg-ink-900/50"
                >
                  <div className="mt-0.5 shrink-0">
                    {rec.kind === 'optimize' ? (
                      <TrendingUp className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    ) : rec.kind === 'mitigate' ? (
                      <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-semibold text-ink-900 dark:text-white">
                        {rec.title}
                      </span>
                      {rec.helpTopic ? (
                        <HelpTerm
                          topic={rec.helpTopic as GlossaryTopicId}
                          label="Ver teoria"
                        />
                      ) : null}
                    </div>
                    <p className="leading-relaxed text-ink-600 dark:text-ink-300">
                      {rec.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
