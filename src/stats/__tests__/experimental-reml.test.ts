import { expect, it } from 'vitest';
import reference from '../../../docs/auditoria/VM_REML_ref_v1.json';
import { fitExperimental, type Design, type ExperimentalRow } from '../experimentalReml';

function compare(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1e-6 + 1e-5 * Math.abs(expected));
}
for (const { name, rows, design, expected } of reference) {
  it('PE-09 REML · ' + name, () => {
    const result = fitExperimental(rows, design as Design);
    if (!result.ok) throw new Error(result.reason);
    expect(result.df).toBe(expected.df);
    expect(result.boundary).toBe(expected.boundary);
    compare(result.groupVariance, expected.groupVariance);
    compare(result.residualVariance, expected.residualVariance);
  });
}
const x: ExperimentalRow[] = reference[0].rows;
const n: ExperimentalRow[] = reference.find(t => t.name === 'nested_balanced')!.rows;

it('rejeita duplicação de corpo, peça em lotes distintos e números não finitos', () => {
  expect(fitExperimental([...n, n[0]], 'nested')).toEqual({ ok: false, reason: 'invalid' });
  expect(fitExperimental([...x, { ...x[0], lot: 'L2' }], 'crossed').ok).toBe(false);
  expect(fitExperimental([...x, { ...x[0], value: NaN }], 'crossed').ok).toBe(false);
});
it('rejeita ausência de suporte, dados constantes e ajuste singular', () => {
  expect(fitExperimental(x.map((m, i) => ({ ...m, partId: 'p' + i })), 'crossed'))
    .toEqual({ ok: false, reason: 'not_identifiable' });
  expect(fitExperimental(x.map(m => ({ ...m, value: 0 })), 'crossed'))
    .toEqual({ ok: false, reason: 'zero_contrasts' });
  expect(fitExperimental(x.map(m => ({ ...m, value: m.partId === 'a' ? 2 : 1 })), 'crossed'))
    .toEqual({ ok: false, reason: 'unstable' });
});
it('não publica estimativas após esgotar iterações ou ultrapassar o limite', () => {
  expect(fitExperimental(x, 'crossed', 1)).toEqual({ ok: false, reason: 'not_converged' });
  expect(fitExperimental(Array(161).fill(x[0]), 'crossed')).toEqual({ ok: false, reason: 'limit' });
});
it('permutações e deslocamentos por célula preservam a variância na escala correta', () => {
  const transformed = [...x].reverse().map(m => ({ ...m,
    value: 3 * m.value + (m.analyst === 'A' ? 123 : -67) }));
  const fit = fitExperimental(transformed, 'crossed');
  if (!fit.ok) throw new Error(fit.reason);
  compare(fit.groupVariance, 9 * reference[0].expected.groupVariance);
  compare(fit.residualVariance, 9 * reference[0].expected.residualVariance);
});
