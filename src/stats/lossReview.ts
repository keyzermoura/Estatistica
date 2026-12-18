import type { Measurement, RunRow, ValidationBundle } from '../lib/types';
import { budgetReview } from './budgetReview';
import { support } from './physicalImpact';
import { nestedSupport } from './nestedSupport';

const labels = { analyst: 'Analista', day: 'Dia', lot: 'Lote', sample: 'Origem' };
type Factor = keyof typeof labels;
type Entry = { label: string; expected: number; observed: number };
type Cell = Entry & { missing: string[]; pending: string[]; duplicate: string[] };

// Indicator columns for all three main effects. Bound the cost on large plans.
function jointRank(rows: RunRow[], columns: string[][]) {
  const width = columns.reduce((n, c) => n + c.length, 0);
  if (width > 32) return null;
  const basis = new Map<number, number[]>();
  const seen = new Set<string>();
  for (const row of rows) {
    const codes = [row.analyst, row.day, row.lot];
    const id = JSON.stringify(codes);
    if (seen.has(id)) continue;
    seen.add(id);
    const v = columns.flatMap((levels,i) => levels.map(level => Number(level === codes[i])));
    for (let j = 0; j < width; j++) {
      const scale = v[j];
      if (Math.abs(scale) < 1e-10) continue;
      const pivot = basis.get(j);
      if (!pivot) {
        basis.set(j, v.map(x => x / scale));
        break;
      }
      for (let k = j; k < width; k++) v[k] -= scale * pivot[k];
    }
  }
  return basis.size;
}

export function lossReview(plan: RunRow[], data: Pick<Measurement, 'plannedRunId' | 'value'>[]) {
  const ids = new Map<string, 'numeric' | 'pending' | 'duplicate'>();
  let unlinked = 0;
  for (const m of data) {
    const id = m.plannedRunId?.trim();
    if (!id) { unlinked++; continue; }
    ids.set(id, ids.has(id) ? 'duplicate' :
      Number.isFinite(m.value) ? 'numeric' : 'pending');
  }
  const groups: Record<Factor, Map<string, Entry>> = {
    analyst: new Map(), day: new Map(), lot: new Map(), sample: new Map(),
  };
  const cells = new Map<string, Cell>();
  const factors = Object.keys(labels) as Factor[];
  const observed: RunRow[] = [];
  for (const run of plan) {
    const id = run.plannedRunId?.trim();
    if (!id) throw new Error('Execução do plano físico sem ID.');
    const state = ids.get(id) ?? 'missing';
    ids.delete(id);
    const ok = state === 'numeric';
    if (ok) observed.push(run);
    for (const key of factors) {
      const label = run[key];
      const row = groups[key].get(label) ?? { label, expected: 0, observed: 0 };
      row.expected++;
      if (ok) row.observed++;
      groups[key].set(label, row);
    }
    const parts = factors.map(key => run[key]);
    const key = JSON.stringify(parts);
    const cell: Cell = cells.get(key) ?? { label: parts.join(' · '), expected: 0, observed: 0,
      missing: [], pending: [], duplicate: [] };
    cell.expected++;
    if (state === 'numeric') cell.observed++;
    else cell[state].push(id);
    cells.set(key, cell);
  }
  const levels = factors.map(key => {
    const rows = [...groups[key].values()];
    return { key, label: labels[key], rows, absent: rows.filter(r => !r.observed).map(r => r.label) };
  });
  const messages: string[] = [];
  for (const level of levels) {
    if (!level.absent.length) continue;
    messages.push(level.label + ' · sem resultado utilizável em ' + level.absent.length + ' de ' +
      level.rows.length + ' níveis. ' + (level.key === 'sample' ?
        'Verifique a representatividade do material restante.' :
        'Comparações envolvendo níveis ausentes ficam sem suporte.'));
  }
  const axes = [['analyst','day'], ['analyst','lot'], ['day','lot']] as const;
  const pairs = axes.map(([first, second]) => {
    const project = (r: RunRow) => [r[first], r[second]] as const;
    const plannedRank = support(plan.map(project)).additive;
    const retained = support(observed.map(project));
    if (retained.components > 1)
      messages.push(labels[first] + ' × ' + labels[second] +
        ' · grupos desconectados. Não há suporte para separar os efeitos entre esses grupos.');
    return {
      label: labels[first] + ' × ' + labels[second],
      plannedRank, retainedRank: retained.additive,
      lostRank: plannedRank - retained.additive,
      components: retained.components, residualDf: retained.dfAdditive,
    };
  });
  const affected = [...cells.values()].filter(c => c.observed < c.expected);
  if (observed.length > 0 && affected.length > 0) {
    messages.push('Investigue possível seleção pelo resultado. Mesmo com o posto preservado, perder valores altos ou baixos pode enviesar a média e a variância. Confira os registros originais e documente o motivo das perdas.');
  }
  const singleton = affected.filter(c => c.observed === 1).length;
  if (singleton) messages.push(singleton + ' célula(s) com apenas um resultado. Não há repetição interna nessas células.');
  if (ids.size || unlinked) messages.push(ids.size + ' ID(s) externo(s) e ' + unlinked +
    ' linha(s) sem vínculo ficaram fora do diagnóstico.');
  const duplicates = affected.reduce((n, cell) => n + cell.duplicate.length, 0);
  const identityIssue = duplicates + ids.size + unlinked > 0;
  const unusable = plan.length - observed.length;
  const unsupported = pairs.filter(pair => pair.lostRank > 0 || pair.components !== 1);
  const zeroDf = pairs.filter(pair => pair.residualDf === 0);
  const axesLevels = levels.filter(l => l.key !== 'sample');
  const columns = axesLevels.map(l => l.rows.map(r => r.label));
  const plannedRank = jointRank(plan, columns);
  const retainedRank = jointRank(observed, columns);
  const joint = {plannedRank, retainedRank, maximum: plan.length ? columns.reduce((n,c)=>n+c.length,0) - 2 : 0};
  const concentration = axesLevels.map(({key,label,rows}) => {
    const losses = rows.map(r => ({...r, percent: 100*(r.expected-r.observed)/r.expected}));
    const peak = losses.reduce((p,r)=>Math.max(p,r.percent),0);
    return { key, label, peak, worst: losses.filter(r => peak > 0 && r.percent === peak) };
  });
  const nested = nestedSupport(plan, observed);
  if (nested && nested.state !== 'observado') messages.push('Origens aninhadas · ' + nested.detail);
  const eligibility = {
    nested,
    joint, concentration,
    schema: 'PE09-screening-1', scientificApproval: false, unusable,
    lossPercent: plan.length ? 100 * unusable / plan.length : null,
    criteria: [
      {
        label: 'Vínculos de execução',
        state: identityIssue ? 'revisar' : observed.length ? 'observado' : 'sem suporte',
        detail: `${duplicates} IDs previstos duplicados, ${ids.size} externos e ${unlinked} linhas sem vínculo.`,
      },
      {
        label: 'Cobertura e seleção',
        state: !observed.length ? 'sem suporte' : unusable ? 'revisar' : 'observado',
        detail: unusable ? 'Confira exclusões, censura instrumental e a relação das faltas com o valor medido.'
          : plan.length ? 'Cada ID previsto possui um resultado numérico único.' : 'Sem execuções planejadas.',
      },
      {
        label: 'Contrastes planejados',
        state: unsupported.length || (retainedRank !== null && retainedRank < joint.maximum)
          ? 'sem suporte' : retainedRank === null ? 'revisar' : 'observado',
        detail: unsupported.length ? 'Suporte incompleto em ' + unsupported.map(p=>p.label).join(', ') + '. Revise os contrastes afetados.'
          : retainedRank === null ? 'Revise o modelo conjunto. O cálculo está limitado a 32 níveis somados.'
          : 'Posto aditivo conjunto de analista, dia e lote em ' + retainedRank + ' de ' + joint.maximum +
            ' (plano com posto ' + plannedRank + ').',
      },
      {
        label: 'Repetição e variância',
        state: zeroDf.length ? 'sem suporte' : singleton || unusable ? 'revisar' : 'observado',
        detail: zeroDf.length ? 'Sem graus de liberdade residuais em ' + zeroDf.map(p=>p.label).join(', ') + '.'
          : `${singleton} células com uma só medição. Verifique a precisão e o possível efeito das perdas na variância.`,
      },
      ...(nested ? [{label:'Origens aninhadas', state:nested.state, detail:nested.detail}] : []),
    ],
  };
  return { planned: plan.length, observed: observed.length, levels, affected, pairs, eligibility,
    extras: [...ids.keys()], unlinked, messages };
}

export function exportReview(bundle: ValidationBundle, review: ReturnType<typeof lossReview>) {
  const history = bundle.audit.flatMap(e => {
    if (e.entity === 'specimen' && e.action === 'retire')
      return [{ id: e.id, timestamp: e.timestamp, kind: 'baixa', detail: e.after as unknown, reason: e.reason }];
    if (e.entity !== 'measurements') return [];
    const d = e.after as { deviations?: unknown[]; replacements?: unknown[]; justification?: string } | null;
    if (!d?.deviations?.length && !d?.replacements?.length) return [];
    return [{ id: e.id, timestamp: e.timestamp, kind: 'alterações',
      detail: { deviations: d.deviations, replacements: d.replacements } as unknown, reason: d.justification || '' }];
  });
  return {
    schema: 'VM-PE08-impact/1', study: bundle.validation.id, version: bundle.validation.version,
    plan: bundle.design?.id, seed: bundle.design?.seed, generatedAt: new Date().toISOString(),
    scope: 'Códigos planejados dos IDs com resultado numérico único. Revisão técnica pendente.',
    review, history,
    budgetWarnings: budgetReview(bundle.uncertainty, bundle.method.family === 'physical-destructive'),
  };
}
