import { describe,it,expect } from 'vitest';
import { simulateResources } from '../resourceSimulation';
import type { PhysicalSchedule } from '../../lib/types';
const schedule: PhysicalSchedule = {version:'PE-1',blocking:'day-replicate',destructive:true,origins:24,units:144,runs:144,runsPerDay:48,days:3,lots:2,samples:4,analysts:3,repeats:2,expanded:true};
const assumptions = {reservePercent:0,dailyCapacity:48,preparationMinutesPerUnit:0,measurementMinutesPerRun:5,costPerUnit:2,costPerRun:0,source:'Hipótese de teste'};
describe('PE-05 resource simulation',()=>{
 it('calculates 144 units and 720 minutes',()=>expect(simulateResources(schedule,assumptions)).toMatchObject({totalCost:288,effortMinutes:720,minimumDays:3}));
 it('does not assume unknown costs are zero',()=>expect(simulateResources(schedule,{...assumptions,costPerRun:null}).totalCost).toBeNull());
 it('rounds reserve upwards',()=>expect(simulateResources(schedule,{...assumptions,reservePercent:10}).totalUnits).toBe(159));
 it('separates reusable units from runs',()=>expect(simulateResources({...schedule,destructive:false,units:12,origins:12},assumptions)).toMatchObject({units:12,runs:144,totalCost:24,effortMinutes:720}));
 it('flags insufficient daily capacity',()=>expect(simulateResources(schedule,{...assumptions,dailyCapacity:40})).toMatchObject({minimumDays:4,exceedsDailyCapacity:true}));
 it('rejects invalid capacity',()=>expect(()=>simulateResources(schedule,{...assumptions,dailyCapacity:0})).toThrow());
});
 describe('PE-05 numerical safeguards',()=>{
 it('rejects missing reserve',()=>expect(()=>simulateResources(schedule,{...assumptions,reservePercent:null as unknown as number})).toThrow());
 it('rejects inconsistent daily distribution',()=>expect(()=>simulateResources({...schedule,runsPerDay:47},assumptions)).toThrow());
 it('rejects unsafe material quantities',()=>expect(()=>simulateResources(schedule,{...assumptions,reservePercent:Number.MAX_SAFE_INTEGER})).toThrow());
 it('rejects overflowing costs',()=>expect(()=>simulateResources(schedule,{...assumptions,costPerUnit:Number.MAX_VALUE})).toThrow());
 it('preserves explicit zero reserve',()=>expect(simulateResources(schedule,assumptions).reserve).toBe(0));
 });
