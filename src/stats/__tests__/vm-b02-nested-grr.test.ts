import { describe,it,expect } from 'vitest';
import { gageRRNested } from '../nested';
const y=Array.from({length:3},(_,a)=>Array.from({length:2},(_,b)=>[0,1].map(r=>10*a+4*b+2*r)));
describe('VM-B02 nested GRR estimands',()=>{
 it('B02-13 random operator excludes sampling from GRR',()=>{
  const r=gageRRNested({y,tolerance:60},{operatorEffect:'random'});
  expect(r.components.find(x=>x.key==='grr')!.variance).toBeCloseTo(98,10);
  expect(r.components.find(x=>x.key==='total')!.variance).toBeCloseTo(105,10);
  expect(r.rawMetrics.grr_pct).toBeCloseTo(100*Math.sqrt(98/105),10);
  expect(r.rawMetrics.pt_pct).toBeCloseTo(10*Math.sqrt(98),10);
 });
 it('B02-14 fixed operator is not a population variance',()=>{
  const r=gageRRNested({y,tolerance:60},{operatorEffect:'fixed'});
  expect(r.components.find(x=>x.key==='operator')!.estimable).toBe(false);
  expect(r.components.find(x=>x.key==='grr')!.variance).toBeCloseTo(2,10);
  expect(r.components.find(x=>x.key==='total')!.variance).toBeCloseTo(9,10);
  expect(r.rawMetrics.grr_pct).toBeCloseTo(100*Math.sqrt(2/9),10);
 });
});
