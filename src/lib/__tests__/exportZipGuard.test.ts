import { describe,it,expect } from 'vitest';
import { buildEvidenceZip } from '../export';
describe('A2 evidence ZIP snapshot guard',()=>{
 const args=[{} as Parameters<typeof buildEvidenceZip>[0],{} as Parameters<typeof buildEvidenceZip>[1],{} as Parameters<typeof buildEvidenceZip>[2]] as const;
 it('rejects missing snapshot',async()=>expect(buildEvidenceZip(...args)).rejects.toThrow('Snapshot SQLite confirmado'));
 it('rejects empty snapshot',async()=>expect(buildEvidenceZip(...args,new Uint8Array())).rejects.toThrow('Snapshot SQLite confirmado'));
});
