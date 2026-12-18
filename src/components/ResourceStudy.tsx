import { useState } from 'react';
import type { PhysicalSchedule } from '../lib/types';
import { fields, resources, type Scenario } from '../stats/resources';

function Results({ plan, input }: { plan: PhysicalSchedule; input: Scenario }) {
  try {
    const r = resources(plan, input);
    const values: [string, number | null][] = [
      ['Execuções', r.runs], ['Carga por dia', r.daily], ['Unidades físicas', r.units],
      ['Material com reserva', r.material], ['Medição (min)', r.measurement],
      ['Esforço com preparo (min)', r.effort], ['Custo de execução (R$)', r.cost],
      ['Dias mínimos por capacidade', r.minimumDays],
    ];
    return <div className="mt-3 rounded-lg bg-ink-50 p-3 dark:bg-ink-900">
      <dl>{values.map(([label, n]) => <div key={label} className="flex justify-between gap-2 py-1">
        <dt>{label}</dt><dd className="font-semibold tabular-nums">{n === null ? 'Indisponível' :
          n.toLocaleString('pt-BR', { minimumFractionDigits: label.includes('R$') ? 2 : 0 })}</dd>
      </div>)}</dl>
      {r.shortage !== null && <p className="mt-2 font-semibold">{r.shortage
        ? 'Déficit de ' + r.shortage + ' execuções por dia. Revise a capacidade.'
        : 'Capacidade diária suficiente.'}</p>}
    </div>;
  } catch (error) {
    return <p role="alert">{error instanceof Error ? error.message : 'Revise os campos.'}</p>;
  }
}

export function ResourceStudy({ plan, status }: { plan: PhysicalSchedule; status: string }) {
  const initial = { days: String(plan.days), reserve: '0', capacity: '', setup: '', duration: '', price: '' };
  const [a, setA] = useState<Scenario>(initial);
  const [b, setB] = useState<Scenario | null>(null);
  return <section data-testid="pe05" className="space-y-3 border-t pt-4 text-sm">
    <h3 className="font-semibold">Estimativa rápida · {plan.destructive ? 'Aninhado' : 'Cruzado'} · {status}</h3>
    <p>Esta comparação é temporária. A reserva é em unidades e o preparo é por dia. Para salvar cenários, use a simulação de recursos do plano oficial. O desenho selecionado fornece a carga diária. Cada dia repete essa carga.
      A reserva inicial é zero. Informe as demais premissas ou deixe em branco se desconhecidas.</p>
    <div className="grid gap-4 md:grid-cols-2">
      {[a, b].map((item, i) => item && <fieldset key={i} data-testid={'resources-' + i}
        className="min-w-0 rounded-xl border p-3">
        <legend className="px-2 font-semibold">Cenário {i ? 'B' : 'A'}</legend>
        {(Object.keys(fields) as (keyof Scenario)[]).map(key =>
          <label key={key} className="flex items-center justify-between gap-2 py-1">{fields[key]}
            <input inputMode="decimal" className="w-24 rounded border bg-transparent px-2 py-1 text-right"
              value={item[key]} onChange={e => (i ? setB : setA)({ ...item, [key]: e.target.value })} />
          </label>)}
        <Results plan={plan} input={item} />
      </fieldset>)}
    </div>
    <button type="button" className="rounded-lg border px-3 py-2 font-medium"
      onClick={() => setB(b ? null : { ...a })}>{b ? 'Remover cenário B' : 'Duplicar cenário A'}</button>
    <p>O custo considera apenas execuções. O esforço soma medição e preparo diário.
      O mínimo por capacidade não remarca os dias planejados. Premissas locais, descartadas ao
      trocar a base ou sair da etapa. O plano salvo permanece intacto.</p>
  </section>;
}
