import { useState } from 'react';
import { Calculator, ChevronDown, Copy } from 'lucide-react';
import type { DesignInput } from '../lib/types';
import { exampleResources, estimateResources, type Assumptions } from '../stats/physicalResources';
import { Button } from './ui';

const format = (v: number | null, unit = '') =>
  v === null ? 'Indisponível' : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + unit;
const cash = (v: number | null) =>
  v === null ? 'Indisponível' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fieldClass =
  'mt-1 block w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm tabular-nums text-ink-900 dark:border-ink-600 dark:bg-ink-900 dark:text-ink-100';

function Scenario({
  input,
  data,
  letter,
  change,
}: {
  input: DesignInput;
  data: Assumptions;
  letter: string;
  change: (data: Assumptions) => void;
}) {
  const e = estimateResources(input, data);
  const field = (key: Exclude<keyof Assumptions, 'materials'>, label: string, integer = false) => (
    <label className="block text-xs font-medium">
      {label}
      <input
        className={fieldClass}
        value={data[key]}
        inputMode={key === 'source' ? 'text' : integer ? 'numeric' : 'decimal'}
        onChange={(event) => change({ ...data, [key]: event.target.value })}
      />
    </label>
  );
  const metric = (name: string, value: string) => (
    <div className="flex flex-wrap justify-between gap-1">
      <dt>{name}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
  return (
    <fieldset
      data-testid={'scenario-' + letter}
      className="min-w-0 space-y-3 rounded-xl border border-ink-200 px-4 pb-4 dark:border-ink-700"
    >
      <legend className="px-1 text-sm font-bold text-brand-700 dark:text-brand-200">
        Cenário {letter}
      </legend>
      {field('source', 'Fonte das premissas')}
      {!data.source.trim() && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          Fonte não identificada. Registre a origem da estimativa.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {field('days', 'Dias de ensaio', true)}
        {field('capacity', 'Capacidade (execuções/dia)', true)}
        {field('prep', 'Preparo (min/dia)')}
        {field('minutes', 'Medição (min/execução)')}
        {field('reserve', 'Reserva de material (%)')}
        {field('price', 'Custo (R$/execução)')}
      </div>
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={data.materials}
          onChange={(ev) => change({ ...data, materials: ev.target.checked })}
        />
        Incluir custo das unidades físicas e da reserva
      </label>
      {data.materials && field('unitPrice', 'Material (R$/unidade)')}
      {e ? (
        <div aria-live="polite" className="space-y-2 text-xs">
          <dl className="space-y-1.5 rounded-lg bg-ink-50 p-3 dark:bg-ink-800">
            {metric('Execuções', format(e.plan.runs))}
            {metric('Carga diária', format(e.plan.runsPerDay, ' execuções'))}
            {metric('Unidades do plano', format(e.plan.units))}
            {metric('Reserva adicional', format(e.spare))}
            {metric(
              'Material a separar',
              format(e.totalUnits, e.plan.destructive ? ' corpos de prova' : ' peças'),
            )}
            {metric('Preparo', format(e.preparation, ' min'))}
            {metric('Medição', format(e.work, ' min'))}
            {metric('Esforço total', format(e.minutes, ' min'))}
            {metric(
              'Mínimo pela capacidade',
              format(e.minDays, e.minDays === 1 ? ' dia' : ' dias'),
            )}
            {data.materials && metric('Custo das execuções', cash(e.executionCost))}
            {data.materials && metric('Custo do material', cash(e.materialCost))}
            <div className="border-t border-ink-200 pt-2 text-sm text-brand-800 dark:border-ink-700 dark:text-brand-200">
              {metric('Custo estimado', cash(e.cost))}
            </div>
          </dl>
          <p className="font-medium">
            {e.dailyDeficit === null
              ? 'Informe a capacidade diária para avaliar o prazo.'
              : e.dailyDeficit
                ? `Capacidade insuficiente. Faltam ${format(e.dailyDeficit)} execuções por dia.`
                : 'A capacidade informada cobre a carga diária.'}
          </p>
          {[e.minutes, e.totalUnits, e.cost].includes(null) && (
            <p>
              Revise os campos vazios ou inválidos. Use valores não negativos com até duas casas
              decimais.
            </p>
          )}
        </div>
      ) : (
        <p role="alert" className="text-sm">
          Revise os fatores e os dias inteiros positivos. O cenário precisa respeitar os limites do
          plano físico.
        </p>
      )}
    </fieldset>
  );
}

export function PhysicalResources({ input }: { input: DesignInput }) {
  const [initialized, setInitialized] = useState(false);
  const [a, setA] = useState(() => exampleResources(input));
  const [b, setB] = useState<Assumptions | null>(null);
  const first = estimateResources(input, a);
  const second = b && estimateResources(input, b);
  const delta = (v: number | null, w: number | null, unit: string) =>
    v === null || w === null
      ? 'Indisponível'
      : unit === 'R$'
        ? cash((Math.round(w * 100) - Math.round(v * 100)) / 100)
        : format(w - v, unit);
  return (
    <details
      className="group surface"
      data-testid="pe05"
      onToggle={(ev) => {
        if (!initialized && ev.currentTarget.open) {
          setA(exampleResources(input));
          setInitialized(true);
        }
      }}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-display font-semibold text-brand-800 dark:text-brand-200">
        <Calculator className="h-5 w-5" aria-hidden />
        Simular recursos e custos
        <ChevronDown
          aria-hidden
          className="ml-auto h-4 w-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 border-t border-ink-100 p-4 text-sm dark:border-ink-800">
        <p>
          Os cenários usam os fatores atuais e têm dias próprios. As premissas iniciais são
          fictícias. A simulação é temporária e não altera o plano nem o sorteio.
        </p>
        <div className="flex flex-wrap gap-2">
          {!b ? (
            <Button size="sm" variant="outline" onClick={() => setB({ ...a })}>
              <Copy className="h-4 w-4" />
              Duplicar cenário A
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setB(null)}>
              Remover cenário B
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setA(exampleResources(input));
              setB(null);
            }}
          >
            Reiniciar com dias atuais
          </Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Scenario input={input} letter="A" data={a} change={setA} />
          {b ? (
            <Scenario input={input} letter="B" data={b} change={setB} />
          ) : (
            <div className="rounded-xl bg-brand-50 p-4 text-sm dark:bg-ink-800">
              <strong>Como comparar os cenários</strong>
              <p className="my-2">
                Duplique A e altere os dias ou a capacidade em B. Cada novo dia repete as
                combinações de ensaio. No destrutivo, separe novos corpos para essas execuções.
              </p>
              <p>
                Um campo vazio deixa o resultado correspondente indisponível. Informe zero quando a
                parcela for efetivamente nula.
              </p>
            </div>
          )}
        </div>
        {first && second && (
          <div role="status" className="rounded-lg bg-brand-50 px-4 py-3 text-sm dark:bg-ink-800">
            <strong>Diferença de B em relação a A</strong>
            <p>
              {delta(first.plan.runs, second.plan.runs, ' execuções')} ·{' '}
              {delta(first.totalUnits, second.totalUnits, ' unidades com reserva')} ·{' '}
              {delta(first.minutes, second.minutes, ' min')} ·{' '}
              {a.materials === b?.materials
                ? delta(first.cost, second.cost, 'R$')
                : 'Custos com escopos diferentes'}
            </p>
          </div>
        )}
        <p className="text-xs leading-relaxed">
          A reserva é arredondada para cima sobre o material total. Não gera novas execuções.
          Distribua as reservas por origem. O preparo ocorre uma vez por dia de ensaio. O mínimo
          pela capacidade considera a carga total e não reduz os dias previstos no protocolo. O
          esforço em minutos não determina datas de calendário. Poder e precisão previstos não são
          estimados aqui.
        </p>
      </div>
    </details>
  );
}
