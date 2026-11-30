/**
 * Painel Orientativo de Teoria & Impacto das Decisões em cada etapa do fluxo.
 *
 * - `DecisionGuidePanel`: aparece no topo de cada etapa do wizard (Etapas 1–7) e
 *   de cada aba de Análise, explicando o que o usuário está decidindo, a teoria por
 *   trás, o impacto prático se a escolha for inadequada e a orientação normativa.
 * - `LiveDecisionImpact`: faixa dinâmica colocada junto a seletores críticos
 *   (Família do Método, Tipo de Delineamento, Regra de Decisão ILAC G8, Modelagem
 *   Destrutiva) que reage instantaneamente à opção selecionada.
 */

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Info,
  Sparkles,
} from 'lucide-react';
import { DECISION_GUIDES, type DecisionGuideId } from '../lib/decisionGuides';
import { STATISTICAL_GLOSSARY, type GlossaryTopicId } from '../lib/statisticalGlossary';
import { HelpTerm, useStatisticalHelp } from './StatisticalHelp';
import { Badge } from './ui';

const STORAGE_KEY = 'validametodo.decisionGuideOpen';

function readInitialOpen(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function DecisionGuidePanel({
  guideId,
  compact = false,
}: {
  guideId: DecisionGuideId;
  compact?: boolean;
}) {
  const guide = DECISION_GUIDES[guideId];
  const { openGlossary } = useStatisticalHelp();
  const [open, setOpen] = useState<boolean>(readInitialOpen);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, open ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [open]);

  if (!guide) return null;

  return (
    <div className="rounded-2xl border border-brand-200/80 bg-gradient-to-br from-brand-50/70 via-white to-sky-50/50 shadow-xs dark:border-brand-900/60 dark:from-brand-950/35 dark:via-ink-900 dark:to-sky-950/20">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-brand-50/50 dark:hover:bg-brand-950/30 rounded-2xl"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-xs dark:bg-brand-500">
            <Compass className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-ink-900 dark:text-white">
                {guide.title}
              </span>
              <Badge tone="brand" className="text-[10px]">
                {guide.decisions.length}{' '}
                {guide.decisions.length === 1 ? 'decisão-chave' : 'decisões-chave'}
              </Badge>
            </div>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-600 dark:text-ink-300">
              {guide.purpose}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-brand-200 bg-white px-2.5 py-1 text-[11px] font-medium text-brand-700 dark:border-brand-800 dark:bg-ink-900 dark:text-brand-300">
          <span>{open ? 'Recolher guia' : 'Ver teoria e impactos'}</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open ? (
        <div className="space-y-3 border-t border-brand-100 px-4 pb-4 pt-3 dark:border-brand-900/50">
          <div
            className={`grid gap-2.5 ${
              compact || guide.decisions.length === 1
                ? 'grid-cols-1'
                : 'md:grid-cols-2'
            }`}
          >
            {guide.decisions.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-ink-200/80 bg-white/90 p-3 text-xs shadow-2xs dark:border-ink-800 dark:bg-ink-900/80"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-ink-900 dark:text-white">
                      <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand-100 font-mono text-[10px] font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                        {idx + 1}
                      </span>
                      {item.decision}
                    </p>
                    {item.helpTopic ? (
                      <HelpTerm
                        topic={item.helpTopic}
                        label="Teoria"
                        className="shrink-0 bg-brand-50/70 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                      />
                    ) : null}
                  </div>

                  <p className="text-[11px] leading-relaxed text-ink-600 dark:text-ink-300">
                    <strong className="text-ink-700 dark:text-ink-200">Fundamento: </strong>
                    {item.theory}
                  </p>

                  <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="h-3 w-3 shrink-0" /> Impacto no estudo:
                    </span>{' '}
                    {item.impactIfWrong}
                  </div>
                </div>

                <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-emerald-50/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    <strong className="font-semibold">Orientação: </strong>
                    {item.recommendation}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-100/80 pt-2.5 text-[11px] dark:border-brand-900/50">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-ink-500">Aprofundar teoria (?):</span>
              {guide.quickTopics.map((topicId) => (
                <HelpTerm
                  key={topicId}
                  topic={topicId}
                  label={STATISTICAL_GLOSSARY[topicId].title}
                  className="border border-ink-200 bg-white dark:border-ink-700 dark:bg-ink-900"
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[10px] text-ink-400">
                Base normativa: {guide.normativeBasis}
              </span>
              <button
                type="button"
                onClick={openGlossary}
                className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline dark:text-brand-300"
              >
                <BookOpen className="h-3.5 w-3.5" /> Glossário ({Object.keys(STATISTICAL_GLOSSARY).length} temas)
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Faixa dinâmica que explica em tempo real o efeito teórico e prático da opção
 * atualmente selecionada pelo usuário em um ponto crítico de decisão.
 */
export function LiveDecisionImpact({
  title,
  theory,
  impact,
  tone = 'info',
  helpTopic,
}: {
  title: string;
  theory: string;
  impact: string;
  tone?: 'info' | 'warning' | 'success';
  helpTopic?: GlossaryTopicId;
}) {
  const styles =
    tone === 'warning'
      ? 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100'
      : tone === 'success'
        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100'
        : 'border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100';

  const Icon = tone === 'warning' ? AlertTriangle : tone === 'success' ? Sparkles : Info;

  return (
    <div className={`rounded-xl border p-3 text-xs leading-relaxed ${styles}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 font-semibold">
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span>Impacto da escolha atual: {title}</span>
        </p>
        {helpTopic ? <HelpTerm topic={helpTopic} label="Ver teoria completa" /> : null}
      </div>
      <p className="mt-1 text-[11px] opacity-90">
        <strong>O que o modelo faz:</strong> {theory}
      </p>
      <p className="mt-0.5 text-[11px] opacity-90">
        <strong>Impacto prático no estudo:</strong> {impact}
      </p>
    </div>
  );
}
