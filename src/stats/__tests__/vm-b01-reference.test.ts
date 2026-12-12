import { describe, it, expect } from 'vitest';
import { describe as summary } from '../descriptive';
import { linearRegression } from '../regression';

// Closed-form reference: [1,2,3,4,5], sum=15, centered SS=10.
describe('VM-B01 independent analytical references', () => {
  it('B01-01 sample moments and type-7 quartiles', () => {
    const s=summary([1,2,3,4,5]);
    expect(s.mean).toBeCloseTo(3,12);
    expect(s.variance).toBeCloseTo(2.5,12);
    expect(s.q1).toBe(2);
    expect(s.median).toBe(3);
    expect(s.q3).toBe(4);
  });
  it('B01-02 missing observations explicitly counted', () => {
    const s=summary([1,null,2,undefined,3,NaN,Infinity]);
    expect(s.n).toBe(3);
    expect(s.missing).toBe(4);
    expect(s.mean).toBe(2);
    expect(s.variance).toBe(1);
  });
  it('B01-03 zero mean has undefined CV', () => {
    expect(summary([-1,0,1]).cv).toBeNull();
  });
  it('B01-04 OLS reference with orthogonal residuals', () => {
    // x=[0,1,2,3], y=1+2x+[1,-1,-1,1]; residual sum and x-weighted sum=0.
    const r=linearRegression([{x:0,y:2},{x:1,y:2},{x:2,y:4},{x:3,y:8}]);
    expect(r.slope).toBeCloseTo(2,12);
    expect(r.intercept).toBeCloseTo(1,12);
    expect(r.ssRes).toBeCloseTo(4,12);
    expect(r.ssReg).toBeCloseTo(20,12);
    expect(r.r2).toBeCloseTo(5/6,12);
    expect(r.df).toBe(2);
  });
  it('B01-05 constant predictor is not estimable', () => {
    const r=linearRegression([{x:1,y:2},{x:1,y:3},{x:1,y:4}]);
    expect(Number.isNaN(r.slope)).toBe(true);
    expect(r.warnings.length).toBeGreaterThan(0);
  });
});

import { anovaOneWay } from '../anova';

describe('VM-B01 ANOVA independent references', () => {
  it('B01-06 balanced groups: exact sums and F', () => {
    const r=anovaOneWay([{name:'A',values:[1,2,3]},{name:'B',values:[4,5,6]}]);
    expect(r.rows[0].ss).toBeCloseTo(13.5,12);
    expect(r.rows[1].ss).toBeCloseTo(4,12);
    expect(r.rows[0].f).toBeCloseTo(13.5,12);
    expect(r.dfError).toBe(4);
    expect(r.rows[0].p).toBeCloseTo(0.0213116411287567,7);
  });
  it('B01-07 unequal group sizes: exact decomposition', () => {
    const r=anovaOneWay([{name:'A',values:[1,3]},{name:'B',values:[4,5,6]}]);
    expect(r.balanced).toBe(false);
    expect(r.rows[0].ss).toBeCloseTo(10.8,12);
    expect(r.rows[1].ss).toBeCloseTo(4,12);
    expect(r.rows[0].f).toBeCloseTo(8.1,12);
  });
});
