import { it, expect } from 'vitest';
import reference from './pe08-ranks.json';
import { support } from '../physicalImpact';
import { lossReview } from '../lossReview';
import { physicalRuns, physicalSchedule } from '../physicalSchedule';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { resources } from '../resources';
import { simulateResources } from '../resourceSimulation';

it('PE08 · posto e estimabilidade em 512 subdesenhos contra eliminação inteira', () => {
  expect(reference).toHaveLength(512);
  reference.forEach(([rank, cells, main, diagonal], mask) => {
    const pairs = Array.from({ length: 9 }, (_, i) => i)
      .filter((i) => mask & (1 << i))
      .map((i) => [String(Math.floor(i / 3)), String(i % 3)] as const);
    const s = support(pairs);
    expect(
      [s.additive, s.saturated, s.sameContrast('0', '1'), s.difference('0', '0', '2', '2')],
      String(mask),
    ).toEqual([rank, cells, main, diagonal]);
  });
});

for (const designType of ['nested_destructive', 'gage_rr'] as const) {
  const schedule = physicalSchedule({
    ...DEFAULT_DESIGN_INPUT,
    designType,
    nAnalysts: 3,
    nLots: 1,
    nDays: 3,
    nSamples: 2,
    nReplicates: 2,
  });
  const plan = physicalRuns(schedule, 55);
  it('PE08 · perdas diagonais desconectam níveis presentes ' + designType, () => {
    const data = plan
      .filter((r) => r.analyst.slice(2) === r.day.slice(1))
      .map((r) => ({ ...r, value: 0 }));
    const review = lossReview(plan, data);
    expect(review.pairs[0]).toMatchObject({
      plannedRank: 5,
      retainedRank: 3,
      lostRank: 2,
      components: 3,
      residualDf: 9,
    });
    expect(review.levels.slice(0, 2).every((l) => !l.absent.length)).toBe(true);
    // Mesmos totais por dia e analista. Duas observações em cada uma de seis células.
    const cycle = plan
      .filter(
        (r) =>
          r.replicate === 1 && (Number(r.day.slice(1)) - Number(r.analyst.slice(2)) + 3) % 3 !== 2,
      )
      .map((r) => ({ ...r, value: 0 }));
    const connected = lossReview(plan, cycle);
    expect(connected.observed).toBe(12);
    expect(connected.levels.slice(0, 2)).toEqual(review.levels.slice(0, 2));
    expect(connected.pairs[0]).toMatchObject({
      retainedRank: 5,
      lostRank: 0,
      components: 1,
      residualDf: 7,
    });
    expect(lossReview(plan, []).pairs[0]).toMatchObject({
      retainedRank: 0,
      lostRank: 5,
      residualDf: 0,
    });
  });
  it('PE05 · mesmos resultados sob premissas equivalentes ' + designType, () => {
    const quick = resources(schedule, {
      days: '3',
      reserve: '0',
      capacity: '10',
      setup: '0',
      duration: '5',
      price: '2',
    });
    const official = simulateResources(schedule, {
      reservePercent: 0,
      dailyCapacity: 10,
      preparationMinutesPerUnit: 0,
      measurementMinutesPerRun: 5,
      costPerUnit: 0,
      costPerRun: 2,
      source: 'T05',
    });
    expect([quick.runs, quick.material, quick.cost, quick.effort, quick.minimumDays]).toEqual([
      36,
      schedule.units,
      72,
      180,
      4,
    ]);
    expect([
      official.runs,
      official.totalUnits,
      official.totalCost,
      official.effortMinutes,
      official.capacityDays,
    ]).toEqual([36, schedule.units, 72, 180, 4]);
  });
}
