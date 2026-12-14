import { describe,it,expect } from 'vitest';
import { anovaTwoWay, varianceComponentsOneWay, welchAnova } from '../anova';
const data=[{a:'A1',b:'B1',value:0},{a:'A1',b:'B1',value:2},{a:'A1',b:'B2',value:2},{a:'A1',b:'B2',value:4},{a:'A2',b:'B1',value:4},{a:'A2',b:'B1',value:6},{a:'A2',b:'B2',value:10},{a:'A2',b:'B2',value:12}];
describe('VM-B02 analytical factorial references',()=>{
  it('B02-01 balanced factorial decomposition',()=>{
    const r=anovaTwoWay(data);
    expect(r.balanced).toBe(true);
    expect(r.rows.map(x=>x.df)).toEqual([1,1,1,4,7]);
    expect(r.rows.map(x=>x.ss)).toEqual([72,32,8,8,120]);
    expect(r.rows.slice(0,3).map(x=>x.f)).toEqual([36,16,4]);
  });
  it('B02-02 random crossed moments',()=>{
    const c=anovaTwoWay(data).components!;
    expect(c.repeatability).toBe(2);
    expect(c.betweenA).toBe(16);
    expect(c.betweenB).toBe(6);
    expect(c.interaction).toBe(3);
    expect(c.total).toBe(27);
  });
  it('B02-03 one-way random moments',()=>{
    const c=varianceComponentsOneWay([{name:'A',values:[1,2,3]},{name:'B',values:[4,5,6]}]);
    expect(c.repeatability).toBeCloseTo(1,12);
    expect(c.betweenA).toBeCloseTo(12.5/3,12);
  });
  it('B02-04 Welch equal variance special case',()=>{
    const r=welchAnova([{name:'A',values:[1,2,3]},{name:'B',values:[4,5,6]}]);
    expect(r.rows[0].f).toBeCloseTo(13.5,12);
    expect(r.dfError).toBeCloseTo(4,12);
    expect(r.rows[0].p).toBeCloseTo(.0213116411287567,7);
  });
});

describe('VM-B02 applicability guards',()=>{
  it('B02-05 unequal replication blocks inference',()=>{
    const r=anovaTwoWay(data.slice(0,-1));
    expect(r.balanced).toBe(false); expect(r.rows).toEqual([]); expect(r.components).toBeNull(); expect(r.warnings.length).toBeGreaterThan(0);
  });
  it('B02-06 missing cell blocks inference',()=>{
    const r=anovaTwoWay(data.filter(x=>!(x.a==='A2'&&x.b==='B2')));
    expect(r.balanced).toBe(false); expect(r.rows).toEqual([]); expect(r.components).toBeNull();
  });
  it('B02-07 no replication has no residual inference',()=>{
    const r=anovaTwoWay(data.filter((_,i)=>i%2===0));
    expect(r.dfError).toBe(0); expect(r.components).toBeNull(); expect(r.rows.slice(0,3).every(x=>x.f===null&&x.p===null)).toBe(true);
  });
});

describe('VM-B02 additional balanced design references',()=>{
  it('B02-08 residual degrees of freedom for 4 x 2 x 2',()=>{
    const observations=Array.from({length:4},(_,a)=>Array.from({length:2},(_,b)=>[0,1].map(r=>({a:String(a),b:String(b),value:10*a+2*b+r}))).flat()).flat();
    const result=anovaTwoWay(observations);
    expect(result.rows.map(x=>x.df)).toEqual([3,1,3,8,15]);
    expect(result.rows[3].ss).toBeCloseTo(4,12);
    expect(result.msError).toBeCloseTo(.5,12);
    expect(result.totalSs).toBeCloseTo(2020,12);
  });
});
