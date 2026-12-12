import { describe,it,expect } from 'vitest';
import { gageRRAnalysis } from '../gagerr';
const y=[[[10,11],[2,3]],[[20,21],[20,21]],[[30,31],[22,23]]];
const analyze=(scale:number,offset:number)=>gageRRAnalysis({y:y.map(p=>p.map(o=>o.map(v=>scale*v+offset))),tolerance:8*scale},{model:'with_interaction'});
describe('VM-B02 Gage RR invariance',()=>{
 it('B02-11 translation preserves variance and ratios',()=>{
  const a=analyze(1,0),b=analyze(1,100);
  for(const c of a.components) expect(b.components.find(x=>x.key===c.key)!.variance).toBeCloseTo(c.variance,8);
  expect(b.rawMetrics.grr_pct).toBeCloseTo(a.rawMetrics.grr_pct!,8);
  expect(b.rawMetrics.pt_pct).toBeCloseTo(a.rawMetrics.pt_pct!,8);
  expect(b.rawMetrics.ndc).toBe(a.rawMetrics.ndc);
 });
 it('B02-12 positive unit conversion scales variances quadratically',()=>{
  const a=analyze(1,0),b=analyze(10,0);
  for(const c of a.components) expect(b.components.find(x=>x.key===c.key)!.variance).toBeCloseTo(100*c.variance,7);
  expect(b.rawMetrics.grr_pct).toBeCloseTo(a.rawMetrics.grr_pct!,8);
  expect(b.rawMetrics.pt_pct).toBeCloseTo(a.rawMetrics.pt_pct!,8);
  expect(b.rawMetrics.ndc).toBe(a.rawMetrics.ndc);
 });
});
