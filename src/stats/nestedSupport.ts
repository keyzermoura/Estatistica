import type { RunRow } from '../lib/types';

// Destructive runs consume distinct specimens. Repetitions within an origin
// cannot restore contrasts between independent origins.
export function nestedSupport(plan: RunRow[], observed: RunRow[]) {
  if (!plan.some(r => r.destructive)) return null;
  const groups = new Map<string, {
    analyst: string; lot: string; origins: Set<string>; retained: Set<string>;
    expected: number; plannedCells: Set<string>; counts: Map<string, number>;
  }>();
  const parent = (r: RunRow) => JSON.stringify([r.analyst,r.lot]);
  const cell = (r: RunRow) => JSON.stringify([r.sample,r.day]);
  const owners = new Map<string,string>();
  const specimens = new Set<string>();
  let invalid = false;
  for (const r of plan) {
    const key = parent(r);
    if (!r.destructive || !r.sample || !r.specimen || specimens.has(r.specimen) ||
        (owners.has(r.sample) && owners.get(r.sample) !== key)) invalid = true;
    owners.set(r.sample,key);
    if (r.specimen) specimens.add(r.specimen);
    if (!groups.has(key)) groups.set(key, {analyst:r.analyst,lot:r.lot,origins:new Set(),
      retained:new Set(), expected:0, plannedCells:new Set(), counts:new Map()});
    const group = groups.get(key)!;
    group.expected++;
    group.origins.add(r.sample);
    group.plannedCells.add(cell(r));
  }
  for (const r of observed) {
    const group = groups.get(parent(r))!;
    group.retained.add(r.sample);
    group.counts.set(cell(r), (group.counts.get(cell(r)) ?? 0)+1);
  }
  const rows = [...groups.values()].map(g => {
    const counts = [...g.counts.values()];
    const missing = g.plannedCells.size - counts.length;
    const singles = counts.filter(n=>n===1).length;
    const withinDf = counts.reduce((sum,n)=>sum+n-1,0);
    const lost = [...g.origins].filter(id=>!g.retained.has(id));
    const retainedRuns = counts.reduce((sum,n)=>sum+n,0);
    const state = invalid || g.retained.size < 2 || !withinDf ? 'sem suporte'
      : retainedRuns < g.expected || singles ? 'revisar' : 'observado';
    return {analyst:g.analyst,lot:g.lot,planned:g.origins.size,retained:g.retained.size,
      lost,missing,singles,withinDf,state};
  });
  const unsupported = rows.filter(r=>r.state==='sem suporte').length;
  const review = rows.filter(r=>r.state==='revisar').length;
  const state = unsupported ? 'sem suporte' : review ? 'revisar' : 'observado';
  const detail = invalid ? 'Revise a identidade das origens e dos corpos de prova do plano.'
    : unsupported + ' grupos sem contraste entre origens ou sem repetição interna e ' +
      review + ' demais grupos com células incompletas em ' + rows.length + ' combinações de analista e lote.';
  return {rows,invalid,state,detail};
}
