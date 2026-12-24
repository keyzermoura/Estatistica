import { describe, expect, it } from 'vitest';
import { assertPrecisionUnit, precisionContributionFromEvidence, type PrecisionEvidence } from './uncertaintyEvidence';
import { computeUncertainty } from './uncertainty';

const base: PrecisionEvidence = {studyId:'EST-01', evidenceId:'REF-01', unit:'mm', sd:0.03, studyDof:60, target:{kind:'individual'}};
describe('VM-SEFI precision evidence', () => {
  it('preserves individual SD and study degrees of freedom', () => {
    const item = precisionContributionFromEvidence(base);
    expect(item.value).toBe(0.03);
    expect(item.dof).toBe(60);
    expect(item.notes).toContain('REF-01');
  });
  it('reduces only explicitly independent means', () => {
    const item = precisionContributionFromEvidence({...base,target:{kind:'independent_mean',n:9,independenceJustification:'Independent units'}});
    expect(item.value).toBeCloseTo(0.01,12);
    expect(item.dof).toBe(60);
  });
  it('rejects missing independence justification', () => {
    expect(()=>precisionContributionFromEvidence({...base,target:{kind:'independent_mean',n:9,independenceJustification:' '}})).toThrow();
  });
  it.each(['studyId','evidenceId','unit'] as const)('rejects missing %s', field => {
    expect(()=>precisionContributionFromEvidence({...base,[field]:''})).toThrow();
  });
  it('preserves incomplete degrees of freedom', () => {
    expect(computeUncertainty([precisionContributionFromEvidence({...base,studyDof:null})]).dofComplete).toBe(false);
  });
});

describe('VM-SEFI unit compatibility', () => {
  it('accepts identical units',()=>expect(()=>assertPrecisionUnit('mm','mm')).not.toThrow());
  it('accepts surrounding whitespace',()=>expect(()=>assertPrecisionUnit(' mm ','mm')).not.toThrow());
  it.each([['mm','N'],['cm','mm'],['','mm'],['mm',''],['MPa','mPa']])('rejects %s versus %s',(a,b)=>expect(()=>assertPrecisionUnit(a,b)).toThrow());
});
