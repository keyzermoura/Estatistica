import { describe, expect, it } from 'vitest';
import { anovaTwoWay } from './anova';
const rows = ['a1','a2'].flatMap(a => ['b1','b2'].flatMap(b => [1,2].map(value => ({a,b,value}))));
describe('VM-SEFI C02 — domínio do modelo balanceado', () => {
  it('aceita desenho completo replicado', () => {
    expect(rows).toHaveLength(8);
    const result = anovaTwoWay(rows);
    expect(result.balanced, result.interpretation).toBe(true);
    expect(result.dfError).toBe(4);
    expect(result.msError).toBeCloseTo(0.5, 12);
    expect(result.rows).toHaveLength(5);
  });
  it('bloqueia desbalanceamento', () => expect(anovaTwoWay(rows.slice(1)).rows).toEqual([]));
  it('bloqueia célula ausente', () => expect(anovaTwoWay(rows.slice(2)).components).toBeNull());
  it('bloqueia ausência de replicação', () => expect(anovaTwoWay(rows.filter((_,i)=>i%2===0)).rows).toEqual([]));
  it('bloqueia valor não finito', () => expect(anovaTwoWay([{...rows[0],value:NaN},...rows.slice(1)]).rows).toEqual([]));
});

it('reproduz referência A2 de decomposição cruzada 3 x 2 x 2', () => {
  const y = [[[5,7],[9,11]],[[10,12],[8,10]],[[9,11],[13,15]]];
  const data = y.flatMap((p,a) => p.flatMap((cell,b) => cell.map(value => ({a:String(a),b:String(b),value}))));
  const result = anovaTwoWay(data);
  expect(result.dfError).toBe(6);
  expect(result.rows.map(row => row.df)).toEqual([2,1,2,6,11]);
  [32,12,24,12,80].forEach((ss,i) => expect(result.rows[i].ss).toBeCloseTo(ss,12));
  [16,12,12,2].forEach((ms,i) => expect(result.rows[i].ms).toBeCloseTo(ms,12));
  expect(result.components?.betweenA).toBeCloseTo(1,12);
  expect(result.components?.betweenB).toBeCloseTo(0,12);
  expect(result.components?.interaction).toBeCloseTo(5,12);
  expect(result.components?.repeatability).toBeCloseTo(2,12);
});
