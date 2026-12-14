/**
 * Validações estruturais do modelo de dados.
 *
 * Estas regras protegem a integridade dos campos introduzidos na migração v2:
 * família de método, limites de tolerância e identificação de peças/corpos de
 * prova. Elas são aplicadas tanto na importação de planilhas quanto no
 * repositório, para que nenhuma escrita contorne a validação.
 */

import {
  METHOD_FAMILY_VALUES,
  type Method,
  type MethodFamily,
  type RunRow,
  type Measurement,
} from './types';

export interface MeasurementIdentity {
  plannedRunId?: string;
  runOrder?: number;
  partId?: string | null;
  specimen?: string | null;
  destructive?: boolean | number | null;
}

/** Normaliza o valor lido do banco/planilha; desconhecidos viram analytical. */
export function normalizeMethodFamily(value: unknown): MethodFamily {
  const key = String(value ?? '').trim().toLowerCase();
  return (METHOD_FAMILY_VALUES as string[]).includes(key)
    ? (key as MethodFamily)
    : 'analytical';
}

/**
 * LSL e USL, quando ambos informados, precisam definir um intervalo válido.
 * Retorna uma lista de mensagens (vazia quando não há erro).
 */
export function validateMethodTolerance(
  method: Pick<Method, 'lsl' | 'usl'>,
): string[] {
  if (method.lsl === null || method.usl === null) return [];
  if (!(method.lsl < method.usl)) {
    return [
      `O limite inferior de tolerância (LSL = ${method.lsl}) deve ser menor que o limite superior (USL = ${method.usl}).`,
    ];
  }
  return [];
}

export function assertMethodTolerance(method: Pick<Method, 'lsl' | 'usl'>): void {
  const issues = validateMethodTolerance(method);
  if (issues.length) throw new Error(issues.join(' '));
}

/**
 * Regras de importação/gravação das medições:
 *  - famílias dimensional e físico não destrutivo exigem `part_id`;
 *  - `destructive = 1` exige `specimen` (ensaio físico destrutivo).
 *
 * As demais famílias não são restringidas nesta etapa.
 */
export function validateMeasurementIdentities(
  rows: MeasurementIdentity[],
  family: MethodFamily,
): string[] {
  const issues: string[] = [];
  const requiresPart =
    family === 'dimensional' || family === 'physical-nondestructive';
  const linked = new Set<string>();
  const consumed = new Set<string>();
  rows.forEach((row, index) => {
    const line = Number.isFinite(row.runOrder) ? Number(row.runOrder) : index + 1;
    if (requiresPart && !String(row.partId ?? '').trim()) {
      issues.push(
        `Linha ${line}: o identificador da peça (part_id) é obrigatório para a família ${family}.`,
      );
    }
    const destructive = row.destructive === true || Number(row.destructive) === 1;
    const link = row.plannedRunId?.trim();
    if (link) {
      if (linked.has(link)) issues.push(`Linha ${line}: execução planejada ${link} duplicada.`);
      linked.add(link);
    }
    const cp = row.specimen?.trim();
    if (cp && (destructive || family === 'physical-destructive')) {
      if (consumed.has(cp)) issues.push(`Linha ${line}: corpo de prova ${cp} já utilizado.`);
      consumed.add(cp);
    }
    if (destructive && !String(row.specimen ?? '').trim()) {
      issues.push(
        `Linha ${line}: medições destrutivas exigem a identificação do corpo de prova (specimen).`,
      );
    }
  });
  return issues;
}

const MAX_REPORTED_ISSUES = 8;

export function assertMeasurementIdentities(
  rows: MeasurementIdentity[],
  family: MethodFamily,
): void {
  const issues = validateMeasurementIdentities(rows, family);
  if (!issues.length) return;
  const visible = issues.slice(0, MAX_REPORTED_ISSUES);
  if (issues.length > visible.length) {
    visible.push(`… e mais ${issues.length - visible.length} problema(s).`);
  }
  throw new Error(visible.join(' '));
}


type LinkedMeasurement = Pick<Measurement, 'plannedRunId' | 'day' | 'lot' | 'analyst' | 'sample' | 'partId' | 'destructive' | 'replicate' | 'runOrder'>;

/** Mesma verificação na prévia de importação e na gravação, sem inferir vínculos. */
export function createLinkCheck(planned: ReadonlyMap<string | undefined, RunRow>) {
  // Um rótulo real pode substituir o código sintético, desde que a
  // correspondência seja um para um em todas as leituras vinculadas.
  const codes = new Map<string, string>();
  const labels = new Map<string, string>();
  function bind(field: string, code: string, label: string) {
    const key = JSON.stringify([field, code]);
    const value = JSON.stringify([field, label.trim()]);
    if ((codes.has(key) && codes.get(key) !== value) ||
        (labels.has(value) && labels.get(value) !== key)) {
      throw new Error(`Identificação inconsistente de ${field} na coleta vinculada.`);
    }
    codes.set(key, value);
    labels.set(value, key);
  }
  return (m: LinkedMeasurement) => {
    if (!m.plannedRunId) return;
    const run = planned.get(m.plannedRunId);
    if (!run) throw new Error(`Execução ${m.plannedRunId} ausente do delineamento salvo.`);
    bind('analista', run.analyst, m.analyst);
    bind('dia', run.day, m.day);
    bind('lote', run.lot, m.lot);
    bind('amostra', run.sample, JSON.stringify([m.lot.trim(), m.sample.trim()]));
    if (run.partId) bind('peça', run.partId, m.partId ?? '');
    if (m.destructive !== run.destructive || m.replicate !== run.replicate ||
        !m.day.trim() || !m.analyst.trim() || !m.lot.trim() || !m.sample.trim()) {
      throw new Error(`Linha ${m.runOrder} incompatível com a execução ${m.plannedRunId}. Confira natureza, réplica, dia, analista, lote e amostra.`);
    }
  };
}
