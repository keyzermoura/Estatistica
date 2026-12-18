import { describe, expect, it } from 'vitest';
import { reconcileExecutions } from '../reconciliation';
const plan = Array.from({ length: 144 }, (_, i) => ({
  plannedRunId: 'R' + i,
  runOrder: i + 1,
  specimen: 'CP' + i,
  destructive: true,
}));
const actual = plan.map((row) => ({ ...row, value: 0 }));
describe('PE-08 preliminary reconciliation', () => {
  it('matches complete plan including zero results', () => {
    expect(reconcileExecutions(plan, actual)).toMatchObject({
      matched: 144,
      requiresReview: false,
      pending: [],
    });
  });
  it('detects replacement despite equal totals', () => {
    const rows = actual.map((row, i) => (i === 71 ? { ...row, plannedRunId: 'external' } : row));
    expect(reconcileExecutions(plan, rows)).toMatchObject({
      matched: 143,
      missing: ['R71'],
      extras: [71],
      requiresReview: true,
    });
  });
  it('distinguishes order from identity', () => {
    const rows = [...actual].reverse().map((row, i) => ({ ...row, runOrder: i + 1 }));
    expect(reconcileExecutions(plan, rows)).toMatchObject({
      matched: 144,
      missing: [],
      extras: [],
      requiresReview: false,
    });
  });
  it('flags duplicates and destructive reuse', () => {
    expect(reconcileExecutions(plan, [...actual, actual[0]!])).toMatchObject({
      duplicates: [144],
      reused: [144],
      requiresReview: true,
    });
  });
  it('distinguishes missing result from missing execution', () => {
    const rows = actual.map((row, i) => (i === 0 ? { ...row, value: null } : row));
    expect(reconcileExecutions(plan, rows)).toMatchObject({
      matched: 144,
      pending: [0],
      missing: [],
      requiresReview: true,
    });
  });
  it('flags changed factors', () => {
    const rows = actual.map((row, i) => (i === 0 ? { ...row, lot: 'L2' } : row));
    expect(reconcileExecutions(plan, rows).changed).toEqual([{ index: 0, fields: ['lot'] }]);
  });
});

it('normaliza IDs e mantém reserva sem resultado fora do consumo', () => {
  const rows = actual.map((r, i) =>
    i === 0 ? { ...r, plannedRunId: ' R0 ', value: null, specimen: 'CP1' } : r,
  );
  expect(reconcileExecutions(plan, rows)).toMatchObject({
    matched: 144,
    reused: [],
    pending: [0],
    missing: [],
  });
});
it('rejeita IDs vazios e colisões após remover espaços', () => {
  expect(() => reconcileExecutions([{ plannedRunId: ' ', runOrder: 1 }], [])).toThrow();
  expect(() => reconcileExecutions([...plan, { ...plan[0], plannedRunId: ' R0 ' }], [])).toThrow();
});
it('detecta reuso mesmo com espaços e distingue motivo de aprovação', () => {
  const rows = actual.map((r, i) => (i === 1 ? { ...r, specimen: ' CP0 ' } : r));
  expect(reconcileExecutions(plan, rows)).toMatchObject({ reused: [1], requiresReview: true });
});
