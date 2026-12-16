import { expect, it } from 'vitest';
import { fitExperimental, type ExperimentalRow } from '../experimentalReml';

// Sob balanço, as projeções de grupo e erro têm variâncias e + k*g e e.
// Se QM de grupo < QM residual, a fronteira comum usa a soma de quadrados total.
for (const design of ['crossed', 'nested'] as const) {
  it('Monte Carlo de controle · solução fechada balanceada ' + design, () => {
    let state = 20261215;
    const uniform = () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return (state + 0.5) / 4294967296;
    };
    const normal = () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
    const crossed = design === 'crossed';
    const groupDf = crossed ? 4 : 8;
    const errorDf = 18 - groupDf;
    const k = crossed ? 4 : 2;
    let zero = 0;
    for (let iteration = 0; iteration < 64; iteration++) {
      const effect = Array.from({ length: 10 }, () => normal() * (iteration % 2 ? 0 : 2));
      const rows: ExperimentalRow[] = [];
      const sums = new Map<number, number>();
      let totalSS = 0;
      for (let a = 0; a < 2; a++) {
        const group = (j: number) => Math.floor(j / 2) + (crossed ? 0 : 5 * a);
        const y = Array.from({ length: 10 }, (_, j) => a + effect[group(j)] + normal());
        const mean = y.reduce((x, v) => x + v, 0) / 10;
        y.forEach((value, j) => {
          const g = group(j);
          totalSS += (value - mean) ** 2;
          sums.set(g, (sums.get(g) ?? 0) + value - mean);
          rows.push({ analyst: String(a), day: 'D1', lot: 'L1', value,
            ...(crossed ? { partId: String(g) } : { sample: String(g % 5), specimen: 'CP' + rows.length }) });
        });
      }
      const groupSS = Array.from(sums.values()).reduce((s, v) => s + v * v / k, 0);
      const mg = groupSS / groupDf;
      const me = (totalSS - groupSS) / errorDf;
      const fit = fitExperimental(rows, design);
      if (!fit.ok) throw new Error(fit.reason);
      expect(fit.boundary).toBe(mg <= me ? 'group' : null);
      if (fit.boundary) zero++;
      for (const [actual, target] of [[fit.groupVariance, Math.max(0, (mg - me) / k)],
        [fit.residualVariance, mg <= me ? totalSS / 18 : me]]) {
        expect(Math.abs(actual - target)).toBeLessThanOrEqual(1e-6 + 1e-5 * target);
      }
    }
    expect(zero).toBeGreaterThan(0);
    expect(zero).toBeLessThan(64);
  });
}
