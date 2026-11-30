import { describe, expect, it } from 'vitest';
import { analyzeOrderAndCarryOver } from '../carryOver';

describe('analyzeOrderAndCarryOver — deriva temporal e carry-over (Cap. 12)', () => {
  it('retorna status ok para sequência aleatorizada sem deriva ou arraste', () => {
    const seq = [
      { runOrder: 1, level: 'Baixo', value: 10.1 },
      { runOrder: 2, level: 'Alto', value: 100.2 },
      { runOrder: 3, level: 'Baixo', value: 9.8 },
      { runOrder: 4, level: 'Medio', value: 50.3 },
      { runOrder: 5, level: 'Alto', value: 99.7 },
      { runOrder: 6, level: 'Medio', value: 49.6 },
      { runOrder: 7, level: 'Baixo', value: 10.2 },
      { runOrder: 8, level: 'Alto', value: 100.1 },
      { runOrder: 9, level: 'Medio', value: 50.1 },
      { runOrder: 10, level: 'Baixo', value: 9.9 },
      { runOrder: 11, level: 'Alto', value: 99.9 },
      { runOrder: 12, level: 'Medio', value: 50.0 },
    ];
    const res = analyzeOrderAndCarryOver(seq);
    expect(res).not.toBeNull();
    expect(res!.status).toBe('ok');
    expect(res!.orderDrift?.significant).toBe(false);
    expect(res!.carryOver?.significant).toBe(false);
    expect(res!.durbinWatson).toBeGreaterThan(1.45);
    expect(res!.durbinWatson).toBeLessThan(2.55);
  });

  it('detecta deriva linear significativa ao longo da ordem de execução', () => {
    const seq = Array.from({ length: 12 }, (_, i) => ({
      runOrder: i + 1,
      level: 'L1',
      value: 10 + i * 0.4 + (i % 2 === 0 ? 0.05 : -0.05),
    }));
    const res = analyzeOrderAndCarryOver(seq);
    expect(res).not.toBeNull();
    expect(res!.status).toBe('warning');
    expect(res!.orderDrift?.significant).toBe(true);
    expect(res!.orderDrift!.slope).toBeCloseTo(0.4, 1);
    expect(res!.durbinWatson!).toBeLessThan(1.45);
  });

  it('detecta efeito de arraste (carry-over) após leituras de concentração elevada', () => {
    // Alterna níveis Baixo (10) e Alto (1000) com 1% de arraste da leitura anterior (y_{t-1})
    const baseLevels = [
      { level: 'Baixo', base: 10 },
      { level: 'Alto', base: 1000 },
      { level: 'Baixo', base: 10 },
      { level: 'Baixo', base: 10 },
      { level: 'Alto', base: 1000 },
      { level: 'Baixo', base: 10 },
      { level: 'Alto', base: 1000 },
      { level: 'Alto', base: 1000 },
      { level: 'Baixo', base: 10 },
      { level: 'Baixo', base: 10 },
      { level: 'Alto', base: 1000 },
      { level: 'Baixo', base: 10 },
    ];
    const seq = baseLevels.map((item, idx) => {
      const prev = idx > 0 ? baseLevels[idx - 1].base : 0;
      const noise = ((idx % 3) - 1) * 0.05;
      return {
        runOrder: idx + 1,
        level: item.level,
        value: item.base + 0.008 * prev + noise,
      };
    });
    const res = analyzeOrderAndCarryOver(seq);
    expect(res).not.toBeNull();
    expect(res!.status).toBe('warning');
    expect(res!.carryOver?.significant).toBe(true);
    expect(res!.carryOver!.slope).toBeGreaterThan(0.005);
    expect(res!.carryOver!.highLowDelta!).toBeGreaterThan(0);
  });

  it('retorna null quando há menos de 5 medições válidas', () => {
    const res = analyzeOrderAndCarryOver([
      { runOrder: 1, level: 'L1', value: 1 },
      { runOrder: 2, level: 'L1', value: 2 },
      { runOrder: 3, level: 'L1', value: 3 },
      { runOrder: 4, level: 'L1', value: 4 },
    ]);
    expect(res).toBeNull();
  });
});
