import { describe,it,expect } from 'vitest';
import { chiSquareSdInterval,ratioPctInterval } from '../gagerr';
describe('VM-B02 SciPy 1.17.0 confidence references',()=>{
 it('B02-23 chi square SD interval',()=>{
  const r=chiSquareSdInterval(4,10,.95)!;
  expect(r.lower).toBeCloseTo(1.397434088326849,6);
  expect(r.upper).toBeCloseTo(3.5098670948267117,6);
 });
 it('B02-24 F ratio interval',()=>{
  const r=ratioPctInterval(1,4,10,12,.95)!;
  expect(r.lower).toBeCloseTo(26.266530076465074,6);
  expect(r.upper).toBeCloseTo(68.92972813789741,6);
 });
 it('B02-25 nonpositive variance or absent degrees of freedom',()=>{
  expect(chiSquareSdInterval(0,10,.95)).toBeNull();
  expect(chiSquareSdInterval(4,null,.95)).toBeNull();
  expect(ratioPctInterval(1,0,10,12,.95)).toBeNull();
 });
});
