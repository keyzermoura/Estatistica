import { describe,it,expect } from 'vitest';
import { anovaNested } from '../nested';
const data=Array.from({length:3},(_,a)=>Array.from({length:2},(_,b)=>[0,1].map(r=>({operator:String(a),sample:String(b),replicate:r+1,value:10*a+4*b+2*r}))).flat()).flat();
describe('VM-B02 nested independent analytical reference',()=>{
  it('B02-09 3 operators x 2 nested samples x 2 specimens',()=>{
    const result=anovaNested(data);
    expect(result.balanced).toBe(true);
    expect(result.rows.map(x=>x.df)).toEqual([2,3,6,11]);
    expect(result.rows.map(x=>x.ss)).toEqual([800,48,12,860]);
    expect(result.msA).toBeCloseTo(400,12);
    expect(result.msBA).toBeCloseTo(16,12);
    expect(result.msE).toBeCloseTo(2,12);
    expect(result.fA).toBeCloseTo(25,12);
    expect(result.fBA).toBeCloseTo(8,12);
    expect(result.components.operator.variance).toBeCloseTo(96,12);
    expect(result.components.sample.variance).toBeCloseTo(7,12);
    expect(result.components.repeatability.variance).toBeCloseTo(2,12);
    expect(result.components.totalVariance).toBeCloseTo(105,12);
  });
  it('B02-10 invariant to row order',()=>{
    const a=anovaNested(data),b=anovaNested([...data].reverse());
    expect(b.rows.map(x=>x.df)).toEqual(a.rows.map(x=>x.df));
    expect(b.totalSs).toBeCloseTo(a.totalSs,12);
    expect(b.components.totalVariance).toBeCloseTo(a.components.totalVariance,12);
  });
});
