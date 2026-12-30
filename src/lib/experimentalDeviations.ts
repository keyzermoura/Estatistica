import type { AuditLog } from './types';

export type DeviationChange = {
  key: string;
  kind: 'replacement' | 'factor' | 'removal' | 'disposition' | 'planned_mismatch';
  field: string;
  from: unknown;
  to: unknown;
  equipment: string;
  reason: string | null;
};
export type DeviationRecord = DeviationChange & {
  schema: 'PE08-DEV/1';
  id: string;
  study: string;
  version: number;
  designId: string | null;
  planHash: string | null;
  source: 'create' | 'update' | 'replace' | 'delete' | 'retire';
  scientificApproval: false;
};
export type ReviewOutcome = 'documented' | 'escalated';
export type DeviationReview = {
  schema: 'PE08-REVIEW/1';
  deviationId: string;
  version: number;
  outcome: ReviewOutcome;
  rationale: string;
  scientificApproval: false;
};
export type RegisteredDeviation = DeviationRecord & {
  author: string;
  registeredAt: string;
  reviews: (DeviationReview & { reviewer: string; reviewedAt: string; auditId: string })[];
  status: 'pending' | ReviewOutcome;
};

/** A trilha do estudo é recebida em ordem decrescente de gravação.
 * Uma revisão documenta a ocorrência; jamais aprova o modelo ou substitui a reconciliação.
 */
export function experimentalDeviations(audit: readonly AuditLog[]): RegisteredDeviation[] {
  const records = new Map<string, RegisteredDeviation>();
  for (const event of [...audit].reverse()) {
    if (event.entity !== 'experimental_deviation') continue;
    if (event.action === 'register') {
      const d = event.after as DeviationRecord;
      if (d?.schema !== 'PE08-DEV/1' || !d.id || d.study !== event.validationId ||
          d.scientificApproval !== false || records.has(d.id))
        throw new Error('Registro formal de desvio inconsistente.');
      records.set(d.id, { ...d, author: event.actor, registeredAt: event.timestamp,
        reviews: [], status: 'pending' });
    } else if (event.action === 'review') {
      const review = event.after as DeviationReview;
      const d = records.get(review?.deviationId);
      if (review?.schema !== 'PE08-REVIEW/1' || !d ||
          review.scientificApproval !== false || !['documented', 'escalated'].includes(review.outcome) ||
          !review.rationale?.trim() || !event.actor.trim() ||
          event.actor.trim().toLowerCase() === d.author.trim().toLowerCase() ||
          review.version < d.version || d.status === 'documented')
        throw new Error('Revisão formal de desvio inconsistente.');
      d.reviews.push({ ...review, reviewer: event.actor, reviewedAt: event.timestamp, auditId: event.id });
      d.status = review.outcome;
    } else {
      throw new Error('Operação formal de desvio desconhecida.');
    }
  }
  return [...records.values()].reverse();
}
