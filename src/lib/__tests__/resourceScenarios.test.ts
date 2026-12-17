import { expect, it } from 'vitest';
import { readScenarios, storageKey, scenarioCsv } from '../resourceScenarios';
import { physicalSchedule } from '../../stats/physicalSchedule';
import { DEFAULT_DESIGN_INPUT } from '../types';
const baseline = physicalSchedule({
  ...DEFAULT_DESIGN_INPUT,
  designType: 'gage_rr',
  nSamples: 3,
  nAnalysts: 2,
  nDays: 2,
  nLots: 1,
  nReplicates: 2,
});
const context = { study: 's', version: 1, design: 'd', created: '2026-12-16', seed: 2, baseline };
const s = {
  id: 1,
  days: 2,
  lots: 1,
  samples: 3,
  analysts: 2,
  repeats: 2,
  assumptions: {
    dailyCapacity: 10,
    reservePercent: 0,
    source: 'teste',
    costPerUnit: null,
    costPerRun: 0,
    preparationMinutesPerUnit: null,
    measurementMinutesPerRun: null,
  },
};
const record = (scenarios: unknown[]) =>
  JSON.stringify({ schema: 'PE05-local-1', context, scenarios });
it.each([{ study: 'outro' }, { version: 2 }, { seed: 3 }, { design: 'outro' }])(
  'separa contexto %o',
  (change) => {
    const other = { ...context, ...change };
    expect(storageKey(other)).not.toBe(storageKey(context));
    expect(() => readScenarios(record([s]), other)).toThrow();
  },
);
it('recusa cópia inválida, repetida ou vazia', () => {
  for (const list of [[], [s, s], [{ ...s, days: 0 }]])
    expect(() => readScenarios(record(list), context)).toThrow();
});
it('exporta custo desconhecido vazio e zero explícito', () => {
  const [keys, values] = scenarioCsv(context, [s], 'data')
    .split('\r\n')
    .map((row) => row.split(';'));
  expect(values[keys.indexOf('"costPerUnit"')]).toBe('""');
  expect(values[keys.indexOf('"costPerRun"')]).toBe('"0"');
});
