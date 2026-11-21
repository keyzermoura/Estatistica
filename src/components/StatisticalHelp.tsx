import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Search,
  Sigma,
  X,
} from 'lucide-react';
import {
  STATISTICAL_GLOSSARY,
  type GlossaryEntry,
  type GlossaryTopicId,
} from '../lib/statisticalGlossary';
import { Badge } from './ui';

interface StatisticalHelpContextValue {
  openTopic: (topic: GlossaryTopicId) => void;
  openGlossary: () => void;
  close: () => void;
}

const StatisticalHelpContext = createContext<StatisticalHelpContextValue | null>(null);

export function useStatisticalHelp(): StatisticalHelpContextValue {
  const ctx = useContext(StatisticalHelpContext);
  if (!ctx) {
    return {
      openTopic: () => {},
      openGlossary: () => {},
      close: () => {},
    };
  }
  return ctx;
}

/**
 * Botão inline de interrogação ("?") clicável ao lado de qualquer termo estatístico.
 * Exibe um resumo instantâneo no tooltip e abre o painel completo com teoria e impacto no estudo ao clicar.
 */
export function HelpTerm({
  topic,
  label,
  className = '',
}: {
  topic: GlossaryTopicId;
  label?: string;
  className?: string;
}) {
  const { openTopic } = useStatisticalHelp();
  const entry = STATISTICAL_GLOSSARY[topic];

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openTopic(topic);
      }}
      title={`${entry.title}: ${entry.summary} (Clique para abrir teoria completa e impacto no estudo)`}
      aria-label={`Ajuda sobre ${entry.title}`}
      className={`inline-flex items-center gap-1 rounded-full align-middle text-ink-400 transition hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:text-ink-400 dark:hover:bg-brand-950/60 dark:hover:text-brand-300 ${
        label ? 'px-1.5 py-0.5 text-[11px] font-medium' : 'p-0.5'
      } ${className}`}
    >
      <HelpCircle className="h-3.5 w-3.5 shrink-0" />
      {label ? <span>{label}</span> : null}
    </button>
  );
}

const ALL_ENTRIES: GlossaryEntry[] = Object.values(STATISTICAL_GLOSSARY);

function StatisticalHelpDrawer({
  isOpen,
  activeTopic,
  history,
  onSelectTopic,
  onBack,
  onShowAll,
  onClose,
}: {
  isOpen: boolean;
  activeTopic: GlossaryTopicId | null;
  history: GlossaryTopicId[];
  onSelectTopic: (topic: GlossaryTopicId) => void;
  onBack: () => void;
  onShowAll: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  if (!isOpen) return null;

  const entry = activeTopic ? STATISTICAL_GLOSSARY[activeTopic] : null;
  const filteredEntries = query.trim()
    ? ALL_ENTRIES.filter((item) => {
        const q = query.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.symbol?.toLowerCase().includes(q) ?? false)
        );
      })
    : ALL_ENTRIES;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-ink-950/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-8">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stat-help-title"
          className="flex w-screen max-w-lg flex-col bg-white shadow-2xl dark:bg-ink-900"
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4 dark:border-ink-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h2
                  id="stat-help-title"
                  className="text-sm font-semibold text-ink-900 dark:text-white"
                >
                  {entry ? 'Guia Estatístico & Metrológico' : 'Glossário Estatístico Completo'}
                </h2>
                <p className="text-[11px] text-ink-400">
                  Teoria, fórmulas, impacto no estudo e mitigação normativa
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-600 dark:hover:bg-ink-800 dark:hover:text-ink-200"
              aria-label="Fechar guia estatístico"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Barra de navegação interna */}
          <div className="flex items-center justify-between gap-2 border-b border-ink-100 bg-ink-50/70 px-6 py-2 text-xs dark:border-ink-800 dark:bg-ink-950/40">
            {entry ? (
              <>
                <div className="flex items-center gap-2">
                  {history.length > 0 ? (
                    <button
                      type="button"
                      onClick={onBack}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-600 hover:bg-ink-200/70 dark:text-ink-300 dark:hover:bg-ink-800"
                    >
                      <ArrowLeft className="h-3 w-3" /> Voltar
                    </button>
                  ) : null}
                  <Badge tone="brand">{entry.category}</Badge>
                </div>
                <button
                  type="button"
                  onClick={onShowAll}
                  className="text-[11px] font-medium text-brand-700 hover:underline dark:text-brand-300"
                >
                  Ver todos os {ALL_ENTRIES.length} termos
                </button>
              </>
            ) : (
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar termo (ex.: graus de liberdade, destrutivo, Gage R&R, fator fixo)..."
                  className="w-full rounded-lg border border-ink-200 bg-white py-1.5 pl-8 pr-3 text-xs text-ink-800 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
                />
              </div>
            )}
          </div>

          {/* Conteúdo */}
          <div className="flex-1 overflow-y-auto p-6 text-xs text-ink-700 dark:text-ink-200">
            {entry ? (
              <div className="space-y-5">
                {/* Título e Resumo */}
                <div className="rounded-xl border border-brand-200/70 bg-brand-50/50 p-4 dark:border-brand-900/60 dark:bg-brand-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink-900 dark:text-white">
                      {entry.title}
                    </h3>
                    {entry.symbol ? (
                      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-700 shadow-xs dark:bg-ink-900 dark:text-brand-300">
                        {entry.symbol}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 leading-relaxed text-ink-700 dark:text-ink-200">
                    {entry.summary}
                  </p>
                </div>

                {/* Teoria */}
                <div>
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    <Sigma className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                    Fundamentação Teórica
                  </h4>
                  <p className="leading-relaxed text-ink-600 dark:text-ink-300">{entry.theory}</p>
                  {entry.formula ? (
                    <div className="mt-2.5 rounded-lg border border-ink-200 bg-ink-50 p-3 font-mono text-[11px] text-ink-800 dark:border-ink-800 dark:bg-ink-950 dark:text-ink-200">
                      {entry.formula}
                    </div>
                  ) : null}
                </div>

                {/* Impacto no Estudo */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/30">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Impacto Prático no Estudo
                  </h4>
                  <p className="leading-relaxed text-amber-950 dark:text-amber-100">
                    {entry.impactOnStudy}
                  </p>
                </div>

                {/* Exemplo Prático */}
                <div className="rounded-xl border border-ink-200 bg-white p-3.5 dark:border-ink-800 dark:bg-ink-950/40">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    <FlaskConical className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Exemplo Numérico de Laboratório
                  </h4>
                  <p className="leading-relaxed text-ink-600 dark:text-ink-300">
                    {entry.practicalExample}
                  </p>
                </div>

                {/* O que fazer */}
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    <Lightbulb className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                    O que Fazer / Estratégias de Mitigação
                  </h4>
                  <ul className="space-y-2">
                    {entry.whatToDo.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 leading-relaxed">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Referências */}
                <div className="rounded-xl border border-ink-100 bg-ink-50/70 p-3 dark:border-ink-800 dark:bg-ink-950/50">
                  <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                    Referências Normativas & Bibliográficas
                  </h4>
                  <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-ink-500 dark:text-ink-400">
                    {entry.references.map((ref) => (
                      <li key={ref}>{ref}</li>
                    ))}
                  </ul>
                </div>

                {/* Tópicos Relacionados */}
                {entry.relatedTopics?.length ? (
                  <div>
                    <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                      Conceitos Relacionados
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.relatedTopics.map((relId) => {
                        const rel = STATISTICAL_GLOSSARY[relId];
                        return (
                          <button
                            key={relId}
                            type="button"
                            onClick={() => onSelectTopic(relId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-[11px] font-medium text-ink-700 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200 dark:hover:border-brand-700 dark:hover:bg-brand-950/50"
                          >
                            <HelpCircle className="h-3 w-3 text-brand-600 dark:text-brand-400" />
                            <span>{rel.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredEntries.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTopic(item.id)}
                    className="w-full rounded-xl border border-ink-200 bg-white p-3 text-left transition hover:border-brand-400 hover:bg-brand-50/40 dark:border-ink-800 dark:bg-ink-950/40 dark:hover:border-brand-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink-900 dark:text-white">
                        {item.title}
                      </span>
                      <Badge tone="outline">{item.category}</Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-ink-500 dark:text-ink-400">
                      {item.summary}
                    </p>
                  </button>
                ))}
                {!filteredEntries.length ? (
                  <p className="py-6 text-center text-xs text-ink-400">
                    Nenhum termo encontrado para "{query}".
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatisticalHelpProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState<GlossaryTopicId | null>(null);
  const [history, setHistory] = useState<GlossaryTopicId[]>([]);

  const openTopic = useCallback(
    (topic: GlossaryTopicId) => {
      setHistory((prev) =>
        isOpen && activeTopic && activeTopic !== topic ? [...prev, activeTopic] : [],
      );
      setActiveTopic(topic);
      setIsOpen(true);
    },
    [activeTopic, isOpen],
  );

  const openGlossary = useCallback(() => {
    setHistory([]);
    setActiveTopic(null);
    setIsOpen(true);
  }, []);

  const handleBack = useCallback(() => {
    setHistory((prev) => {
      if (!prev.length) return prev;
      const next = prev.slice(0, -1);
      setActiveTopic(prev[prev.length - 1]);
      return next;
    });
  }, []);

  const handleShowAll = useCallback(() => {
    setHistory([]);
    setActiveTopic(null);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <StatisticalHelpContext.Provider value={{ openTopic, openGlossary, close }}>
      {children}
      <StatisticalHelpDrawer
        isOpen={isOpen}
        activeTopic={activeTopic}
        history={history}
        onSelectTopic={openTopic}
        onBack={handleBack}
        onShowAll={handleShowAll}
        onClose={close}
      />
    </StatisticalHelpContext.Provider>
  );
}
