import { useMemo, useState } from 'react';
import type { ValidationBundle } from '../../lib/types';
import { exportReview, lossReview } from '../../stats/lossReview';
import { BootstrapPrecision } from './BootstrapPrecision';
import { PowerMatrix } from './PowerMatrix';

export function LossPanel({ bundle }: { bundle: ValidationBundle }) {
  const [level, setLevel] = useState(0);
  const [page, setPage] = useState(0);
  const [cellPage, setCellPage] = useState(0);
  const plan = bundle.design?.plan;
  const review = useMemo(() => plan?.physicalSchedule
    ? lossReview(plan.runs, bundle.measurements) : null, [plan, bundle.measurements]);
  if (!review) return null;
  const selected = review.levels[level];
  const size = 10;
  function pager(n: number, index: number, move: (p: number) => void) {
    return n > size && <div className="my-2 flex items-center justify-between gap-2 text-xs">
      <button type="button" className="rounded border px-2 py-1 disabled:opacity-40" disabled={!index}
        onClick={() => move(index - 1)}>Anterior</button>
      <span>Página {index + 1} de {Math.ceil(n / size)}</span>
      <button type="button" className="rounded border px-2 py-1 disabled:opacity-40"
        disabled={(index + 1) * size >= n} onClick={() => move(index + 1)}>Próxima</button>
    </div>;
  }
  const download = () => {
    const file = new Blob([JSON.stringify(exportReview(bundle, review), null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'PE08-' + bundle.validation.id + '-v' + bundle.validation.version + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  const offset = Math.min(page, Math.max(0, Math.ceil(selected.rows.length / size) - 1));
  const cellOffset = Math.min(cellPage, Math.max(0, Math.ceil(review.affected.length / size) - 1));
  return <section data-testid="pe08-loss" className="my-3 space-y-3 rounded-xl border p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-semibold">Cobertura do plano por fator</h4>
      <button type="button" onClick={download} className="rounded-lg border px-3 py-2">
        Exportar diagnóstico JSON
      </button>
    </div>
    <p>Contagem por código planejado com ID único e valor numérico. O arquivo inclui justificativas salvas.</p>
    <div className="rounded-lg border p-3">
      <p className="text-sm font-medium">
        {review.eligibility.unusable} de {review.planned} execuções sem resultado único utilizável
        {review.eligibility.lossPercent !== null && ' (' + review.eligibility.lossPercent.toLocaleString('pt-BR',{maximumFractionDigits:2}) + '%)'}
      </p>
      <div className="overflow-x-auto">
        {review.eligibility.nested && <details>
          <summary className="cursor-pointer font-semibold">Origens por analista e lote</summary>
          <p className="text-sm">O contraste local requer duas origens distintas. Os graus de liberdade internos somam as repetições além da primeira em cada origem e dia.</p>
          <table className="w-full text-left text-sm">
            <thead><tr><th>Analista</th><th>Lote</th><th>Origens mantidas</th><th>Células vazias</th><th>Sem repetição</th><th>GL internos</th><th>Situação</th></tr></thead>
            <tbody>{review.eligibility.nested.rows.map((r,i)=><tr key={i} className="border-t">
              <td>{r.analyst}</td><td>{r.lot}</td><td>{r.retained}/{r.planned}</td>
              <td>{r.missing}</td><td>{r.singles}</td><td>{r.withinDf}</td><td>{r.state}</td>
            </tr>)}</tbody>
          </table>
        </details>}
        <table className="w-full text-left text-sm">
          <caption className="py-2 text-left font-semibold">Maior perda dentro de cada fator</caption>
          <thead><tr><th>Fator</th><th>Perda no nível</th><th>Níveis mais afetados</th></tr></thead>
          <tbody>{review.eligibility.concentration.map(r=><tr key={r.key} className="border-t">
            <th scope="row">{r.label}</th>
            <td>{r.peak.toLocaleString('pt-BR',{maximumFractionDigits:2})}%</td>
            <td>{r.worst.map(w=>w.label + ' (' + (w.expected-w.observed) + '/' + w.expected + ')').join(', ') || '—'}</td>
          </tr>)}</tbody>
        </table>
        <table className="w-full text-left text-sm">
          <caption className="py-2 text-left font-semibold">Matriz de elegibilidade estatística</caption>
          <thead><tr><th className="p-2">Critério</th><th className="p-2">Situação</th><th className="p-2">Evidência e revisão</th></tr></thead>
          <tbody>{review.eligibility.criteria.map(row=><tr key={row.label} className="border-t align-top">
            <th scope="row" className="p-2">{row.label}</th>
            <td className="whitespace-nowrap p-2 font-medium">{row.state}</td>
            <td className="p-2">{row.detail}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs">Triagem pelos IDs do plano. “Observado” indica apenas a condição verificada. A taxa de perda isolada não autoriza a análise. Confira também os desvios da coleta e a adequação do modelo.</p>
      <PowerMatrix />
      <BootstrapPrecision key={JSON.stringify([bundle.validation.id,bundle.validation.version,bundle.design?.id])} />
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-right text-sm tabular-nums">
        <caption className="pb-2 text-left font-semibold">Efeito das perdas no modelo aditivo por par de fatores</caption>
        <thead><tr>{['Fatores','Posto previsto','Posto restante','Perda de posto','Grupos conectados','GL residuais'].map((title,i)=>
          <th key={title} className={'p-2 '+(i===0?'text-left':'')}>{title}</th>)}</tr></thead>
        <tbody>{review.pairs.map(pair=><tr key={pair.label} className="border-t">
          <th scope="row" className="p-2 text-left">{pair.label}</th>
          <td className="p-2">{pair.plannedRank}</td><td className="p-2">{pair.retainedRank}</td>
          <td className="p-2 font-semibold">{pair.lostRank}</td><td className="p-2">{pair.components}</td>
          <td className="p-2">{pair.residualDf}</td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2 text-xs">A perda de posto indica quantas dimensões do modelo ficaram sem suporte. Os graus de liberdade residuais valem apenas para cada par, sem interação. O diagnóstico usa os códigos do plano e não autoriza inferência conjunta.</p>
    </div>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {review.levels.map((l, i) => <button type="button" key={l.key} aria-pressed={level === i}
        onClick={() => { setLevel(i); setPage(0); }}
        className={'rounded-lg border p-2 text-left ' + (level === i ? 'border-brand-600 ring-1 ring-brand-600' : '')}>
        {l.label}<span className="block text-lg font-semibold">{l.rows.length - l.absent.length} / {l.rows.length}</span>
        <span className="text-xs">níveis com dados</span>
      </button>)}
    </div>
    {selected.rows.slice(offset * size, (offset + 1) * size).map(r =>
      <div key={r.label} className="grid grid-cols-[6rem_1fr_5rem] items-center gap-2">
        <span className="break-all">{r.label}</span>
        <div aria-hidden="true" className="h-2 rounded-full bg-ink-200">
          <div className="h-2 rounded-full bg-teal-600" style={{ width: (100 * r.observed / r.expected) + '%' }} />
        </div>
        <span className="text-right tabular-nums">{r.observed} / {r.expected}</span>
      </div>)}
    {pager(selected.rows.length, offset, setPage)}
    {!!review.messages.length && <ul className="list-disc space-y-1 pl-5">
      {review.messages.map(m => <li key={m}>{m}</li>)}
    </ul>}
    {!!review.affected.length && <details>
      <summary className="cursor-pointer font-medium">Células incompletas ({review.affected.length})</summary>
      <p className="my-2 text-xs">Analista · Dia · Lote · Origem</p>
      {review.affected.slice(cellOffset * size, (cellOffset + 1) * size).map((c, i) =>
        <div className="border-t py-2" key={i}>
          <strong>{c.label} · {c.observed} / {c.expected}</strong>
          <p>IDs ausentes {c.missing.length} · Sem valor {c.pending.length} · Duplicados {c.duplicate.length}</p>
        </div>)}
      {pager(review.affected.length, cellOffset, setCellPage)}
    </details>}
  </section>;
}
