import { expect, it } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { physicalRuns, physicalSchedule } from '../physicalSchedule';
import { lossReview } from '../lossReview';
import { budgetReview } from '../budgetReview';

for (const nested of [false, true]) {
  const schedule = physicalSchedule({ ...DEFAULT_DESIGN_INPUT,
    designType: nested ? 'nested_destructive' : 'gage_rr',
    nSamples: nested ? 4 : 6, nDays: nested ? 3 : 2, nLots: 2, nAnalysts: 3, nReplicates: 2 });
  const plan = physicalRuns(schedule, 42);
  const rows = plan.map(r => ({ ...r, value: 0 }));
  it('PE-09 · matriz separa perda, duplicata e suporte por fator · ' + nested, () => {
    const full = lossReview(plan,rows).eligibility;
    expect(full).toMatchObject({unusable:0,lossPercent:0,scientificApproval:false});
    const half = lossReview(plan,rows.filter(r=>r.replicate===1)).eligibility;
    expect(half).toMatchObject({unusable:72,lossPercent:50,scientificApproval:false});
    expect(half.criteria.map(c=>c.state)).toEqual(['observado','revisar','observado','revisar']);
    const collision=lossReview(plan,[...rows,rows[0]]).eligibility;
    expect(collision.criteria[0].state).toBe('revisar');
    expect(collision.unusable).toBe(1);
    const empty=lossReview(plan,[]).eligibility;
    expect(empty.lossPercent).toBe(100);
    expect(empty.criteria[2].state).toBe('sem suporte');
    expect(lossReview([],[]).eligibility.lossPercent).toBeNull();
  });
  it('PE-09 · perda balanceada preserva posto mas exige investigar seleção · ' + nested, () => {
    const half = lossReview(plan, rows.filter(r => r.replicate === 1));
    expect(half.pairs.every(pair => pair.lostRank === 0)).toBe(true);
    expect(half.messages.join()).toContain('seleção pelo resultado');
    expect(lossReview(plan, rows).messages.join()).not.toContain('seleção pelo resultado');
  });
  it('PE-08 distingue origens de réplicas perdidas · ' + nested, () => {
    const a = lossReview(plan, rows.filter(r => r.replicate === 1));
    const b = lossReview(plan, rows.filter(r => Number(r.sample.slice(-1)) % 2 === 0));
    expect(a.observed).toBe(72);
    expect(b.observed).toBe(72);
    expect(a.affected).toHaveLength(72);
    expect(b.affected).toHaveLength(36);
    expect(a.levels[3].absent).toHaveLength(0);
    expect(b.levels[3].absent).toHaveLength(nested ? 12 : 6);
  });
  it('PE-08 separa ausência, duplicação e resultado pendente · ' + nested, () => {
    const result = lossReview(plan, [...rows.slice(2), rows[2], { ...rows[0], value: null },
      { plannedRunId: 'extra', value: 5 }, { value: 8 }]);
    expect(result.observed).toBe(141);
    expect(result.affected.flatMap(c => c.pending)).toEqual([rows[0].plannedRunId]);
    expect(result.affected.flatMap(c => c.missing)).toEqual([rows[1].plannedRunId]);
    expect(result.affected.flatMap(c => c.duplicate)).toEqual([rows[2].plannedRunId]);
    expect(result.extras).toEqual(['extra']);
    expect(result.unlinked).toBe(1);
  });
  it('PE-08 confusão sem ausência de níveis · ' + nested, () => {
    const result = lossReview(plan, rows.filter(r =>
      (Number(r.analyst.slice(-1)) - 1) % schedule.days === Number(r.day.slice(-1)) - 1));
    expect(result.levels[0].absent).toEqual([]);
    expect(result.levels[1].absent).toEqual([]);
    expect(result.messages.join()).toContain('Analista × Dia');
  });
}
it('orçamento · sinaliza sobreposição sem remover fontes', () => {
  const items = ['Precisão intermediária', 'Repetibilidade entre corpos', 'Heterogeneidade',
    'Calibração', ' CALIBRACAO '].map(source => ({ source }));
  expect(budgetReview(items, true)).toHaveLength(3);
  expect(budgetReview(items, false)).toHaveLength(2);
  expect(items).toHaveLength(5);
  expect(budgetReview([{ source: 'Calibração' }, { source: 'Resolução' }], true)).toEqual([]);
});
