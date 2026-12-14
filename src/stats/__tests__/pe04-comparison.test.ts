import { describe, it, expect } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { comparePhysicalDesigns } from '../physicalComparison';

const input = {
  ...DEFAULT_DESIGN_INPUT,
  designType: 'gage_rr' as const,
  nSamples: 5,
  nDays: 2,
  nLots: 2,
  nAnalysts: 3,
  nReplicates: 2,
};
const material = { reusable: true, equivalents: true };
describe('PE-04 • comparação sem modificar o estudo', () => {
  it('reproduz X e N com a mesma carga e denominadores distintos', () => {
    const original = JSON.stringify(input);
    const [x, n, m] = comparePhysicalDesigns(input, 'examples', material);
    expect(x.counts).toMatchObject({ units: 12, origins: 12, runs: 144, runsPerDay: 72 });
    expect(n.counts).toMatchObject({ units: 144, origins: 24, runs: 144, runsPerDay: 48 });
    expect(m.status).toBe('Somente estudo');
    expect(m.counts).toEqual(x.counts);
    expect(JSON.stringify(input)).toBe(original);
  });
  it('mantém S e explicita quantidades por operador na origem destrutiva', () => {
    const [x, n] = comparePhysicalDesigns(input, 'current', material);
    expect(x.counts).toMatchObject({ origins: 10, units: 10, runs: 120 });
    expect(n.counts).toMatchObject({ origins: 30, units: 120, runs: 120 });
  });
  it('explica reuso impossível e escassez de material', () => {
    const rows = comparePhysicalDesigns(input, 'current', { reusable: false, equivalents: false });
    expect(rows.every((x) => x.status === 'Inviável')).toBe(true);
    expect(rows[0].reason).toContain('reuso');
    expect(rows[1].reason).toContain('equivalente');
  });
  it('não inventa contraste de lote ou contagem com fatores inválidos', () => {
    const [x, n, m] = comparePhysicalDesigns(
      { ...input, nLots: 1, nSamples: 1 },
      'current',
      material,
    );
    expect(x.counts).toBeNull();
    expect(n.counts?.origins).toBe(3);
    expect(m.counts).toBeNull();
    expect(comparePhysicalDesigns({ ...input, nLots: 1 }, 'current', material)[2].reason).toContain(
      'contraste',
    );
  });
});
