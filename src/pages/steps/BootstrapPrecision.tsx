import { useState } from 'react';
import { assessBootstrap, checkpoints, type Counts } from '../../stats/bootstrapPrecision';

type Entry = { valid: string; exceed: string };
const blank: Entry = { valid: '', exceed: '' };
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 4 });

export function BootstrapPrecision() {
  const [entries, setEntries] = useState<Entry[]>([]);
  function update(i: number, field: keyof Entry, value: string) {
    // Editing a checkpoint invalidates later cumulative counts.
    setEntries(old => [...old.slice(0, i), { ...(old[i] ?? blank), [field]: value }]);
  }
  const rows = [];
  let previous: Counts | undefined;
  for (const [i, n] of checkpoints.entries()) {
    const entry = entries[i] ?? blank;
    const filled = entry.valid !== '' && entry.exceed !== '';
    const counts = { valid: Number(entry.valid), exceed: Number(entry.exceed) };
    const result = filled ? assessBootstrap(i, counts, previous) : null;
    rows.push(<fieldset key={n} className="mt-3 rounded-lg border p-3">
      <legend className="px-1 font-semibold">{n} tentativas acumuladas</legend>
      <div className="flex flex-wrap gap-3">
        {(['valid','exceed'] as const).map(field => <label key={field} className="flex flex-col gap-1">
          {field === 'valid' ? 'Ajustes válidos' : 'Excedências'}
          <input className="w-32 rounded border bg-transparent p-2" type="number" min={0} max={n}
            step={1} value={entry[field]} onChange={e=>update(i,field,e.target.value)} />
        </label>)}
      </div>
      <div className="mt-2" aria-live="polite">
        {filled && !result && <p role="alert">Confira os totais acumulados. Cada nova excedência exige um novo ajuste válido.</p>}
        {result && <>
          <p>Intervalo de incerteza de Monte Carlo de {percent.format(result.lower)} a {percent.format(result.upper)}.</p>
          <p className="font-medium">{{
            numerical: 'Revisão numérica. Menos de 95% dos ajustes foram válidos.',
            reject: 'A probabilidade está abaixo de 5%. O teste rejeita a variância candidata.',
            retain: 'A probabilidade está acima de 5%. O teste não rejeita a variância candidata.',
            continue: 'Precisão insuficiente. Continue até ' + checkpoints[i+1] + ' tentativas no total.',
            inconclusive: 'Inconclusivo. O intervalo ainda inclui 5% após 1.999 tentativas.',
          }[result.state]}</p>
        </>}
      </div>
    </fieldset>);
    if (result?.state !== 'continue') break;
    previous = counts;
  }
  return <details className="mt-3 rounded-lg border p-3 text-sm">
    <summary className="cursor-pointer font-semibold">Simular precisão do bootstrap adaptativo</summary>
    <p className="mt-2">Triagem experimental para uma única variância candidata. Informe os totais acumulados do teste da razão de verossimilhanças. Conte como excedência cada estatística simulada maior ou igual à observada.</p>
    <p className="mt-2">A simulação usa ajuste de Bonferroni para três verificações e considera as falhas nos dois extremos. Os dados são temporários e ficam fora do parecer e do JSON do estudo.</p>
    {rows}
    <button type="button" className="mt-2 rounded border px-3 py-2" onClick={()=>setEntries([])}>Limpar simulação</button>
  </details>;
}
