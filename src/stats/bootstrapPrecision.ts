import { incompleteBeta } from './distributions';

export const checkpoints = [199, 799, 1999] as const;
export type Counts = { valid: number; exceed: number };
const alpha = 0.05;
const tail = 0.05 / (2 * checkpoints.length);

// Lower Clopper–Pearson endpoint. Symmetry gives the upper endpoint.
function lowerBound(k: number, n: number) {
  if (k === 0) return 0;
  let left = 0, right = 1;
  for (let i = 0; i < 55; i++) {
    const mid = (left + right) / 2;
    if (incompleteBeta(k, n - k + 1, mid) < tail) left = mid;
    else right = mid;
  }
  return (left + right) / 2;
}

export function assessBootstrap(index: number, counts: Counts, previous?: Counts) {
  const n = checkpoints[index];
  const { valid, exceed } = counts;
  const added = valid - (previous?.valid ?? 0);
  const hits = exceed - (previous?.exceed ?? 0);
  if (!n || (!!index !== !!previous) || !Number.isInteger(valid) || !Number.isInteger(exceed)
    || added < 0 || hits < 0 || hits > added || added > n - (checkpoints[index - 1] ?? 0))
    return null;
  // Bound failures both ways, so a failed fit cannot force a decision.
  const lower = lowerBound(exceed, n);
  const upper = 1 - lowerBound(valid - exceed, n);
  const state = valid < 0.95 * n ? 'numerical'
    : upper < alpha ? 'reject'
    : lower > alpha ? 'retain'
    : index === checkpoints.length - 1 ? 'inconclusive' : 'continue';
  return { lower, upper, state, attempts: n, valid, exceed } as const;
}
