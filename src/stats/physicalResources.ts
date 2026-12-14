import type { DesignInput } from '../lib/types';
import { physicalSchedule, physicalInputIssue, isPhysicalDesign } from './physicalSchedule';

export type Assumptions = {
  days: string;
  reserve: string;
  capacity: string;
  prep: string;
  minutes: string;
  price: string;
  materials: boolean;
  unitPrice: string;
  source: string;
};

export function exampleResources(input: DesignInput): Assumptions {
  return {
    days: String(input.nDays),
    reserve: '0',
    capacity: '72',
    prep: '0',
    minutes: '5',
    price: '2,00',
    materials: false,
    unitPrice: '',
    source: 'Exemplo fictício CA-05',
  };
}

// Centavos, centésimos de minuto e centésimos de ponto percentual.
function hundredths(text: string) {
  const raw = text.trim();
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(raw)) return null;
  const [whole, fraction = ''] = raw.split(/[.,]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
function positive(text: string) {
  return /^\d{1,8}$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null;
}
export function estimateResources(input: DesignInput, data: Assumptions) {
  const days = positive(data.days);
  const scenario = { ...input, nDays: days ?? 0 };
  if (!isPhysicalDesign(scenario) || physicalInputIssue(scenario)) return null;
  const plan = physicalSchedule(scenario);
  const capacity = positive(data.capacity);
  const reserve = hundredths(data.reserve);
  const spare = reserve === null ? null : Math.ceil((plan.units * reserve) / 10000);
  const totalUnits = spare === null ? null : plan.units + spare;
  const prep = hundredths(data.prep);
  const minutes = hundredths(data.minutes);
  const price = hundredths(data.price);
  const unitPrice = hundredths(data.unitPrice);
  const work = minutes === null ? null : (plan.runs * minutes) / 100;
  const preparation = prep === null ? null : (plan.days * prep) / 100;
  const executionCost = price === null ? null : plan.runs * price;
  const materialCost =
    !data.materials || totalUnits === null || unitPrice === null ? null : totalUnits * unitPrice;
  const combined =
    executionCost === null || (data.materials && materialCost === null)
      ? null
      : executionCost + (materialCost ?? 0);
  return {
    plan,
    spare,
    totalUnits,
    work,
    preparation,
    minutes:
      prep === null || minutes === null ? null : (prep * plan.days + minutes * plan.runs) / 100,
    executionCost: executionCost === null ? null : executionCost / 100,
    materialCost:
      materialCost === null || !Number.isSafeInteger(materialCost) ? null : materialCost / 100,
    cost: combined === null || !Number.isSafeInteger(combined) ? null : combined / 100,
    minDays: capacity === null ? null : Math.ceil(plan.runs / capacity),
    dailyDeficit: capacity === null ? null : Math.max(0, plan.runsPerDay - capacity),
  };
}
