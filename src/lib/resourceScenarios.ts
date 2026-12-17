import { DEFAULT_DESIGN_INPUT, type PhysicalSchedule } from './types';
import { physicalInputIssue, physicalSchedule } from '../stats/physicalSchedule';
import { simulateResources, type ResourceAssumptions } from '../stats/resourceSimulation';

export type Scenario = Pick<
  PhysicalSchedule,
  'days' | 'lots' | 'samples' | 'analysts' | 'repeats'
> & { id: number; assumptions: ResourceAssumptions };
export type Context = {
  study: string;
  version: number;
  design: string;
  seed: number;
  created: string;
  baseline: PhysicalSchedule;
};
export const storageKey = (context: Context) => 'vm:pe05:1:' + JSON.stringify(context);

export function evaluateScenario(s: Scenario, baseline: PhysicalSchedule) {
  const input = {
    ...DEFAULT_DESIGN_INPUT,
    designType: baseline.destructive ? ('nested_destructive' as const) : ('gage_rr' as const),
    nDays: s.days,
    nLots: s.lots,
    nSamples: s.samples,
    nAnalysts: s.analysts,
    nReplicates: s.repeats,
  };
  const issue = physicalInputIssue(input);
  if (issue) throw new Error(issue);
  return simulateResources(physicalSchedule(input), s.assumptions);
}

export function readScenarios(raw: string | null, context: Context): Scenario[] {
  if (!raw) throw new Error('Nenhum cenário salvo para este plano.');
  const data = JSON.parse(raw);
  if (
    data.schema !== 'PE05-local-1' ||
    JSON.stringify(data.context) !== JSON.stringify(context) ||
    !Array.isArray(data.scenarios) ||
    data.scenarios.length < 1 ||
    data.scenarios.length > 4
  )
    throw new Error('Registro incompatível.');
  const ids = new Set<number>();
  for (const s of data.scenarios) {
    if (
      !Number.isSafeInteger(s.id) ||
      s.id < 1 ||
      s.id > Number.MAX_SAFE_INTEGER - 5 ||
      ids.has(s.id)
    )
      throw new Error('Identificador de cenário inválido.');
    ids.add(s.id);
    evaluateScenario(s, context.baseline);
  }
  return data.scenarios;
}

function quote(value: unknown) {
  const text = String(value ?? '');
  const safe = typeof value === 'string' && /^\s*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function scenarioCsv(context: Context, scenarios: Scenario[], exportedAt: string) {
  const rows = scenarios.map((s) => {
    const { assumptions, limitations, ...results } = evaluateScenario(s, context.baseline);
    const { baseline, ...identity } = context;
    const { id, days, lots, samples, analysts, repeats } = s;
    const {
      reservePercent,
      dailyCapacity,
      preparationMinutesPerUnit,
      measurementMinutesPerRun,
      costPerUnit,
      costPerRun,
      source,
    } = assumptions;
    return {
      schema: 'PE05-csv-1',
      exportedAt,
      ...identity,
      planVersion: baseline.version,
      destructive: baseline.destructive,
      id,
      days,
      lots,
      samples,
      analysts,
      repeats,
      reservePercent,
      dailyCapacity,
      preparationMinutesPerUnit,
      measurementMinutesPerRun,
      costPerUnit,
      costPerRun,
      source,
      ...results,
      limitations: limitations.join(' '),
    };
  });
  return (
    '\uFEFF' +
    [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))]
      .map((row) => row.map(quote).join(';'))
      .join('\r\n') +
    '\r\n'
  );
}
