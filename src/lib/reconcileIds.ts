export type Observation = {
  plannedRunId?: string | null;
  line: number;
  state: 'pending' | 'filled' | 'rejected';
};

export function reconcileIds(
  plan: readonly { plannedRunId?: string | null }[],
  rows: readonly Observation[],
) {
  const expected = new Set<string>();
  for (const run of plan) {
    const id = run.plannedRunId?.trim();
    if (!id || expected.has(id)) throw new Error('Plano com ID ausente ou duplicado.');
    expected.add(id);
  }
  const groups = new Map<string, Observation[]>();
  const unlinked: number[] = [];
  for (const row of rows) {
    const id = row.plannedRunId?.trim();
    if (!id) {
      unlinked.push(row.line);
      continue;
    }
    const group = groups.get(id) ?? [];
    group.push(row);
    groups.set(id, group);
  }
  const missing = [...expected].filter(id => !groups.has(id));
  const extras: string[] = [];
  const duplicates: { id: string; lines: number[] }[] = [];
  const pending: string[] = [];
  const rejected: string[] = [];
  let filled = 0;
  for (const [id, group] of groups) {
    if (group.length > 1) duplicates.push({ id, lines: group.map(row => row.line) });
    if (!expected.has(id)) extras.push(id);
    else if (group.length === 1) {
      if (group[0].state === 'pending') pending.push(id);
      else if (group[0].state === 'rejected') rejected.push(id);
      else filled++;
    }
  }
  return { total: expected.size, matched: expected.size - missing.length,
    missing, extras, duplicates, unlinked, pending, rejected, filled };
}
