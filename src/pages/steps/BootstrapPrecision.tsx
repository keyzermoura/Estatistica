import { useState } from 'react';
import { assessBootstrap, checkpoints, extendedCheckpoints, type Counts } from '../../stats/bootstrapPrecision';

type Entry = { valid: string; exceed: string };
const blank: Entry = { valid: '', exceed: '' };
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 4 });

export function BootstrapPrecision() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [extended, setExtended] = useState(false);
  const schedule = extended ? extendedCheckpoints : checkpoints;
  function update(i: number, field: keyof Entry, value: string) {
    // Editing a checkpoint invalidates later cumulative counts.
    setEntries(old => [...old.slice(0, i), { ...(old[i] ?? blank), [field]: value }]);
  }
  const rows = [];
  let previous: Counts | undefined;
  for (const [i, n] of schedule.entries()) {
    const entry = entries[i] ?? blank;
    const filled = entry.valid !== '' && entry.exceed !== '';
    const counts = { valid: Number(entry.valid), exceed: Number(entry.exceed) };
    const result = filled ? assessBootstrap(i, counts, previous, schedule) : null;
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
            numerical: 'Revisão numérica. Menos de 95% dos ajustes foram válidos. Investigue as falhas antes de interpretar o teste.',
            reject: 'A probabilidade está abaixo de 5%. O teste rejeita a variância candidata.',
            retain: 'A probabilidade está acima de 5%. O teste não rejeita a variância candidata. Isso não comprova ausência de variação.',
            continue: 'Precisão insuficiente. Continue até ' + schedule[i+1] + ' tentativas no total.',
            inconclusive: 'Inconclusivo. O intervalo ainda inclui 5% após ' + n.toLocaleString('pt-BR') +
              ' tentativas. Registre a incerteza e encerre esta simulação sem decidir sobre a variância.',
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
    <label className="mt-3 flex flex-wrap items-center gap-2 font-medium">Protocolo de precisão
      <select className="rounded border p-2" value={extended ? 'extended' : 'original'}
        disabled={entries.length>0} onChange={event=>setExtended(event.target.value==='extended')}>
        <option value="original">3 etapas · até 1.999 tentativas</option>
        <option value="extended">5 etapas · até 4.999 tentativas</option>
      </select>
    </label>
    <p className="mt-2">Escolha antes de começar. O ajuste de Bonferroni depende do número de etapas.
      Não prolongue uma simulação encerrada trocando de protocolo.</p>
    <p className="mt-2">Falhas entram nos dois extremos do intervalo. Os dados são temporários e ficam fora do parecer e do JSON do estudo.</p>
    {rows}
    <button type="button" className="mt-2 rounded border px-3 py-2" onClick={()=>setEntries([])}>Limpar simulação</button>
  </details>;
}
