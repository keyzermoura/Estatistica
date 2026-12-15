import type { PhysicalSchedule } from '../lib/types';
import { MAX_PHYSICAL_RUNS } from './physicalSchedule';

export const fields = {
  days: 'Dias experimentais', reserve: 'Reserva (unidades)', capacity: 'Capacidade (execuções/dia)',
  setup: 'Preparo (min/dia)', duration: 'Medição (min/execução)', price: 'Custo (R$/execução)',
};
export type Scenario = Record<keyof typeof fields, string>;
export function resources(plan: PhysicalSchedule, input: Scenario) {
  function read(key: keyof Scenario, decimal = false): number | null {
    const raw = input[key].trim();
    if (!raw) return null;
    if (!(decimal ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/).test(raw))
      throw new Error('Confira o formato de ' + fields[key]);
    const value = Number(raw.replace(',', '.'));
    if (value > 1e8 || ((key === 'capacity' || key === 'days') && !value))
      throw new Error('Valor fora da faixa em ' + fields[key]);
    return value;
  }
  const days = read('days');
  const reserve = read('reserve');
  const capacity = read('capacity');
  const setup = read('setup', true);
  const duration = read('duration', true);
  const price = read('price', true);
  if (days === null) throw new Error('Informe os dias experimentais.');
  const daily = plan.runsPerDay;
  const runs = days * daily;
  if (runs > MAX_PHYSICAL_RUNS) throw new Error('Cenário acima do limite de execuções do plano.');
  const units = plan.destructive ? runs : plan.units;
  return {
    days, runs, daily, units,
    material: reserve === null ? null : units + reserve,
    cost: price === null ? null : Math.round(price * 100) * runs / 100,
    measurement: duration === null ? null : Math.round(duration * 100) * runs / 100,
    effort: setup === null || duration === null ? null :
      (Math.round(setup * 100) * days + Math.round(duration * 100) * runs) / 100,
    minimumDays: capacity === null ? null : Math.ceil(runs / capacity),
    shortage: capacity === null ? null : Math.max(0, daily - capacity),
  };
}
