import {describe,it,expect} from 'vitest';
import {diagnoseContributionCoverage} from './uncertaintyOverlap';
const a={id:'a',studyId:'S1',evidenceId:'E1',effects:['analyst','day']};
describe('uncertainty coverage screening',()=>{
  it('flags same evidence and effect',()=>expect(diagnoseContributionCoverage([a,{...a,id:'b'}])[0].kind).toBe('duplicate_evidence'));
  it('flags shared effect across studies',()=>expect(diagnoseContributionCoverage([a,{id:'b',studyId:'S2',evidenceId:'E2',effects:['day']}])[0]).toEqual({kind:'possible_overlap',ids:['a','b'],effects:['day']}));
  it('does not flag distinct declared effects',()=>expect(diagnoseContributionCoverage([a,{...a,id:'b',effects:['resolution']}])).toEqual([]));
  it('flags unknown coverage',()=>expect(diagnoseContributionCoverage([{...a,effects:[]}])[0].kind).toBe('unknown_coverage'));
  it('flags missing evidence',()=>expect(diagnoseContributionCoverage([{...a,evidenceId:''}])[0].kind).toBe('unknown_coverage'));
  it('rejects duplicate contribution IDs',()=>expect(()=>diagnoseContributionCoverage([a,a])).toThrow());
  it('deduplicates effect labels',()=>expect(diagnoseContributionCoverage([{...a,effects:['day','day']},{...a,id:'b'}])[0].effects).toEqual(['day']));
});
