import type { AuditLog, Measurement } from './types';
import { reconcileIds } from './reconcileIds';

export function physicalBalance(plan: { plannedRunId?: string }[], data: Measurement[]) {
  return reconcileIds(plan, data.map((m, i) => ({
    line: i + 1, plannedRunId: m.plannedRunId,
    state: Number.isFinite(m.value) ? 'filled' : 'pending',
  })));
}

export type Replacement = {
  run: string;
  from: string;
  to: string;
  equipment: string;
  order: number;
};

// Eventos em ordem de gravação. Uma reserva sem valor não comprova consumo.
export function checkConsumption(events: AuditLog[], current: Measurement[], next: Measurement[]) {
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
    if (event.entity === 'measurements') {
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
    if (used.has(cp) && (used.get(cp) !== key || previous !== cp)) {
      throw new Error('Corpo de prova já consumido neste estudo: ' + cp);
    }
    if (previous && previous !== cp && Number.isFinite(row.value)) {
      replacements.push({ run: row.plannedRunId || row.id, from: previous, to: cp,
        equipment: row.equipment, order: row.runOrder });
    }
  }
  return replacements;
}
