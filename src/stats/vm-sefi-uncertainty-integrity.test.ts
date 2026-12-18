import { describe, expect, it } from 'vitest';
import { computeUncertainty, type UncertaintyInputItem } from './uncertainty';

const source: UncertaintyInputItem = { id: 'a', source: 'Calibração', type: 'B', distribution: 'normal', value: 0.01 };

describe('VM-SEFI C01 — integridade do orçamento', () => {
  it('rejeita orçamento vazio', () => expect(() => computeUncertainty([])).toThrow());
  it.each([NaN, Infinity, -1])('rejeita valor inválido %s sem omitir fonte', (value) => {
    expect(() => computeUncertainty([source, { ...source, id: 'b', value }])).toThrow();
  });
  it.each([0, -1, Infinity, NaN])('rejeita divisor inválido %s', (divisor) => {
    expect(() => computeUncertainty([{ ...source, divisor }])).toThrow();
  });
  it('rejeita sensibilidade não finita', () => expect(() => computeUncertainty([{ ...source, sensitivity: NaN }])).toThrow());
  it.each([0, 1, NaN])('rejeita confiança inválida %s', (confidence) => {
    expect(() => computeUncertainty([source], confidence)).toThrow();
  });
  it('rejeita correlação sem fonte correspondente', () => {
    expect(() => computeUncertainty([source], 0.95, [{ sourceA: 'a', sourceB: 'missing', correlation: 0.5 }])).toThrow();
  });
  it('preserva combinação independente válida', () => {
    const result = computeUncertainty([source, { ...source, id: 'b', value: 0.02 }]);
    expect(result.combined).toBeCloseTo(Math.sqrt(0.0005), 12);
  });
});
