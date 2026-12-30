import { typeAFromPrecisionExplicit, type UncertaintyInputItem } from './uncertainty';

export interface PrecisionEvidence {
  studyId: string;
  evidenceId: string;
  unit: string;
  sd: number;
  studyDof: number | null;
  target: { kind: 'individual' } | { kind: 'independent_mean'; n: number; independenceJustification: string };
}

export function precisionContributionFromEvidence(evidence: PrecisionEvidence): UncertaintyInputItem {
  for (const field of ['studyId', 'evidenceId', 'unit'] as const) {
    if (!evidence[field]?.trim()) throw new Error('Evidência de precisão incompleta: ' + field);
  }
  if (evidence.target.kind === 'independent_mean' && !evidence.target.independenceJustification?.trim()) {
    throw new Error('Justifique a independência dos resultados antes de reduzir a incerteza.');
  }
  const item = typeAFromPrecisionExplicit(evidence.sd, evidence.target, evidence.studyDof);
  return { ...item, notes: [
    item.notes, 'Estudo: ' + evidence.studyId, 'Evidência: ' + evidence.evidenceId,
    'Unidade: ' + evidence.unit,
    evidence.target.kind === 'independent_mean' ? 'Independência: ' + evidence.target.independenceJustification : '',
  ].filter(Boolean).join('; ') };
}

/** Conservative unit check: no implicit conversion or dimensional equivalence. */
export function assertPrecisionUnit(unit: string, measurandUnit: string): void {
  if (!unit.trim() || !measurandUnit.trim() || unit.trim() !== measurandUnit.trim()) {
    throw new Error('A unidade da contribuição deve coincidir com a unidade do mensurando. Converta os dados explicitamente antes de incluir.');
  }
}
