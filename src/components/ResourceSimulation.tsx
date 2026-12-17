import { useState } from 'react';
import {
  evaluateScenario,
  readScenarios,
  scenarioCsv,
  storageKey,
  type Scenario,
  type Context,
} from '../lib/resourceScenarios';
import { downloadText } from '../lib/utils';

import type { ResourceAssumptions } from '../stats/resourceSimulation';

const initial: ResourceAssumptions = {
  reservePercent: 0,
  dailyCapacity: 48,
  preparationMinutesPerUnit: null,
  measurementMinutesPerRun: null,
  costPerUnit: null,
  costPerRun: null,
  source: '',
};
const fields = [
  ['reservePercent', 'Reserva (%)'],
  ['dailyCapacity', 'Capacidade diária (execuções)'],
  ['preparationMinutesPerUnit', 'Preparação (min/unidade)'],
  ['measurementMinutesPerRun', 'Medição (min/execução)'],
  ['costPerUnit', 'Material (R$/unidade)'],
  ['costPerRun', 'Execução (R$/execução)'],
] as const;
export function ResourceSimulation({
  context,
  confirmed,
}: {
  context: Context;
  confirmed: boolean;
}) {
  const schedule = context.baseline;
  const [message, setMessage] = useState('');
  const key = storageKey(context);
  const [scenarios, setScenarios] = useState<Scenario[]>([
    {
      id: 1,
      assumptions: initial,
      days: schedule.days,
      lots: schedule.lots,
      samples: schedule.samples,
      analysts: schedule.analysts,
      repeats: schedule.repeats,
    },
  ]);
  const [nextId, setNextId] = useState(2);
  const update = (id: number, patch: Partial<ResourceAssumptions>) =>
    setScenarios((prev) =>
      prev.map((s) => (s.id === id ? { ...s, assumptions: { ...s.assumptions, ...patch } } : s)),
    );
  const evaluated = scenarios.map((s) => {
    try {
      return { result: evaluateScenario(s, schedule), error: '' };
    } catch (e) {
      return { result: null, error: e instanceof Error ? e.message : 'Premissas inválidas.' };
    }
  });
  const disabled = !confirmed || evaluated.some((e) => !e.result);
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          schema: 'PE05-local-1',
          context,
          savedAt: new Date().toISOString(),
          scenarios,
        }),
      );
      setMessage('Cenários salvos neste navegador.');
    } catch {
      setMessage('Não foi possível salvar os cenários neste navegador.');
    }
  }
  function recover() {
    try {
      const restored = readScenarios(localStorage.getItem(key), context);
      setScenarios(restored);
      setNextId(Math.max(...restored.map((s) => s.id)) + 1);
      setMessage('Cenários recuperados.');
    } catch {
      setMessage('Nenhum registro válido disponível para este plano.');
    }
  }
  return (
    <section
      onChange={() => setMessage('')}
      aria-label="Simulação de recursos"
      className="rounded-lg border p-4 space-y-4"
    >
      <h3 className="font-semibold">Simulação de recursos — PE-05</h3>
      <p className="text-sm">
        O salvamento substitui a cópia local deste plano neste navegador. Recuperar substitui as
        edições em tela. Os cenários ficam fora do plano oficial e do backup SQLite. Premissas não
        informadas permanecem indeterminadas.
      </p>
      {!confirmed && <p>Salve o delineamento antes de registrar ou exportar cenários.</p>}
      <div className="flex flex-wrap gap-3 text-sm">
        <button
          className="rounded border px-3 py-2 disabled:opacity-50"
          type="button"
          disabled={disabled}
          onClick={save}
        >
          Salvar cenários
        </button>
        <button
          className="rounded border px-3 py-2 disabled:opacity-50"
          type="button"
          disabled={!confirmed}
          onClick={recover}
        >
          Recuperar cenários
        </button>
        <button
          className="rounded border px-3 py-2 disabled:opacity-50"
          type="button"
          disabled={disabled}
          onClick={() =>
            downloadText(
              scenarioCsv(context, scenarios, new Date().toISOString()),
              'cenarios-pe05.csv',
              'text/csv;charset=utf-8',
            )
          }
        >
          Exportar cenários CSV
        </button>
      </div>
      <p role="status">{message}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {scenarios.map((s, index) => {
          const { result, error } = evaluated[index];
          return (
            <article key={s.id} className="rounded border p-3 space-y-2">
              <h4 className="font-medium">Cenário {s.id}</h4>
              {(
                [
                  ['days', 'Dias'],
                  ['lots', 'Lotes'],
                  ['samples', 'Amostras por grupo'],
                  ['analysts', 'Analistas'],
                  ['repeats', 'Repetições por dia'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block text-sm">
                  {label}
                  <input
                    className="block w-full rounded border p-1"
                    type="number"
                    min={1}
                    step={1}
                    value={s[key] || ''}
                    onChange={(e) =>
                      setScenarios((prev) =>
                        prev.map((x) =>
                          x.id === s.id ? { ...x, [key]: Number(e.target.value) } : x,
                        ),
                      )
                    }
                  />
                </label>
              ))}

              {fields.map(([key, label]) => (
                <label key={key} className="block text-sm">
                  {label}
                  <input
                    className="block w-full rounded border p-1"
                    type="number"
                    min={key === 'dailyCapacity' ? 1 : 0}
                    step={key === 'dailyCapacity' ? 1 : 'any'}
                    value={s.assumptions[key] ?? ''}
                    onChange={(e) =>
                      update(s.id, { [key]: e.target.value === '' ? null : Number(e.target.value) })
                    }
                  />
                </label>
              ))}
              <label className="block text-sm">
                Fonte das premissas
                <input
                  className="block w-full rounded border p-1"
                  value={s.assumptions.source}
                  onChange={(e) => update(s.id, { source: e.target.value })}
                />
              </label>
              {result ? (
                <dl className="text-sm space-y-1">
                  <dt>Unidades físicas / execuções</dt>
                  <dd>
                    {result.units} / {result.runs}
                  </dd>
                  <dt>Reserva / total de unidades</dt>
                  <dd>
                    {result.reserve} / {result.totalUnits}
                  </dd>
                  <dt>Esforço total (min)</dt>
                  <dd>{result.effortMinutes ?? 'Indeterminado'}</dd>
                  <dt>Custo direto (R$)</dt>
                  <dd>
                    {result.totalCost === null ? 'Indeterminado' : result.totalCost.toFixed(2)}
                  </dd>
                  <dt>Dias mínimos agregados</dt>
                  <dd>{result.minimumDays}</dd>
                  <dt>Capacidade diária</dt>
                  <dd>
                    {result.exceedsDailyCapacity
                      ? 'Insuficiente'
                      : 'Suficiente em termos agregados'}
                  </dd>
                </dl>
              ) : (
                <p role="status" className="text-sm">
                  {error}
                </p>
              )}
              <button
                type="button"
                className="rounded border px-2 py-1 text-sm"
                disabled={scenarios.length >= 4}
                onClick={() => {
                  setMessage('');
                  setScenarios((prev) => [
                    ...prev,
                    { ...s, id: nextId, assumptions: { ...s.assumptions } },
                  ]);
                  setNextId((n) => n + 1);
                }}
              >
                Duplicar cenário
              </button>
              {confirmed && result && (
                <button
                  type="button"
                  className="ml-2 text-sm underline"
                  onClick={() =>
                    downloadText(
                      JSON.stringify(
                        {
                          schema: 'PE05-scenario-1',
                          scenario: s,
                          baseline: schedule,
                          context,
                          exportedAt: new Date().toISOString(),
                          result,
                        },
                        null,
                        2,
                      ),
                      `cenario-pe05-${s.id}.json`,
                      'application/json',
                    )
                  }
                >
                  Exportar cenário JSON
                </button>
              )}
              {scenarios.length > 1 && (
                <button
                  type="button"
                  className="ml-2 text-sm underline"
                  onClick={() => {
                    setMessage('');
                    setScenarios((prev) => prev.filter((x) => x.id !== s.id));
                  }}
                >
                  Remover cenário
                </button>
              )}
            </article>
          );
        })}
      </div>
      <p className="text-xs">
        Não estima poder, precisão ou conformidade. Dias agregados não equivalem a cronograma real.
        Reserva não é preparada nem medida automaticamente.
      </p>
    </section>
  );
}
