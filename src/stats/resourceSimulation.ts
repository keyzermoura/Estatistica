import type { PhysicalSchedule } from '../lib/types';

export interface ResourceAssumptions {
  reservePercent: number;
  dailyCapacity: number;
  preparationMinutesPerUnit: number | null;
  measurementMinutesPerRun: number | null;
  costPerUnit: number | null;
  costPerRun: number | null;
  source: string;
}
export function simulateResources(schedule: PhysicalSchedule, a: ResourceAssumptions) {
  if (![schedule.units, schedule.runs, schedule.days, a.dailyCapacity].every(v => Number.isSafeInteger(v) && v > 0))
    throw new Error('Quantidades e capacidade devem ser inteiros positivos.');
  if (!Number.isFinite(a.reservePercent) || a.reservePercent < 0) throw new Error('Informe uma reserva válida, inclusive zero quando aplicável.');
  if (!Number.isSafeInteger(schedule.runsPerDay) || schedule.runsPerDay <= 0 || schedule.runsPerDay * schedule.days !== schedule.runs) throw new Error('Distribuição diária inconsistente.');
  for (const v of [ a.preparationMinutesPerUnit, a.measurementMinutesPerRun, a.costPerUnit, a.costPerRun]) {
    if (v !== null && (!Number.isFinite(v) || v < 0)) throw new Error('Premissa de recurso inválida.');
  }
  if (!a.source.trim()) throw new Error('Informe a origem das premissas.');
  const reserve = Math.ceil(schedule.units * a.reservePercent / 100);
  const totalUnits = schedule.units + reserve;
  if (!Number.isSafeInteger(totalUnits)) throw new Error('Quantidade de unidades excede o limite numérico.');
  const preparationMinutes = a.preparationMinutesPerUnit === null ? null : schedule.units * a.preparationMinutesPerUnit;
  const measurementMinutes = a.measurementMinutesPerRun === null ? null : schedule.runs * a.measurementMinutesPerRun;
  const materialCost = a.costPerUnit === null ? null : totalUnits * a.costPerUnit;
  const executionCost = a.costPerRun === null ? null : schedule.runs * a.costPerRun;
  for (const v of [preparationMinutes, measurementMinutes, materialCost, executionCost, (preparationMinutes ?? 0) + (measurementMinutes ?? 0), (materialCost ?? 0) + (executionCost ?? 0)]) {
    if (v !== null && (!Number.isFinite(v) || v > Number.MAX_SAFE_INTEGER)) throw new Error('Resultado excede o limite numérico.');
  }
  const capacityDays = Math.ceil(schedule.runs / a.dailyCapacity);
  const plannedDays = schedule.days;
  return { units: schedule.units, runs: schedule.runs, reserve, totalUnits,
    preparationMinutes, measurementMinutes,
    effortMinutes: preparationMinutes === null || measurementMinutes === null ? null : preparationMinutes + measurementMinutes,
    materialCost, executionCost,
    totalCost: materialCost === null || executionCost === null ? null : materialCost + executionCost,
    capacityDays, plannedDays, minimumDays: Math.max(capacityDays, plannedDays),
    exceedsDailyCapacity: schedule.runsPerDay > a.dailyCapacity,
    assumptions: {...a}, scientificApproval: false,
    limitations: ['Capacidade agregada: não representa disponibilidade individual, precedências ou calendário real.',
      'Reserva adquirida, mas não preparada nem medida automaticamente.',
      'Não calcula poder, precisão ou conformidade.'] };
}
