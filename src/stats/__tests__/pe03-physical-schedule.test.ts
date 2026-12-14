import { createHash } from 'node:crypto';
import references from '../../../docs/auditoria/VM_CD_PE06_09_v1.json';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN_INPUT, type DesignInput } from '../../lib/types';
import {
  importedToMeasurements,
  parseSpreadsheetBuffer,
  physicalPlanCsv,
} from '../../lib/spreadsheet';
import { analyzeValidation } from '../analysis';
import { buildDesign, rerandomize } from '../design';
import { estimateDesignRuns } from '../designRisk';
import { EXPANDED_MODEL_WARNING } from '../physicalSchedule';

const crossed: DesignInput = {
  ...DEFAULT_DESIGN_INPUT,
  designType: 'gage_rr',
  nSamples: 6,
  nAnalysts: 3,
  nDays: 2,
  nLots: 2,
  nReplicates: 2,
  seed: 4821,
};
const nested: DesignInput = {
  ...crossed,
  designType: 'nested_destructive',
  nDays: 3,
  nSamples: 4,
  seed: 7153,
};
const parse = (text: string) => parseSpreadsheetBuffer(new TextEncoder().encode(text));
const scenarios = [
  { input: crossed, profileId: 'physical-nondestructive', origins: 12, units: 12, runsPerDay: 72 },
  { input: nested, profileId: 'physical-destructive', origins: 24, units: 144, runsPerDay: 48 },
];

describe.each(scenarios)(
  'PE-03 • $profileId',
  ({ input, profileId, origins, units, runsPerDay }) => {
    const plan = buildDesign(input, { profileId });
    const runs = plan.runs;
    const destructive = input.designType === 'nested_destructive';
    it('PE-09 • confere todos os IDs e contagens com a enumeração independente v1', () => {
      const ids = runs.map(r => r.plannedRunId).sort();
      const expected = destructive ? references.N : references.X;
      expect({
        execucoes: runs.length,
        ids: new Set(ids).size,
        origens: new Set(runs.map(r => r.sample)).size,
        unidades: new Set(runs.map(r => r.partId || r.specimen)).size,
        sha256: createHash('sha256').update(ids.join('\n'), 'utf8').digest('hex'),
      }).toEqual(expected);
    });

    it('confere o produto cartesiano completo e o consumo físico', () => {
      expect(plan.physicalSchedule).toMatchObject({
        version: 'PE-1',
        runs: 144,
        origins,
        units,
        runsPerDay,
        expanded: true,
        destructive,
      });
      expect(runs).toHaveLength(144);
      expect(estimateDesignRuns(input).runs).toBe(144);
      expect(new Set(runs.map((r) => r.partId || r.specimen)).size).toBe(units);
      expect(new Set(runs.map((r) => r.sample)).size).toBe(origins);
      expect(new Set(runs.map((r) => r.plannedRunId)).size).toBe(144);
      expect(plan.specimenConsumption?.total).toBe(destructive ? 144 : undefined);
      for (let d = 1; d <= input.nDays; d++) {
        for (let l = 1; l <= input.nLots; l++) {
          for (let a = 1; a <= input.nAnalysts; a++) {
            for (let r = 1; r <= input.nReplicates; r++) {
              const slice = runs.filter(
                (x) =>
                  x.day === 'D' + d &&
                  x.lot === 'L' + l &&
                  x.analyst === 'Op' + a &&
                  x.replicate === r,
              );
              expect(slice.length).toBe(input.nSamples);
              expect(new Set(slice.map((x) => x.sample)).size).toBe(input.nSamples);
            }
          }
        }
      }
      for (const sample of new Set(runs.map((row) => row.sample))) {
        const group = runs.filter((r) => r.sample === sample);
        expect(new Set(group.map((r) => r.lot)).size).toBe(1);
        expect(new Set(group.map((r) => r.analyst)).size).toBe(destructive ? 1 : 3);
        expect(group.length).toBe(destructive ? 6 : 12);
        if (!destructive) expect(new Set(group.map((r) => r.partId)).size).toBe(1);
      }
    });

    it('preserva blocos, identidades e códigos após novo sorteio', () => {
      const second = rerandomize(plan, 25, profileId).runs;
      expect(second.map((r) => r.plannedRunId)).not.toEqual(runs.map((r) => r.plannedRunId));
      const byId = new Map(runs.map((row) => [row.plannedRunId, row]));
      second.forEach((row, i) => {
        expect(row.runOrder).toBe(i + 1);
        expect(row.day).toBe('D' + (1 + Math.floor(i / runsPerDay)));
        expect(row.replicate).toBe(1 + Math.floor((i % runsPerDay) / (runsPerDay / 2)));
        expect(row).toEqual({ ...byId.get(row.plannedRunId), runOrder: i + 1 });
      });
    });

    it('exporta o plano completo sem fabricar medições e relê as linhas preenchidas', () => {
      const csv = physicalPlanCsv(plan);
      expect(parse(csv)).toHaveLength(0);
      const lines = csv.split('\r\n');
      const valueColumn = lines[0].split(';').indexOf('Valor');
      const filled = lines.map((line, i) => {
        if (!i) return line;
        const cells = line.split(';');
        cells[valueColumn] = String(i);
        return cells.join(';');
      });
      const rows = importedToMeasurements(parse(filled.join('\r\n')), 'v-teste');
      expect(rows.length).toBe(144);
      rows.forEach((row, i) => {
        const r = runs[i];
        expect(row).toMatchObject({
          value: i + 1,
          plannedRunId: r.plannedRunId,
          replicate: r.replicate,
          day: r.day,
          analyst: r.analyst,
          sample: r.sample,
          lot: r.lot,
          destructive,
          partId: r.partId ?? '',
          specimen: r.specimen ?? '',
        });
      });
      for (const physicalSchedule of [plan.physicalSchedule, undefined]) {
        const result = analyzeValidation([], rows, [], { physicalSchedule, profileId });
        expect(result.descriptiveOnly).toBe(true);
        expect(result.overallVerdict).toBe('not_evaluated');
        expect(result.qc.byDay.map((g) => g.stats.n)).toEqual(Array(input.nDays).fill(runsPerDay));
        expect(result.qc.anova).toBeNull();
      }
    });

    it('separa a logística do dimensionamento e da inferência', () => {
      expect(plan.parameterPlans).toEqual([]);
      expect(plan.powerCurve).toEqual([]);
      expect(plan.warnings).toContain(EXPANDED_MODEL_WARNING);
      const result = analyzeValidation([], [], [], {
        physicalSchedule: plan.physicalSchedule,
        profileId,
      });
      expect(result.overallVerdict).toBe('not_evaluated');
      expect(result.qc.byDay).toHaveLength(0);
    });
  },
);

describe('PE-03 • limites e compatibilidade', () => {
  it.each([1, 3])('contabiliza %i dia(s) no plano e na estimativa', (nDays) => {
    const input = { ...nested, nDays, nLots: 1 };
    const plan = buildDesign(input, { profileId: 'physical-destructive' });
    expect(plan.runs).toHaveLength(24 * nDays);
    expect(estimateDesignRuns(input).runs).toBe(24 * nDays);
    expect(plan.physicalSchedule?.expanded).toBe(nDays > 1);
    expect(plan.parameterPlans.length > 0).toBe(nDays === 1);
  });
  it('ativa a proteção para dois lotes mesmo em um só dia', () => {
    const multiLot = buildDesign({ ...crossed, nDays: 1 });
    expect(multiLot.physicalSchedule?.expanded).toBe(true);
    expect(multiLot.runs.length).toBe(72);
  });
  it('preserva as 2160 linhas e rejeita a gravação de uma lista parcial', () => {
    const input = { ...crossed, nSamples: 90 };
    expect(buildDesign(input).runs).toHaveLength(2160);
    expect(() => buildDesign(input, { maxRuns: 2000 })).toThrow(/lista parcial/);
    expect(() => buildDesign({ ...input, nDays: 999999 })).toThrow(/lista parcial/);
  });
  it.each([
    { nAnalysts: 1 },
    { nReplicates: 1 },
    { nDays: 0 },
    { nSamples: 1 },
    { nLots: -1 },
    { nLots: 1.5 },
    { seed: -1 },
    { seed: 2 ** 32 },
  ])('rejeita %j', (patch) => {
    expect(() => buildDesign({ ...crossed, ...patch })).toThrow(RangeError);
  });
});
