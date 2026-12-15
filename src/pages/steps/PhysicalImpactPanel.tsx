import { useMemo } from 'react';
import { impact } from '../../stats/physicalImpact';
import type { ValidationBundle } from '../../lib/types';

export function PhysicalImpactPanel({ bundle }: { bundle: ValidationBundle }) {
  const diagnostic = useMemo(() => {
    const plan = bundle.design?.plan;
    return plan?.physicalSchedule ? impact(plan.runs, plan.physicalSchedule, bundle.measurements) : null;
  }, [bundle.design, bundle.measurements]);
  return diagnostic ? (
<section data-testid="pe08-impact" className="surface space-y-2 p-4 text-sm">
        <h3 className="font-semibold">Suporte do desenho executado</h3>
        <p>{diagnostic.n} de {diagnostic.total} execuções com ID único e resultado numérico.</p>
        <p>Células planejadas por analista, dia, lote e origem · {diagnostic.empty} vazias ·
          {' '}{diagnostic.partial} com perda parcial de réplicas.
          {diagnostic.unequal && ' Contagens desiguais.'}</p>
        {diagnostic.n > 0 && <>
          {([['dia', diagnostic.day], ['lote', diagnostic.lot]] as const).map(([label, d]) =>
            <p key={label}>Analista × {label} · posto aditivo {d.additive} · posto com interação {d.saturated} ·
              GL residuais {d.dfAdditive} e {d.dfCells}, respectivamente.
              {d.components > 1 && ' Confundimento entre grupos desconectados.'}
              {!d.dfCells && ' Sem GL para estimar o erro no modelo com interação.'}</p>)}
          <p>Unidade e erro · posto {diagnostic.unitRank ?? 'indisponível'} de 2.
            {diagnostic.unitRank === 1 && ' A variação entre unidades não se separa do erro.'}</p>
          {diagnostic.originRank !== null && <p>Analista × lote, origem e erro · posto {diagnostic.originRank} de 3.
            {diagnostic.originRank < 3 && ' Componentes não separáveis em conjunto.'}</p>}
        </>}
        <p>As tabelas de dois fatores são avaliadas separadamente. Os postos de covariância precedem
          o ajuste dos efeitos fixos. Este diagnóstico não qualifica o modelo conjunto.</p>
      </section>
  ) : null;
}
