import { describe, expect, it } from 'vitest';
import {
  detectPseudoreplicationRisk,
  dunnettInv,
  dunnettTest,
  studentizedRangeInv,
  tukeyHsd,
} from '../postHoc';

describe('postHoc — Tukey HSD, Dunnett e Diagnóstico de Pseudorréplica', () => {
  it('reproduz valores tabelados da amplitude estudentizada q_{0,05}(k, df)', () => {
    expect(studentizedRangeInv(0.95, 3, 12)).toBeCloseTo(3.773, 2);
    expect(studentizedRangeInv(0.95, 4, 20)).toBeCloseTo(3.958, 2);
    expect(studentizedRangeInv(0.95, 5, 30)).toBeCloseTo(4.102, 2);
  });

  it('reproduz valores críticos bilaterais tabelados de Dunnett (1955)', () => {
    // m = 3 tratamentos vs controle (ρ = 0,5), df = 20 -> d ≈ 2,54
    expect(dunnettInv(0.95, [0.5, 0.5, 0.5], 20)).toBeCloseTo(2.54, 1);
    // m = 4 tratamentos vs controle (ρ = 0,5), df = 12 -> d ≈ 2,81
    expect(dunnettInv(0.95, [0.5, 0.5, 0.5, 0.5], 12)).toBeCloseTo(2.81, 1);
  });

  it('Tukey HSD identifica exatamente o operador divergente e gera letras CLD (A / B)', () => {
    const groups = [
      { group: 'Op1', values: [10.0, 10.2, 9.9, 10.1, 10.0] },
      { group: 'Op2', values: [10.1, 10.0, 10.2, 9.9, 10.1] },
      { group: 'Op3', values: [12.1, 12.0, 12.3, 11.9, 12.2] },
    ];

    const res = tukeyHsd(groups, 0.05);
    expect(res).not.toBeNull();
    expect(res!.hasSignificantPairs).toBe(true);

    const op3VsOp1 = res!.pairs.find(
      (p) => (p.groupA === 'Op3' && p.groupB === 'Op1') || (p.groupA === 'Op1' && p.groupB === 'Op3'),
    );
    const op2VsOp1 = res!.pairs.find(
      (p) => (p.groupA === 'Op2' && p.groupB === 'Op1') || (p.groupA === 'Op1' && p.groupB === 'Op2'),
    );
    expect(op3VsOp1?.significant).toBe(true);
    expect(op2VsOp1?.significant).toBe(false);

    // Compact Letter Display: Op3 tem 'A', Op1 e Op2 compartilham 'B'
    const letterMap = Object.fromEntries(res!.groups.map((g) => [g.group, g.letters]));
    expect(letterMap.Op3).toBe('A');
    expect(letterMap.Op1).toBe(letterMap.Op2);
    expect(letterMap.Op1).not.toBe(letterMap.Op3);
  });

  it('Dunnett compara tratamentos contra o controle designado sem inflar erro Tipo I', () => {
    const groups = [
      { group: 'Referência', values: [50.0, 50.2, 49.8, 50.1, 49.9] },
      { group: 'Lote A', values: [50.1, 50.3, 49.9, 50.0, 50.2] },
      { group: 'Lote B', values: [53.2, 53.0, 53.4, 52.9, 53.1] },
    ];

    const res = dunnettTest(groups, 'Referência', 0.05);
    expect(res).not.toBeNull();
    expect(res!.control).toBe('Referência');
    const loteA = res!.comparisons.find((c) => c.treatment === 'Lote A');
    const loteB = res!.comparisons.find((c) => c.treatment === 'Lote B');
    expect(loteA?.significant).toBe(false);
    expect(loteB?.significant).toBe(true);
    expect(loteB!.pValue).toBeLessThan(0.001);
  });

  it('detecta suspeita de pseudorréplica quando maioria das células tem réplicas 100% idênticas', () => {
    const pseudo = detectPseudoreplicationRisk([
      { group: 'A', values: [10.0, 10.0, 10.0] },
      { group: 'B', values: [12.0, 12.0, 12.0] },
      { group: 'C', values: [11.0, 11.1, 10.9] },
    ]);
    expect(pseudo.suspected).toBe(true);
    expect(pseudo.identicalCellsCount).toBe(2);

    const normal = detectPseudoreplicationRisk([
      { group: 'A', values: [10.0, 10.2, 9.8] },
      { group: 'B', values: [12.1, 11.9, 12.3] },
    ]);
    expect(normal.suspected).toBe(false);
  });
});
