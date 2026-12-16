import { expect, it } from 'vitest';
import { balancedPrecision } from '../experimentalPrecision';

const data = [2,4,4,6,10,12, 4,6,12,14,14,16, 10,12,14,16,22,24].map((value, i) => ({
  analyst: 'A' + Math.floor(i/6), day: 'D' + Math.floor(i/2)%3,
  lot: 'L1', unit: 'CP' + i, value,
}));
it('precisão intermediária · quatro componentes e intervalo simultâneo', () => {
  const fit = balancedPrecision(data);
  expect(fit.df).toEqual([2,2,4,9]);
  [1352/9, 1352/9, 68/9, 2].forEach((v, i) => expect(fit.ms[i]).toBeCloseTo(v, 8));
  expect(fit.estimate?.sd).toBeCloseTo(7.234178138, 6);
  expect(fit.estimate?.low).toBeCloseTo(3.257165575, 6);
  expect(fit.estimate?.high).toBeCloseTo(89.517339367, 5);
});
it('precisão intermediária · rejeita perda, reuso e lotes múltiplos', () => {
  expect(() => balancedPrecision(data.slice(1))).toThrow();
  expect(() => balancedPrecision([...data, data[0]])).toThrow();
  expect(() => balancedPrecision([{ ...data[0], lot: 'L2' }, ...data.slice(1)])).toThrow();
});
it('precisão intermediária · preserva momento negativo e suprime estimativa', () => {
  const fit = balancedPrecision(data.map((m,i) => ({ ...m, value: i % 2 })));
  expect(fit.moments.interaction).toBeLessThan(0);
  expect(fit.estimate).toBeNull();
});
