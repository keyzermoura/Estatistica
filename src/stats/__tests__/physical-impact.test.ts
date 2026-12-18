import { expect, it } from 'vitest';
import ref from '../../../docs/auditoria/VM_CD_PE06_09_v1.json';
import { impact, nestedRank, support } from '../physicalImpact';
import { DEFAULT_DESIGN_INPUT, type Measurement } from '../../lib/types';
import { physicalRuns, physicalSchedule } from '../physicalSchedule';
import { analyzeValidation } from '../analysis';

const cases = {
  completo: ['A1', 'A2', 'B1', 'B2'],
  sem_B2: ['A1', 'A2', 'B1'],
  operador_dia: ['A1', 'A1', 'B2', 'B2'],
  operador_lote: ['A1', 'B2'],
};
for (const key of Object.keys(cases) as (keyof typeof cases)[]) {
  it('PE-09 · ' + key, () => {
    const d = support(cases[key].map(s => [s[0], s[1]]));
    expect({
      posto_aditivo: d.additive, posto_interacao: d.saturated,
      B_menos_A_aditivo: d.sameContrast('B', 'A'),
      B2_menos_A1_aditivo: d.difference('B', '2', 'A', '1'),
      media_B2_interacao: d.cell('B', '2'),
      interacao: d.saturated > d.additive,
    }).toEqual(ref[key]);
    expect(d.dfCells).toBe(key === 'operador_dia' ? 2 : 0);
  });
}
it('PE-09 · componentes de origem e unidade', () => {
  const ranks = [1, 2].map(n => {
    const blocks = Array.from({ length: 8 * n }, (_, i) => String(Math.floor(i / (2 * n))));
    return nestedRank([blocks, blocks.map((_, i) => String(Math.floor(i / 2)))]);
  });
  expect(ranks).toEqual(ref.posto_origem);
  expect(['aabb', 'abcd'].map(s => nestedRank([[...s]]))).toEqual(ref.posto_unidade_erro);
  expect(() => nestedRank([['a','b'], ['x','x']])).toThrow();
});

// Cálculo de controle restrito a duas duplas. Não produz estimativa para o estudo.
for (const [key, x, y, z, w] of [
  ['momentos_regular', 1, 3, 5, 7], ['momentos_fronteira', 1, 3, 3, 3],
  ['momentos_negativo', 1, 3, 1, 3], ['momentos_constante', 2, 2, 2, 2],
] as const) {
  it('PE-09 · controle ' + key, () => {
    const between = ((x + y - z - w) / 2) ** 2;
    const within = ((x - y) ** 2 + (z - w) ** 2) / 4;
    expect([between, within, (between - within) / 2].map(String)).toEqual(ref[key]);
  });
}

for (const destructive of [true, false]) {
  it('PE-08 · perda parcial, ausência, colisão e extra em bloco único ' + destructive, () => {
    const schedule = physicalSchedule({ ...DEFAULT_DESIGN_INPUT, nAnalysts: 2, nDays: 1,
      nLots: 1, nSamples: 2, nReplicates: 2, designType: destructive ? 'nested_destructive' : 'gage_rr' });
    const plan = physicalRuns(schedule, 55);
    const rows = plan.map((run, i) => ({ ...run, id: String(i), validationId: 'V', value: i,
      textValue: '', notes: '', referenceValue: null } as Measurement));
    expect(impact(plan, schedule, rows)).toMatchObject({ n: 8, empty: 0, partial: 0, unequal: false });
    expect(impact(plan, schedule, rows.slice(1))).toMatchObject({ n: 7, partial: 1, unequal: true });
    expect(impact(plan, schedule, [...rows, rows[0]]).n).toBe(7);
    expect(impact(plan, schedule, []).empty).toBe(4);
    expect(impact(plan, schedule, [{...rows[0],day:'Outro'},...rows.slice(1)])).toMatchObject({n:8, shiftedCells:1});
    const options = { physicalSchedule: schedule,
      profileId: destructive ? 'physical-destructive' : 'physical-nondestructive' };
    for (const data of [rows.slice(1), [...rows.slice(1), rows[1]],
      [...rows.slice(1), { ...rows[0], plannedRunId: 'fora' }]]) {
      const result = analyzeValidation([], data, [], options);
      expect(result.descriptiveOnly).toBe(true);
      expect(result.overallVerdict).toBe('not_evaluated');
      expect(result.qc.anova).toBeNull();
    }
  });
}
