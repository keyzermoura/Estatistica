import { describe, it, expect } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { exampleResources, estimateResources } from '../physicalResources';

const x = {
  ...DEFAULT_DESIGN_INPUT,
  designType: 'gage_rr' as const,
  nSamples: 6,
  nDays: 2,
  nAnalysts: 3,
  nLots: 2,
  nReplicates: 2,
};
const n = { ...x, designType: 'nested_destructive' as const, nDays: 3, nSamples: 4 };
describe('PE-05 • esforço, material e capacidade', () => {
  it.each([x, n])('reproduz CA-05 sem mutar $designType', (input) => {
    const before = JSON.stringify(input);
    const data = exampleResources(input);
    const current = estimateResources(input, data);
    expect(current).toMatchObject({ cost: 288, minutes: 720, spare: 0, plan: { runs: 144 } });
    const more = estimateResources(input, { ...data, days: '4', capacity: '40' });
    expect(more).toMatchObject(
      input === x
        ? { cost: 576, minDays: 8, dailyDeficit: 32, totalUnits: 12 }
        : { cost: 384, minDays: 5, dailyDeficit: 8, totalUnits: 192 },
    );
    expect(JSON.stringify(input)).toBe(before);
    expect(data.days).toBe(String(input.nDays));
  });
  it('arredonda a reserva por cenário, soma centavos e preparo por dia', () => {
    expect(
      estimateResources(n, {
        ...exampleResources(n),
        reserve: '10',
        materials: true,
        unitPrice: '0,17',
        prep: '2,5',
      }),
    ).toMatchObject({
      spare: 15,
      totalUnits: 159,
      materialCost: 27.03,
      cost: 315.03,
      minutes: 727.5,
    });
    expect(
      estimateResources(x, { ...exampleResources(x), reserve: '25', price: '0' }),
    ).toMatchObject({ spare: 3, cost: 0 });
  });
  it('mantém premissas ausentes, fracionárias ou inválidas separadas de zero', () => {
    const data = exampleResources(n);
    expect(
      estimateResources(n, { ...data, capacity: '0', prep: '', price: '', reserve: '-1' }),
    ).toMatchObject({ minDays: null, minutes: null, work: 720, cost: null, totalUnits: null });
    expect(estimateResources(n, { ...data, price: '1,001' })?.cost).toBeNull();
    expect(estimateResources(n, { ...data, materials: true })?.cost).toBeNull();
    expect(estimateResources(n, { ...data, days: '1.5' })).toBeNull();
  });
});
