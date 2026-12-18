import type { Measurement, PhysicalSchedule, RunRow } from '../lib/types';

// Cada componente conexo do grafo bipartido impõe uma dependência linear.
export function support(pairs: readonly (readonly [string, string])[]) {
  const parent = new Map<string, string>();
  function root(x: string) {
    if (!parent.has(x)) parent.set(x, x);
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)!)!);
      x = parent.get(x)!;
    }
    return x;
  }
  let additive = 0;
  const cells = new Set<string>();
  for (const [a, b] of pairs) {
    const u = root('a:' + a);
    const v = root('b:' + b);
    if (u !== v) {
      parent.set(u, v);
      additive++;
    }
    cells.add(JSON.stringify([a, b]));
  }
  const linked = (x: string, y: string) =>
    parent.has(x) && parent.has(y) && root(x) === root(y);
  return {
    additive, saturated: cells.size, components: parent.size - additive,
    dfAdditive: pairs.length - additive, dfCells: pairs.length - cells.size,
    sameContrast: (a: string, b: string) => linked('a:' + a, 'a:' + b),
    cell: (a: string, b: string) => cells.has(JSON.stringify([a, b])),
    difference: (a: string, b: string, c: string, d: string) =>
      (linked('a:' + a, 'a:' + c) && linked('b:' + b, 'b:' + d)) ||
      (linked('a:' + a, 'b:' + b) && linked('a:' + c, 'b:' + d)),
  };
}

// Posto antes da projeção dos efeitos fixos. Partições estritamente aninhadas.
export function nestedRank(groups: string[][]) {
  if (!groups.length) return 0;
  const n = groups[0].length;
  const sizes = new Set([n]);
  for (const [i, group] of groups.entries()) {
    if (group.length !== n) throw new Error('Comprimentos incompatíveis.');
    const parents = new Map<string, string>();
    group.forEach((key, j) => {
      const upper = i ? groups[i - 1][j] : '';
      if (parents.has(key) && parents.get(key) !== upper) throw new Error('Grupos não aninhados.');
      parents.set(key, upper);
    });
    sizes.add(parents.size);
  }
  return n ? sizes.size : 0;
}

type Row = Pick<Measurement, 'plannedRunId' | 'value' | 'analyst' | 'lot' | 'day' | 'partId' | 'specimen' | 'sample'>;
export function impact(plan: RunRow[], schedule: PhysicalSchedule, data: Row[]) {
  const byId = new Map<string, Row>();
  const collisions = new Set<string>();
  for (const row of data) {
    const id = row.plannedRunId?.trim();
    if (!id) continue;
    if (byId.has(id)) collisions.add(id);
    byId.set(id, row);
  }
  const observed: Row[] = [];
  let shiftedCells = 0;
  const counts = new Map<string, number>();
  for (const run of plan) {
    const id = run.plannedRunId?.trim();
    const m = id && !collisions.has(id) ? byId.get(id) : undefined;
    const cell = JSON.stringify([run.analyst, run.day, run.lot, run.sample]);
    const count = counts.get(cell) ?? 0;
    if (m && Number.isFinite(m.value)) {
      if (m.analyst !== run.analyst || m.day !== run.day || m.lot !== run.lot || m.sample !== run.sample) shiftedCells++;
      observed.push(m);
      counts.set(cell, count + 1);
    } else counts.set(cell, count);
  }
  const values = [...counts.values()];
  const units = observed.map(m => (schedule.destructive ? m.specimen : m.partId)?.trim() ?? '');
  const blocks = observed.map(m => JSON.stringify([m.analyst, m.lot]));
  const origins = observed.map((m, i) => JSON.stringify([blocks[i], m.sample]));
  const fixed = observed.map(m => JSON.stringify([m.analyst.trim(), m.day.trim(), m.lot.trim()]));
  const groups = schedule.destructive ? origins : units;
  const complete = observed.every((m, i) => m.analyst.trim() && m.day.trim() && m.lot.trim() &&
    (schedule.destructive ? m.sample.trim() : groups[i]));
  return {
    projection: complete ? projectedPair(fixed, groups) : null,
    n: observed.length, total: plan.length, shiftedCells,
    empty: values.filter(n => !n).length,
    partial: values.filter(n => n && n < schedule.repeats).length,
    unequal: new Set(values).size > 1,
    day: support(observed.map(m => [m.analyst.trim(), m.day.trim()])),
    lot: support(observed.map(m => [m.analyst.trim(), m.lot.trim()])),
    unitRank: units.every(Boolean) ? nestedRank([units]) : null,
    originRank: schedule.destructive ? nestedRank([blocks, origins]) : null,
  };
}

// Posto de K'ZZ'K e K'K para contrastes internos às células fixas.
// Para dois registros da mesma célula, a razão das formas quadráticas
// no contraste pareado é 0 (mesmo grupo) ou 1 (grupos diferentes).
export function projectedPair(cells: string[], groups: string[]) {
  if (cells.length !== groups.length) throw new Error('Dimensões incompatíveis.');
  const buckets = new Map<string, Set<string>>();
  const seen = new Set<string>();
  let equal = false;
  let different = false;
  let shared = false;
  cells.forEach((cell, i) => {
    const bucket = buckets.get(cell) ?? new Set<string>();
    if (bucket.has(groups[i])) equal = true;
    bucket.add(groups[i]);
    buckets.set(cell, bucket);
  });
  const df = cells.length - buckets.size;
  for (const bucket of buckets.values()) {
    if (bucket.size < 2) continue;
    different = true;
    for (const group of bucket) {
      if (seen.has(group)) shared = true;
      seen.add(group);
    }
  }
  // Se todos os pares internos são distintos, um grupo comum a duas
  // células com contrastes produz covariância cruzada não nula.
  const rank = !df ? 0 : different && (equal || shared) ? 2 : 1;
  return { df, rank, absorbed: df > 0 && !different };
}
