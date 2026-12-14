import { describe,it,expect } from 'vitest';
import { homogeneityCheck } from '../nested';
describe('VM-B02 homogeneity reference',()=>{
 it('B02-15 equal nonzero group variances',()=>{
  const r=homogeneityCheck([[1,2,3],[1,2,3],[1,2,3]]);
  expect(r.cochran.statistic).toBeCloseTo(1/3,10);
  expect(r.varianceRatio.statistic).toBeCloseTo(1,10);
  expect(r.verdict).toBe('pass');
 });
 it('B02-16 equal variances do not hide different means',()=>{
  const r=homogeneityCheck([[1,2,3],[11,12,13],[21,22,23]]);
  expect(r.cochran.statistic).toBeCloseTo(1/3,10);
  expect(r.varianceRatio.statistic).toBeCloseTo(1,10);
  expect(r.verdict).toBe('fail');
 });
 it('B02-17 all constant groups are not evaluable',()=>{
  const r=homogeneityCheck([[2,2,2],[2,2,2],[2,2,2]]);
  expect(r.verdict).toBe('not_evaluated');
 });
});
