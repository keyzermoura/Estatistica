import { createHash, webcrypto } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { analysisInputHashV2 } from '../analysisInputHash';

afterEach(() => vi.unstubAllGlobals());
describe('Analysis hash V2', () => {
  it('matches independent Node SHA-256 reference', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const expected = createHash('sha256').update('{"a":1,"b":2}').digest('hex');
    expect(await analysisInputHashV2({b:2,a:1})).toBe(expected);
    expect(await analysisInputHashV2({a:1,b:2})).toBe(expected);
  });
  it('detects changes in evidence and design', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const base = {hashVersion:2,design:{n:3},uncertainty:[{evidence:{studyId:'S1',studyDof:12}}]};
    const original = await analysisInputHashV2(base);
    expect(await analysisInputHashV2({...base,design:{n:4}})).not.toBe(original);
    expect(await analysisInputHashV2({...base,uncertainty:[{evidence:{studyId:'S1',studyDof:13}}]})).not.toBe(original);
  });
  it('preserves array order and handles shared references', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const shared = {x:1};
    expect(await analysisInputHashV2([shared,shared])).toBe(await analysisInputHashV2([{x:1},{x:1}]));
    expect(await analysisInputHashV2([1,2])).not.toBe(await analysisInputHashV2([2,1]));
  });
  it('rejects nonfinite numbers and circular input', async () => {
    vi.stubGlobal('crypto', webcrypto);
    for (const n of [NaN, Infinity, -Infinity]) await expect(analysisInputHashV2({n})).rejects.toThrow();
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    await expect(analysisInputHashV2(circular)).rejects.toThrow();
  });
  it('fails closed without SubtleCrypto', async () => {
    vi.stubGlobal('crypto', undefined);
    await expect(analysisInputHashV2({x:1})).rejects.toThrow('SHA-256');
  });
});
