import { expect, it } from 'vitest';
import { reconcileIds } from '../reconcileIds';

const rows = Array.from({ length: 144 }, (_, i) => ({
  plannedRunId: 'R' + i, line: i + 2, state: 'filled' as const,
}));
const rest = rows.slice(1);

it('CA-08 identifica falta e extra apesar das 144 linhas', () => {
  expect(reconcileIds(rows, [...rest, { ...rows[0], plannedRunId: 'OUT', state: 'rejected' }]))
    .toMatchObject({ matched: 143, missing: ['R0'], extras: ['OUT'], filled: 143 });
});
it('ordem real não define identidade', () => {
  expect(reconcileIds(rows, [...rows].reverse())).toEqual(reconcileIds(rows, rows));
});
it('mantém pendência, rejeição e ausência distintas', () => {
  expect(reconcileIds(rows, [...rows.slice(3), { ...rows[0], state: 'pending' },
    { ...rows[1], state: 'rejected' }])).toMatchObject({
    pending: ['R0'], rejected: ['R1'], missing: ['R2'], filled: 141,
  });
});
it('não escolhe arbitrariamente entre duplicatas', () => {
  expect(reconcileIds(rows, [...rest, { ...rows[0], plannedRunId: 'R1' }]))
    .toMatchObject({ duplicates: [{ id: 'R1', lines: [3, 2] }], filled: 142, missing: ['R0'] });
});
it('não vincula por posição e preserva zeros', () => {
  expect(reconcileIds([{ plannedRunId: '01' }], [{ ...rows[0], plannedRunId: '1' },
    { ...rows[1], plannedRunId: '' }])).toMatchObject({ unlinked: [3], extras: ['1'], missing: ['01'] });
});
it('recusa plano ambíguo', () => {
  expect(() => reconcileIds([...rows, rows[0]], [])).toThrow();
  expect(() => reconcileIds([{}], [])).toThrow();
});
