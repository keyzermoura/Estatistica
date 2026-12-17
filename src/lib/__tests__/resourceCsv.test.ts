import { describe, expect, it } from 'vitest';
import { resourceCsv } from '../resourceCsv';
describe('PE05 CSV', () => {
  it('uses BOM and CRLF and preserves zero and missing', () => {
    expect(resourceCsv([['zero',0],['missing',null],['undefined',undefined]])).toBe('\uFEFF"zero";"0"\r\n"missing";""\r\n"undefined";""');
  });
  it('preserves accents, delimiters and quotes', () => {
    expect(resourceCsv([['fonte','Medição; "A"']])).toBe('\uFEFF"fonte";"Medição; ""A"""');
  });
  it.each(['=1+1','+1','-1','@SUM(A1)','  =1','\ttext','\rtext','\ntext','＝1','＋1','＠x','－1'])('neutralizes %j', value => {
    expect(resourceCsv([['fonte',value]])).toBe('\uFEFF"fonte";"'+ "'" +value+'"');
  });
  it('does not change negative numeric values', () => {
    expect(resourceCsv([['n',-1]])).toBe('\uFEFF"n";"-1"');
  });
});
