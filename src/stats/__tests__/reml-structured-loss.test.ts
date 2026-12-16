import { expect, it } from 'vitest';
import { fitExperimental, type ExperimentalRow } from '../experimentalReml';
import { support } from '../physicalImpact';

for (const design of ['crossed', 'nested'] as const) {
  const nested = design === 'nested';
  const days = nested ? 3 : 2;
  const samples = nested ? 4 : 6;
  const rows: ExperimentalRow[] = [];
  for (let l = 0; l < 2; l++) for (let a = 0; a < 3; a++)
    for (let d = 0; d < days; d++) for (let s = 0; s < samples; s++)
      for (let r = 0; r < 2; r++) {
        const id = String(l) + '-' + s;
        rows.push({ lot: String(l), analyst: String(a), day: String(d),
          ...(nested ? { sample: id, specimen: 'cp-' + rows.length } : { partId: id }),
          value: 2 * a - d + l + s + ((rows.length * 13 + 3 * r) % 11) / 10 });
      }
  it('MC v2 · ' + design + ' · mesmo n e perdas diferentes', () => {
    expect(rows).toHaveLength(144);
    const replicas = rows.filter((_, i) => i % 2 === 0);
    const origins = rows.filter((_, i) => Math.floor(i / 2) % samples < samples / 2);
    for (const subset of [replicas, origins]) {
      expect(subset).toHaveLength(72);
      expect(fitExperimental(subset, design).ok).toBe(true);
    }
    const one = rows.filter((_, i) => Math.floor(i / 2) % samples === 0);
    expect(fitExperimental(one, design)).toEqual({ ok: false, reason: 'not_identifiable' });
  });
  it('MC v2 · ' + design + ' · confundimento mesmo com ajuste possível', () => {
    const part = rows.filter(m => Number(m.day) === Number(m.analyst) % days);
    const result = support(part.map(m => [m.analyst, m.day]));
    expect(result.components).toBe(days);
    expect(result.sameContrast('0', '1')).toBe(false);
    expect(fitExperimental(part, design).ok).toBe(true);
  });
  it('MC v2 · ' + design + ' · ausência de nível impede o contraste original', () => {
    for (const key of ['analyst', 'day', 'lot'] as const) {
      const subset = rows.filter(m => m[key] !== '0');
      const result = support(subset.map(m => [m[key], key === 'analyst' ? m.day : m.analyst]));
      expect(result.sameContrast('0', '1')).toBe(false);
    }
  });
}
