import { useState } from 'react';
import { experimentalDeviations, type ReviewOutcome } from '../../lib/experimentalDeviations';
import { reviewExperimentalDeviation } from '../../lib/repository';
import { criticalDatabase } from '../../lib/criticalDatabase';
import { useToast } from '../../components/ui';
import type { StepProps } from './types';

const labels = {
  replacement: 'Substituição de corpo', factor: 'Alteração de fator',
  removal: 'Remoção de execução', disposition: 'Baixa de corpo', planned_mismatch: 'Diferença frente ao plano',
};
const statusLabels = { pending: 'Pendente', escalated: 'Escalado', documented: 'Documentado' };
function display(value: unknown) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function DeviationReviewPanel({ bundle, reload, dirty }: Pick<StepProps, 'bundle' | 'reload'> & { dirty: boolean }) {
  const toast = useToast();
  const records = experimentalDeviations(bundle.audit);
  const pending = records.filter(d => d.status !== 'documented');
  const [selected, select] = useState('');
  const [reviewer, setReviewer] = useState('');
  const [rationale, setRationale] = useState('');
  const [outcome, setOutcome] = useState<ReviewOutcome>('documented');
  const [saving, setSaving] = useState(false);
  const record = pending.find(d => d.id === selected);
  async function submit() {
    if (!record || dirty || saving || bundle.validation.locked) return;
    setSaving(true);
    try {
      await criticalDatabase.execute(() => reviewExperimentalDeviation(
        bundle.validation.id, record.id, outcome, rationale, reviewer,
      ));
      select(''); setRationale('');
      reload();
      toast.push('Revisão documental registrada.');
    } catch (error) {
      toast.push(error instanceof Error ? error.message : 'Falha ao registrar revisão.', 'danger');
    } finally { setSaving(false); }
  }
  return <section aria-label="Registro formal de desvios" className="mx-4 mb-3 rounded-lg border p-3 text-sm">
    <strong>Registro formal de desvios experimentais</strong>
    <p data-testid="pe08-deviation-count">{records.length} registro(s) · {pending.length} pendente(s) ou escalado(s)</p>
    <p>O registro preserva o histórico. Uma revisão documental não corrige dados, não aprova cientificamente o desvio e não supera o bloqueio de reconciliação.</p>
    {pending.length > 0 && <p className="font-semibold">O congelamento fica bloqueado enquanto houver pendências formais.</p>}
    {dirty && <p>Salve ou descarte as alterações na coleta antes de revisar.</p>}
    <details className="mt-2">
      <summary>Consultar registros e revisões</summary>
      {records.map(d => <article key={d.id} className="my-2 rounded border p-2">
        <p className="font-medium">{statusLabels[d.status]} · {labels[d.kind]} · {d.key}</p>
        <p>Versão {d.version} · {d.author} · {d.registeredAt}</p>
        <p className="break-all">{d.field}: {display(d.from)} → {display(d.to)}</p>
        <p>Equipamento: {d.equipment || '—'} · Motivo: {d.reason || 'Não informado no registro'}</p>
        {d.reviews.map(r => <p key={r.auditId}>{statusLabels[r.outcome]} · v{r.version} · {r.reviewer} · {r.reviewedAt} · {r.rationale}</p>)}
      </article>)}
      {!records.length && <p>Nenhum desvio formal registrado. Eventos anteriores a este recurso permanecem no histórico da coleta.</p>}
    </details>
    {pending.length > 0 && !bundle.validation.locked && <fieldset disabled={dirty || saving} className="mt-2 grid gap-2">
      <label>Desvio para revisão
        <select className="block w-full rounded border bg-transparent p-2" value={selected} onChange={e => {select(e.target.value); setRationale('');}}>
          <option value="">Selecione</option>
          {pending.map(d => <option key={d.id} value={d.id}>{labels[d.kind]} · {d.key} · {d.field} · {statusLabels[d.status]}</option>)}
        </select>
      </label>
      <label>Identificação declarada do revisor (diferente do autor)
        <input className="block w-full rounded border bg-transparent p-2" value={reviewer} onChange={e => setReviewer(e.target.value)} />
      </label>
      <label>Resultado documental
        <select className="block w-full rounded border bg-transparent p-2" value={outcome} onChange={e => setOutcome(e.target.value as ReviewOutcome)}>
          <option value="documented">Documentado — sem aceite científico</option>
          <option value="escalated">Escalado — manter pendência</option>
        </select>
      </label>
      <label>Fundamento da revisão (motivo, circunstâncias e impacto observado)
        <textarea className="block w-full rounded border bg-transparent p-2" value={rationale} onChange={e => setRationale(e.target.value)} />
      </label>
      <button type="button" className="rounded border p-2 disabled:opacity-50" disabled={!record || !reviewer.trim() || !rationale.trim()} onClick={() => void submit()}>
        Registrar revisão documental
      </button>
    </fieldset>}
  </section>;
}
