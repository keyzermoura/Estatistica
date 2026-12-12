import { describe,it,expect } from 'vitest';
import { normalCdf,normalInv,tCdf,tInv,chi2Cdf,chi2Inv,fCdf,fInv } from '../distributions';
describe('VM-B01 SciPy 1.17.0 reference',()=>{
  it('B01-08 normal CDF',()=>expect(normalCdf(1.2)).toBeCloseTo(0.8849303297782918,6));
  it('B01-09 normal quantile',()=>expect(normalInv(.975)).toBeCloseTo(1.959963984540054,6));
  it('B01-10 Student CDF',()=>expect(tCdf(2,7)).toBeCloseTo(.957190335718512,6));
  it('B01-11 Student quantile',()=>expect(tInv(.975,7)).toBeCloseTo(2.364624251592784,6));
  it('B01-12 chi-square CDF',()=>expect(chi2Cdf(9,5)).toBeCloseTo(.8909358420502275,6));
  it('B01-13 chi-square quantile',()=>expect(chi2Inv(.975,5)).toBeCloseTo(12.832501994030027,6));
  it('B01-14 F CDF',()=>expect(fCdf(4,3,12)).toBeCloseTo(.9654096428443533,6));
  it('B01-15 F quantile',()=>expect(fInv(.975,3,12)).toBeCloseTo(4.474184809637748,6));
});
