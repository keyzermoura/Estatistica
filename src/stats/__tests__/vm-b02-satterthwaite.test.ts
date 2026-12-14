import { describe,it,expect } from 'vitest';
import { satterthwaite } from '../gagerr';
describe('VM-B02 Satterthwaite analytical references',()=>{
 it('B02-18 single term retains degrees of freedom',()=>expect(satterthwaite([{ms:4,coefficient:2,df:6}])).toBeCloseTo(6,12));
 it('B02-19 independent positive terms',()=>expect(satterthwaite([{ms:4,coefficient:1,df:4},{ms:6,coefficient:1,df:9}])).toBeCloseTo(12.5,12));
 it('B02-20 signed contrast',()=>expect(satterthwaite([{ms:16,coefficient:.5,df:3},{ms:2,coefficient:-.5,df:6}])).toBeCloseTo(294/129,12));
 it('B02-21 nonpositive estimate is not evaluable',()=>expect(satterthwaite([{ms:2,coefficient:1,df:3},{ms:4,coefficient:-1,df:6}])).toBeNull());
 it('B02-22 zero degrees of freedom is not evaluable',()=>expect(satterthwaite([{ms:4,coefficient:1,df:0}])).toBeNull());
});
