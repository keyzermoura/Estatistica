import { ResourceStudy } from './ResourceStudy';
import { useState } from 'react';
import { GitCompareArrows, ChevronDown } from 'lucide-react';
import type { DesignInput } from '../lib/types';
import {
  comparePhysicalDesigns,
  type ComparisonKind,
  type ComparisonMode,
} from '../stats/physicalComparison';

const descriptions = {
  crossed: {
    name: 'Cruzado',
    label: 'Peças por lote',
    relation: 'Cada analista mede todas as peças.',
    material: 'peças reutilizáveis',
  },
  nested: {
    name: 'Aninhado',
    label: 'Amostras por operador e lote',
    relation: 'Cada analista recebe origens exclusivas por lote.',
    material: 'corpos de prova',
  },
  mixed: {
    name: 'Misto',
    label: 'Peças por lote',
    relation: 'Peças aninhadas em lotes e cruzadas com analistas.',
    material: 'peças reutilizáveis',
  },
};

function Diagram({ kind }: { kind: ComparisonKind }) {
  const nested = kind === 'nested';
  const mixed = kind === 'mixed';
  const left = nested ? ['Ana', 'Bia'] : mixed ? ['Lote 1', 'Lote 2'] : ['Ana', 'Bia'];
  const middle = nested ? ['Origem 1', 'Origem 2'] : ['Peça 1', 'Peça 2'];
  const right = mixed ? ['Ana', 'Bia'] : ['CP 1, 2', 'CP 3, 4'];
  const columns = nested || mixed ? [left, middle, right] : [left, middle];
  const x = (c: number) => 42 + c * (204 / (columns.length - 1));
  return (
    <svg aria-hidden="true" viewBox="0 0 288 86" className="mx-auto h-24 w-full max-w-xs">
      {columns.slice(1).map((_, i) => (
        <g key={i} stroke="currentColor" className="text-brand-500" strokeWidth="1.8">
          {[0, 1].flatMap((a) =>
            [0, 1].map((b) =>
              a === b || kind === 'crossed' || (mixed && i === 1) ? (
                <line
                  key={a + '-' + b}
                  x1={x(i) + 31}
                  y1={22 + 42 * a}
                  x2={x(i + 1) - 31}
                  y2={22 + 42 * b}
                />
              ) : null,
            ),
          )}
        </g>
      ))}
      {columns.map((col, c) =>
        col.map((item, i) => (
          <g key={c + '-' + i} transform={`translate(${x(c)},${22 + i * 42})`}>
            <rect
              x="-34"
              y="-13"
              width="68"
              height="26"
              rx="7"
              className={
                c === 1 ? 'fill-brand-100 dark:fill-brand-900' : 'fill-ink-100 dark:fill-ink-800'
              }
            />
            <text
              y="4"
              textAnchor="middle"
              className="fill-ink-800 dark:fill-ink-100"
              fontSize="11"
              fontWeight="600"
            >
              {item}
            </text>
          </g>
        )),
      )}
    </svg>
  );
}

export function PhysicalComparison({ input }: { input: DesignInput }) {
  const [mode, setMode] = useState<ComparisonMode>('current');
  const [noReuse, setNoReuse] = useState(false);
  const [equivalents, setEquivalents] = useState(true);
  const destructive = input.designType === 'nested_destructive';
  const reusable = !destructive && !noReuse;
  const scenarios = comparePhysicalDesigns(input, mode, { reusable, equivalents });
  const base = scenarios[destructive ? 1 : 0];
  return (
    <details className="group surface" data-testid="pe04">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-4 text-brand-800 outline-offset-2 focus-visible:outline dark:text-brand-200">
        <GitCompareArrows className="h-5 w-5" aria-hidden />
        <span className="font-display font-semibold">Comparar desenhos experimentais</span>
        <ChevronDown
          className="ml-auto h-4 w-4 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="space-y-4 border-t border-ink-100 p-4 text-sm dark:border-ink-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
            Simulação sem alterar o plano. Ensaio{' '}
            <strong>{destructive ? 'destrutivo' : 'não destrutivo'}</strong>.
          </p>
          <div
            className="flex gap-1 rounded-xl bg-ink-100 p-1 dark:bg-ink-800"
            role="group"
            aria-label="Dados da comparação"
          >
            {(['current', 'examples'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${mode === m ? 'bg-white text-brand-800 shadow-sm dark:bg-ink-700 dark:text-white' : ''}`}
                onClick={() => setMode(m)}
              >
                {m === 'current' ? 'Parâmetros atuais' : 'Exemplos X e N'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={reusable}
              disabled={destructive}
              onChange={(e) => setNoReuse(!e.target.checked)}
            />
            A peça admite novas medições
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={equivalents}
              onChange={(e) => setEquivalents(e.target.checked)}
            />
            Há corpos equivalentes por origem
          </label>
        </div>
        <p className="text-xs text-ink-500 dark:text-ink-300">
          {mode === 'current'
            ? 'O número informado para amostras é interpretado segundo cada desenho. Confira a base de contagem em cada coluna.'
            : 'Cenários fictícios X e N com carga total igual. O misto reapresenta X com a hierarquia de lotes explícita.'}{' '}
          As restrições de material valem também para os exemplos.
        </p>
        <div className="grid gap-3 lg:grid-cols-3" aria-live="polite">
          {scenarios.map(({ kind, counts: s, status, reason }) => {
            const d = descriptions[kind];
            return (
              <article
                key={kind}
                data-testid={'pe04-' + kind}
                className="rounded-xl border border-ink-200 p-4 dark:border-ink-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-semibold">{d.name}</h4>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${status === 'Inviável' ? 'bg-amber-100 text-amber-900' : 'bg-ink-100 text-ink-700'}`}
                  >
                    {status}
                  </span>
                </div>
                <Diagram kind={kind} />
                <p className="min-h-10">{d.relation}</p>
                {s && (
                  <>
                    <div className="my-3 rounded-lg bg-ink-50 px-3 py-2 dark:bg-ink-800">
                      <p className="font-medium">
                        {s.units} {d.material}
                      </p>
                      <p>
                        {s.runs} execuções · {s.runsPerDay} por dia
                      </p>
                    </div>
                    <dl className="space-y-1 text-xs">
                      {[
                        [d.label, s.samples],
                        ['Origens', s.origins],
                        ['Lotes × analistas', `${s.lots} × ${s.analysts}`],
                        ['Dias × réplicas', `${s.days} × ${s.repeats}`],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-2">
                          <dt>{label}</dt>
                          <dd className="font-semibold tabular-nums">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
                <p className="mt-3 border-t pt-3 text-xs leading-5">{reason}</p>
              </article>
            );
          })}
        </div>
        {base.counts && <ResourceStudy key={mode + JSON.stringify(base.counts)}
          plan={base.counts} status={base.status} />}
        <p className="text-xs text-ink-500 dark:text-ink-300">
          Esquemas ilustrativos com dois exemplos por nível. CP significa corpo de prova. As
          contagens indicam material teórico, inclusive nas alternativas inviáveis. O sorteio físico
          separa dia e rodada de réplica. Nenhuma opção altera a coleta ou implica conformidade.
        </p>
      </div>
    </details>
  );
}
