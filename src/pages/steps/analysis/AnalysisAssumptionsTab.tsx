import { BookOpen } from 'lucide-react';
import { Button, Card, CardBody, CardHeader } from '../../../components/ui';
import { HelpTerm, useStatisticalHelp } from '../../../components/StatisticalHelp';

export function AnalysisAssumptionsTab({
  assumptions,
}: {
  assumptions: string[];
}) {
  const { openGlossary } = useStatisticalHelp();

  return (
    <Card>
      <CardHeader
        title="Pressupostos da análise"
        description="Premissas estatísticas e metrológicas registradas nesta validação."
        action={
          <Button variant="outline" size="sm" onClick={openGlossary}>
            <BookOpen className="h-3.5 w-3.5" /> Glossário Estatístico (?)
          </Button>
        }
      />
      <CardBody className="space-y-4">
        <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-ink-500">
          {assumptions.map((assumption) => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>

        <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3 dark:border-ink-800 dark:bg-ink-900/40">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-500">
            Ajuda rápida sobre pressupostos críticos (clique em ?)
          </p>
          <div className="flex flex-wrap gap-2">
            <HelpTerm topic="degrees_of_freedom" label="Graus de Liberdade (ν)" />
            <HelpTerm topic="fixed_vs_random" label="Fator Fixo vs. Aleatório" />
            <HelpTerm topic="homogeneity_lot" label="Homogeneidade de Lote" />
            <HelpTerm topic="variance_pooling" label="Variância Agrupada (Pooled)" />
            <HelpTerm topic="verification_vs_validation" label="Verificação vs. Validação" />
            <HelpTerm topic="tost_equivalence" label="Equivalência (TOST)" />
            <HelpTerm topic="post_hoc_tukey_dunnett" label="Tukey HSD & Dunnett" />
            <HelpTerm topic="pseudoreplication" label="Pseudorréplica (UE vs. UA)" />
            <HelpTerm topic="carryover_order_effect" label="Ordem & Carry-Over" />
            <HelpTerm topic="split_plot_ancova" label="Split-Plot & ANCOVA" />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
