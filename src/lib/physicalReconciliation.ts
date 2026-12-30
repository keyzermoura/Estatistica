import { sha256Sync } from './auditChain';
import { stableStringify } from './utils';
import type { AuditLog, DesignRecord, RunRow, Measurement } from './types';
import { createLinkCheck } from './validation';
import { reconcileExecutions } from '../stats/reconciliation';
import { reconcileIds } from './reconcileIds';

export const planFingerprint = (design: DesignRecord) => sha256Sync(stableStringify(design));

export function executionReview(plan: RunRow[], data: Measurement[]) {
  const result = reconcileExecutions(plan, data);
  const check = createLinkCheck(new Map(plan.map(run => [run.plannedRunId,run])));
  const incompatible: number[] = [];
  data.forEach((m,index)=>{
    try { check(m); } catch { incompatible.push(index); }
  });
  // Rótulos reais em correspondência biunívoca preservam a estrutura dos fatores.
  const {missing,extras,duplicates,reused,pending,invalid,changed}=result;
  const requiresReview = [missing,extras,duplicates,reused,pending,invalid,incompatible].some(v=>v.length>0)
    || changed.some(c=>c.fields.includes('specimen'));
  return {...result,incompatible,requiresReview};
}

export function physicalBalance(plan: RunRow[], data: Measurement[]) {
  const balance = reconcileIds(plan, data.map((m, i) => ({
    line: i + 1, plannedRunId: m.plannedRunId,
    state: Number.isFinite(m.value) ? 'filled' : 'pending',
  })));
  return {...balance, execution: executionReview(plan,data)};
}

export type Replacement = {
  run: string;
  key: string;
  reason?: string;
  from: string;
  to: string;
  equipment: string;
  order: number;
};

// Eventos em ordem de gravação. Uma reserva sem valor não comprova consumo.
export function checkConsumption(events: AuditLog[], current: Measurement[], next: Measurement[], retiring = false) {
  const retired = new Set<string>();
  const used = new Map<string, string>();
  const last = new Map<string, string>();
  function record(m: Measurement) {
    const cp = m.specimen?.trim();
    if (!cp || !Number.isFinite(m.value)) return;
    const key = m.plannedRunId ? 'run:' + m.plannedRunId : 'row:' + m.id;
    used.set(cp, key);
    last.set(key, cp);
  }
  for (const event of events) {
    if (event.entity === 'specimen' && event.action === 'retire') {
      const item = event.after as Disposition;
      retired.add(item.specimen);
      last.set(item.key, item.specimen);
    } else if (event.entity === 'measurements') {
      const batch = event.after as { measurements?: Measurement[] } | null;
      batch?.measurements?.forEach(record);
    } else if (event.entity === 'measurement' && event.after) {
      record(event.after as Measurement);
    }
  }
  current.forEach(record);
  const replacements: Replacement[] = [];
  for (const row of next) {
    const cp = row.specimen?.trim();
    if (!cp) continue;
    const key = row.plannedRunId ? 'run:' + row.plannedRunId : 'row:' + row.id;
    const previous = last.get(key);
    if (retiring && (retired.has(cp) || used.has(cp))) throw new Error('Corpo já consumido ou baixado.');
    if (retired.has(cp) && (previous !== cp || Number.isFinite(row.value))) {
      throw new Error('Corpo de prova indisponível por consumo, perda ou descarte: ' + cp);
    }
    if (used.has(cp) && (used.get(cp) !== key || previous !== cp)) {
      throw new Error('Corpo de prova já consumido neste estudo: ' + cp);
    }
    if (previous && previous !== cp && Number.isFinite(row.value)) {
      replacements.push({ key, run: row.plannedRunId || row.id, from: previous, to: cp,
        equipment: row.equipment, order: row.runOrder });
    }
  }
  return replacements;
}

export const dispositions = ['Consumo sem resultado', 'Perda', 'Descarte'] as const;
export function executionKey(m: Measurement) {
  return m.plannedRunId ? 'run:' + m.plannedRunId : 'row:' + m.id;
}
export type Disposition = {
  key: string;
  specimen: string;
  status: typeof dispositions[number];
  equipment: string;
  order: number;
};
export const tracked = ['analyst', 'day', 'lot', 'runOrder', 'equipment', 'sample', 'partId', 'specimen'] as const;
export type Reasons = Record<string, string>;

export function factorChanges(events: AuditLog[], current: Measurement[], next: Measurement[]) {
  const previous = new Map<string, Measurement>();
  function remember(m: Measurement) {
    if (m.plannedRunId) previous.set(m.plannedRunId, m);
  }
  for (const event of events) {
    if (event.entity === 'measurements') {
      (event.after as { measurements?: Measurement[] } | null)?.measurements?.forEach(remember);
    } else if (event.entity === 'measurement' && event.after) remember(event.after as Measurement);
  }
  current.forEach(remember);
  return next.flatMap(m => {
    const old = m.plannedRunId && previous.get(m.plannedRunId);
    if (!old) return [];
    return tracked.filter(field => old[field] !== m[field]).map(field => ({
      key: executionKey(m), field, from: old[field], to: m[field], equipment: m.equipment,
    }));
  });
}
