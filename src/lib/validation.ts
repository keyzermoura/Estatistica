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
} from './types';

export interface MeasurementIdentity {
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
  rows.forEach((row, index) => {
    const line = Number.isFinite(row.runOrder) ? Number(row.runOrder) : index + 1;
    if (requiresPart && !String(row.partId ?? '').trim()) {
      issues.push(
        `Linha ${line}: o identificador da peça (part_id) é obrigatório para a família ${family}.`,
      );
    }
    const destructive = row.destructive === true || Number(row.destructive) === 1;
    if (destructive && !String(row.specimen ?? '').trim()) {
      issues.push(
        `Linha ${line}: medições destrutivas exigem a identificação do corpo de prova (specimen).`,
      );
    }
  });
  return issues;
}

const MAX_REPORTED_ISSUES = 8;

/**
 * Contrato mínimo de integridade para a coleta dimensional AN-05.
 * Não infere Analista a partir de Equipamento e não altera/renumera réplicas.
 * A chave da célula deliberadamente não inclui Equipamento: ele só será fator
 * quando declarado no protocolo (D02).
 */
export interface An05IntegrityRow extends MeasurementIdentity {
  validationId?: string;
  analyst?: string | null;
  equipment?: string | null;
  day?: string | null;
  replicate?: number | null;
}

export function validateAn05MeasurementData(rows: ReadonlyArray<An05IntegrityRow>): string[] {
  const issues: string[] = [];
  const seenReplicates = new Map<string, number>();
  rows.forEach((row, index) => {
    const line = Number.isFinite(row.runOrder) ? Number(row.runOrder) : index + 1;
    const analyst = String(row.analyst ?? '').trim();
    const equipment = String(row.equipment ?? '').trim();
    const partId = String(row.partId ?? '').trim();
    const day = String(row.day ?? '').trim();
    const validationId = String(row.validationId ?? '').trim();
    const replicate = row.replicate;

    if (!analyst) {
      issues.push(
        `Linha ${line}: Analista obrigatório para AN-05; Equipamento (${equipment || 'não informado'}) não substitui Analista.`,
      );
    }
    if (!partId) {
      issues.push(`Linha ${line}: identificador da peça (partId) obrigatório para AN-05.`);
    }
    if (!day) {
      issues.push(`Linha ${line}: Dia obrigatório para AN-05.`);
    }
    if (!Number.isInteger(replicate) || Number(replicate) < 1) {
      issues.push(`Linha ${line}: Réplica deve ser um inteiro positivo explicitamente informado.`);
    }
    if (analyst && partId && day && Number.isInteger(replicate) && Number(replicate) > 0) {
      const cell = [validationId, partId, analyst, day, String(replicate)].join('\\u0000');
      const previous = seenReplicates.get(cell);
      if (previous !== undefined) {
        issues.push(
          `Linha ${line}: Réplica ${replicate} duplicada na mesma célula Peça × Analista × Dia (primeira ocorrência na linha ${previous}).`,
        );
      } else {
        seenReplicates.set(cell, line);
      }
    }
  });
  return issues;
}

/**
 * Identifica lacunas na sequência de réplicas por célula AN-05.
 * É aviso de desbalanceamento: não renumera nem completa observações.
 */
export function validateAn05ReplicateSequence(
  rows: ReadonlyArray<An05IntegrityRow>,
): string[] {
  const cells = new Map<string, { label: string; replicates: Set<number> }>();
  for (const row of rows) {
    const analyst = String(row.analyst ?? '').trim();
    const partId = String(row.partId ?? '').trim();
    const day = String(row.day ?? '').trim();
    const replicate = row.replicate;
    if (
      !analyst ||
      !partId ||
      !day ||
      !Number.isInteger(replicate) ||
      Number(replicate) < 1
    ) continue;
    const key = [
      String(row.validationId ?? '').trim(),
      partId,
      analyst,
      day,
    ].join('\\u0000');
    const label = `Peça ${partId} × Analista ${analyst} × Dia ${day}`;
    const cell = cells.get(key) ?? { label, replicates: new Set<number>() };
    cell.replicates.add(Number(replicate));
    cells.set(key, cell);
  }
  const warnings: string[] = [];
  for (const cell of cells.values()) {
    const ordered = [...cell.replicates].sort((a, b) => a - b);
    const missing: number[] = [];
    let expected = 1;
    let truncated = false;
    for (const replicate of ordered) {
      const gap = Math.max(0, replicate - expected);
      const slots = 20 - missing.length;
      for (let index = 0; index < Math.min(gap, slots); index += 1) {
        missing.push(expected + index);
      }
      if (gap > slots) truncated = true;
      expected = replicate + 1;
    }
    if (missing.length) {
      const suffix = truncated ? ', …' : '';
      warnings.push(
        `${cell.label}: sequência de réplicas com lacuna(s) (${missing.join(', ')}${suffix} ausente(s)); confira o desbalanceamento. Nenhuma réplica foi renumerada.`,
      );
    }
  }
  return warnings;
}

export function assertAn05MeasurementData(rows: ReadonlyArray<An05IntegrityRow>): void {
  const issues = validateAn05MeasurementData(rows);
  if (!issues.length) return;
  const visible = issues.slice(0, MAX_REPORTED_ISSUES);
  if (issues.length > visible.length) {
    visible.push(`… e mais ${issues.length - visible.length} problema(s).`);
  }
  throw new Error(visible.join(' '));
}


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
