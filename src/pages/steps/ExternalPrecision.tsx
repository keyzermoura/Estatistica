import { useState } from 'react';
import results from './power-v17.json';

type Mode = 'primary' | 'independent' | 'upper';
const format = (x: number) => (100 * x).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const pct = (x: number) => format(x) + '%';

function Estimate({ title, data }: { title: string; data: typeof results[number]['primary']['power'] }) {
  return <div className="py-2">
    <dt className="flex flex-wrap justify-between gap-1">
      <span>{title}</span>
      <strong>{pct(data.rate)} ({data.reject}/{data.n})</strong>
    </dt>
    <dd className="text-xs">
      IC 95% de {pct(data.low)} a {pct(data.high)} · meia largura de {format(data.half)} p.p.
      {data.precise ? ' dentro do alvo' : ' acima do alvo'}
      <span className="block">Estudos sem decisão · {data.unresolved}</span>
    </dd>
  </div>;
}

export function ExternalPrecision() {
  const [mode, setMode] = useState<Mode>('primary');
  return <section className="my-4" aria-label="Precisão externa e inconclusivos">
    <h4 className="font-semibold">Confirmação com estudos externos · v17</h4>
    <p className="my-2 text-xs">Censura de 30%. Planejamos a meia largura média do IC de 95% em até 4 pontos percentuais para potência e 3 para erro tipo I. A precisão observada pode variar.</p>
    <label className="flex flex-wrap items-center gap-2">Tratamento dos inconclusivos
      <select className="max-w-full rounded border p-1" value={mode} onChange={e=>setMode(e.target.value as Mode)}>
        <option value="primary">Decisão original</option>
        <option value="independent">Repetição independente</option>
        <option value="upper">Todos como rejeições</option>
      </select>
    </label>
    <p className="my-2 text-xs" role="status">
      {mode==='primary' && 'Resultado principal. Os inconclusivos ficam no denominador, sem contar como rejeição.'}
      {mode==='independent' && 'Análise de sensibilidade. Cada inconclusivo recebeu 4.999 novos sorteios sob a hipótese nula.'}
      {mode==='upper' && 'Cenário hipotético. O limite máximo de rejeições afeta tanto a potência quanto o erro tipo I.'}
    </p>
    <div className="grid gap-3 xl:grid-cols-2">
      {results.map(r => {
        const selected = r[mode];
        return <article key={r.m} className="rounded-lg border p-3 tabular-nums">
          <h5 className="font-semibold">24 × {r.m} · meta de {pct(r.goal)}</h5>
          <dl className="divide-y">
            <Estimate title="Potência" data={selected.power} />
            <Estimate title="Erro tipo I" data={selected.null} />
          </dl>
          <p className="border-t pt-2 font-medium">{mode==='primary'?'Meta':'Simulação de sensibilidade'} · {selected.state}</p>
          <p className="mt-1 text-xs">O limite inferior de potência exige ao menos {r.minimum} rejeições em {r.primary.power.n} estudos.</p>
        </article>;
      })}
    </div>
    <p className="mt-2 text-xs">A meta exige também que o IC do erro tipo I inclua 5% e que não haja falhas numéricas externas. As análises de sensibilidade preservam a decisão original.</p>
  </section>;
}
