import { describe, expect, it } from 'vitest';
import { anovaTwoWay } from './anova';
const rows = ['a1','a2'].flatMap(a => ['b1','b2'].flatMap(b => [1,2].map(value => ({a,b,value}))));
describe('VM-SEFI C02 — domínio do modelo balanceado', () => {
  it('aceita desenho completo replicado', () => expect(anovaTwoWay(rows).dfError).toBe(4));
  it('bloqueia desbalanceamento', () => expect(anovaTwoWay(rows.slice(1)).rows).toEqual([]));
  it('bloqueia célula ausente', () => expect(anovaTwoWay(rows.slice(2)).components).toBeNull());
  it('bloqueia ausência de replicação', () => expect(anovaTwoWay(rows.filter((_,i)=>i%2===0)).rows).toEqual([]));
  it('bloqueia valor não finito', () => expect(anovaTwoWay([{...rows[0],value:NaN},...rows.slice(1)]).rows).toEqual([]));
});
