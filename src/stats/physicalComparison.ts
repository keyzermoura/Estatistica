import type { DesignInput } from '../lib/types';
import { physicalInputIssue, physicalSchedule } from './physicalSchedule';

export type ComparisonKind = 'crossed' | 'nested' | 'mixed';
export type ComparisonConditions = { reusable: boolean; equivalents: boolean };
export type ComparisonMode = 'current' | 'examples';

// O exemplo misto tem a mesma quantidade de peças que o cruzado X.
// A diferença é explicitar a hierarquia Peça(Lote) no modelo em estudo.
export function comparePhysicalDesigns(
  input: DesignInput,
  mode: ComparisonMode,
  conditions: ComparisonConditions,
) {
  return (['crossed', 'nested', 'mixed'] as const).map((kind) => {
    const destructive = kind === 'nested';
    const factors: DesignInput = {
      ...input,
      designType: destructive ? 'nested_destructive' : 'gage_rr',
      ...(mode === 'examples'
        ? {
            nAnalysts: 3,
            nLots: 2,
            nReplicates: 2,
            nDays: destructive ? 3 : 2,
            nSamples: destructive ? 4 : 6,
            seed: destructive ? 7153 : 4821,
          }
        : {}),
    };
    const issue = physicalInputIssue(factors);
    const counts = issue ? null : physicalSchedule(factors);
    const obstacle =
      issue ||
      (destructive
        ? !conditions.equivalents &&
          'Sem material equivalente para retirar um corpo distinto a cada execução.'
        : !conditions.reusable &&
          'A mesma peça precisaria ser medida novamente. O ensaio não permite esse reuso.') ||
      (kind === 'mixed' && factors.nLots < 2 && 'Com um único lote não há contraste entre lotes.');
    const reason =
      obstacle ||
      (kind === 'mixed'
        ? 'Modelo em estudo. A inferência conjunta ainda não foi qualificada.'
        : destructive
          ? 'Verifique a homogeneidade dentro de cada origem. A variação entre corpos entra no erro observado.'
          : 'Verifique estabilidade, reposicionamento e desgaste entre as leituras.');
    return {
      kind,
      counts,
      reason,
      status: obstacle
        ? 'Inviável'
        : kind === 'mixed'
          ? 'Somente estudo'
          : 'Possível sob condições',
    };
  });
}
