import type { DesignInput, PhysicalSchedule, RunRow } from '../lib/types';
import { mulberry32 } from './distributions';

// A lista alimenta coleta, auditoria e relatórios. Nunca gravar só uma parte.
export const MAX_PHYSICAL_RUNS = 100_000;
export const INCOMPLETE_PLAN_WARNING =
  'Plano físico sem correspondência numérica única para todas as execuções. Revise os vínculos e as perdas. Apenas descrição, sem parecer de conformidade.';
export const EXPANDED_MODEL_WARNING =
  'Plano com vários dias ou lotes. A análise conjunta requer um modelo que represente esses fatores. Até sua qualificação, os resultados permanecem descritivos e sem parecer de conformidade.';

export const isPhysicalDesign = (input: DesignInput) =>
  input.designType === 'nested_destructive' || input.designType === 'gage_rr';

export function physicalSchedule(input: DesignInput): PhysicalSchedule {
  const destructive = input.designType === 'nested_destructive';
  const {
    nSamples: samples,
    nAnalysts: analysts,
    nDays: days,
    nLots: lots,
    nReplicates: repeats,
  } = input;
  const origins = lots * samples * (destructive ? analysts : 1);
  const runs = days * lots * samples * analysts * repeats;
  return {
    version: 'PE-1',
    blocking: 'day-replicate',
    destructive,
    origins,
    runs,
    units: destructive ? runs : origins,
    runsPerDay: runs / days,
    days,
    lots,
    samples,
    analysts,
    repeats,
    expanded: days > 1 || lots > 1,
  };
}

export function physicalInputIssue(input: DesignInput, limit = MAX_PHYSICAL_RUNS): string | null {
  if (!isPhysicalDesign(input)) return null;
  const fields: [string, number, number][] = [
    ['Analistas', input.nAnalysts, 2],
    ['Dias', input.nDays, 1],
    ['Lotes', input.nLots, 1],
    ['Amostras por lote', input.nSamples, input.designType === 'gage_rr' ? 2 : 1],
    ['Réplicas por dia', input.nReplicates, 2],
    ['Semente', input.seed, 0],
  ];
  for (const [name, value, min] of fields) {
    if (!Number.isSafeInteger(value) || value < min)
      return `${name} exige um número inteiro a partir de ${min} neste desenho.`;
  }
  if (input.seed > 0xffffffff) return 'A semente deve estar entre 0 e 4.294.967.295.';
  const max = Math.min(limit, MAX_PHYSICAL_RUNS);
  if (!Number.isSafeInteger(max) || max < 1 || physicalSchedule(input).runs > max)
    return `O plano excede o limite de ${max.toLocaleString('pt-BR')} execuções. Reduza os fatores. Nenhuma lista parcial será salva.`;
  return null;
}

export function physicalSummary(s: PhysicalSchedule) {
  const origin = s.destructive
    ? s.samples === 1
      ? 'amostra por lote e operador'
      : 'amostras por lote e operador'
    : 'peças por lote';
  const size = `${s.samples} ${origin} × ${s.lots} ${s.lots === 1 ? 'lote' : 'lotes'} × ${s.analysts} operadores × ${s.days} ${s.days === 1 ? 'dia' : 'dias'} × ${s.repeats} réplicas`;
  return (
    size +
    (s.destructive
      ? ` = ${s.units} corpos de prova a retirar ${s.lots === 1 ? 'do lote' : 'dos lotes'}`
      : ` = ${s.runs} medições, com ${s.units} peças reutilizadas`)
  );
}

/**
 * Dia e rodada formam blocos cronológicos. O sorteio permuta execuções dentro
 * de cada bloco. A semente não renomeia nem redistribui o material físico.
 * O sorteio é versionado porque o algoritmo define a ordem a ser auditada.
 */
export function physicalRuns(s: PhysicalSchedule, seed: number): RunRow[] {
  const rng = mulberry32(seed);
  const rows: RunRow[] = [];
  const { samples, analysts, repeats, days, lots, destructive } = s;
  for (let d = 1; d <= days; d++) {
    const day = `D${d}`;
    for (let replicate = 1; replicate <= repeats; replicate++) {
      const start = rows.length;
      for (let l = 1; l <= lots; l++) {
        const lot = `L${l}`;
        for (let a = 1; a <= analysts; a++) {
          const analyst = `Op${a}`;
          for (let sampleIndex = 1; sampleIndex <= samples; sampleIndex++) {
            const group = destructive ? (l - 1) * analysts + a - 1 : l - 1;
            const origin = group * samples + sampleIndex;
            const sample = `AM-${String(origin).padStart(3, '0')}`;
            const unit = destructive
              ? 'CP-' + String(((origin - 1) * days + d - 1) * repeats + replicate).padStart(3, '0')
              : `P${origin}`;
            const plannedRunId = [
              destructive ? 'AN' : 'RR',
              lot,
              analyst,
              sample,
              unit,
              day,
              'R' + replicate,
            ].join('/');
            rows.push({
              plannedRunId,
              runOrder: 0,
              day,
              lot,
              analyst,
              sample,
              replicate,
              equipment: '',
              level: '',
              destructive,
              ...(destructive ? { specimen: unit } : { partId: unit }),
              combination: `${lot} · ${day} · ${analyst} · ${sample} · ${unit} · réplica ${replicate}`,
              factorValues: {
                lote: lot,
                dia: day,
                operador: analyst,
                amostra: sample,
                replica: String(replicate),
                [destructive ? 'corpo_de_prova' : 'peca']: unit,
              },
            });
          }
        }
      }
      for (let i = rows.length - 1; i > start; i--) {
        const j = start + Math.floor(rng() * (i - start + 1));
        [rows[i], rows[j]] = [rows[j], rows[i]];
      }
    }
  }
  rows.forEach((row, i) => {
    row.runOrder = i + 1;
  });
  return rows;
}
