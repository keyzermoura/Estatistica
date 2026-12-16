import { it, expect } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { comparePhysicalDesigns } from '../physicalComparison';
import { resources } from '../resources';
import { projectedPair } from '../physicalImpact';

const [x, n] = comparePhysicalDesigns(DEFAULT_DESIGN_INPUT, 'examples',
  { reusable: true, equivalents: true }).map(s => s.counts!);
const input = { days: '3', reserve: '0', capacity: '48', duration: '5', setup: '0', price: '2,00' };
it('CA-05 · custo, esforço, reserva e capacidade', () => {
  expect(resources(n, input)).toMatchObject({ runs: 144, cost: 288, effort: 720, units: 144,
    minimumDays: 3, shortage: 0, material: 144 });
  expect(resources(n, { ...input, capacity: '40', reserve: '5', setup: '10' }))
    .toMatchObject({ shortage: 8, minimumDays: 4, effort: 750, material: 149 });
});
it('PE-05 · duplicação independente e reuso', () => {
  const before = JSON.stringify([x, n]);
  expect(resources(x, input)).toMatchObject({ units: 12, runs: 216 });
  expect(resources(n, { ...input, days: '4' })).toMatchObject({ units: 192, runs: 192 });
  expect(JSON.stringify([x, n])).toBe(before);
});
it('PE-05 · ausência não significa zero', () => {
  expect(resources(n, { ...input, price: '', setup: '', capacity: '', reserve: '' }))
    .toMatchObject({ cost: null, effort: null, minimumDays: null, material: null, measurement: 720 });
  expect(resources(n, { ...input, price: '0' }).cost).toBe(0);
  for (const patch of [{ days: '1.2' }, { capacity: '0' }, { price: '1,234' }, { reserve: '-1' },
    { days: '100000' }, { duration: '1e3' }]) expect(() => resources(n, { ...input, ...patch })).toThrow();
});

// Referência direta. K contém as diferenças para o primeiro registro de cada célula.
// Separabilidade equivale a existir um menor não nulo nas duas colunas vetorizadas.
function direct(c: string[], g: string[]) {
  const pairs = c.map((v, i) => [i, c.indexOf(v)]).filter(([i, j]) => i !== j);
  const columns = pairs.flatMap(([i, j]) => pairs.map(([k, l]) =>
    [g, c.map((_, t) => String(t))].map(z =>
      +(z[i] === z[k]) - +(z[i] === z[l]) - +(z[j] === z[k]) + +(z[j] === z[l]))));
  const independent = columns.some(([a, b]) => columns.some(([x, y]) => a * y !== b * x));
  return { df: pairs.length, rank: !pairs.length ? 0 : independent ? 2 : 1,
    absorbed: !!pairs.length && columns.every(([v]) => !v) };
}
for (const pattern of ['000000', '000111', '001122', '001234', '012345']) {
  it('PE-06/09 · projeção direta ' + pattern, () => {
    const c = [...pattern];
    for (let i = 0; i < 729; i++) {
      const g = [...i.toString(3).padStart(6, '0')];
      expect(projectedPair(c, g)).toEqual(direct(c, g));
    }
  });
}
