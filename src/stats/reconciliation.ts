/** PE-08 preliminary identity reconciliation. Inputs must belong to one study/version.
 * No statistical eligibility or deviation approval is inferred here.
 */
export interface ReconciliationRow {
  plannedRunId?: string | null;
  runOrder: number;
  value?: number | null;
  analyst?: string;
  day?: string;
  lot?: string;
  sample?: string;
  replicate?: number;
  specimen?: string;
  partId?: string;
  destructive?: boolean;
}
const factors = [
  'analyst',
  'day',
  'lot',
  'sample',
  'replicate',
  'specimen',
  'partId',
  'destructive',
] as const;
export function reconcileExecutions(
  plan: readonly ReconciliationRow[],
  actual: readonly ReconciliationRow[],
) {
  const expected = new Map<string, ReconciliationRow>();
  for (const row of plan) {
    const id = row.plannedRunId?.trim();
    if (!id || expected.has(id)) throw new Error('Plano com identidade ausente ou duplicada');
    expected.set(id, row);
  }
  const seen = new Set<string>();
  const consumed = new Set<string>();
  const extras: number[] = [],
    duplicates: number[] = [],
    reused: number[] = [];
  const pending: number[] = [],
    invalid: number[] = [],
    reordered: number[] = [];
  const changed: { index: number; fields: string[] }[] = [];
  let matched = 0;
  actual.forEach((row, index) => {
    const specimen = row.specimen?.trim();
    if (row.destructive && specimen && Number.isFinite(row.value)) {
      if (consumed.has(specimen)) reused.push(index);
      consumed.add(specimen);
    }
    const id = row.plannedRunId?.trim();
    if (id && seen.has(id)) {
      duplicates.push(index);
      return;
    }
    if (id) seen.add(id);
    const target = id ? expected.get(id) : undefined;
    if (!target) {
      extras.push(index);
      return;
    }
    matched++;
    const fields = factors.filter((field) => (target[field] ?? '') !== (row[field] ?? ''));
    if (fields.length) changed.push({ index, fields });
    if (target.runOrder !== row.runOrder) reordered.push(index);
    if (row.value == null) pending.push(index);
    else if (!Number.isFinite(row.value)) invalid.push(index);
  });
  const missing = [...expected.keys()].filter((id) => !seen.has(id));
  return {
    planned: plan.length,
    actual: actual.length,
    matched,
    missing,
    extras,
    duplicates,
    reused,
    pending,
    invalid,
    reordered,
    changed,
    requiresReview: !!(
      missing.length ||
      extras.length ||
      duplicates.length ||
      reused.length ||
      pending.length ||
      invalid.length ||
      changed.length
    ),
  };
}
