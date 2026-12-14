import { describe,it,expect } from 'vitest';
import JSZip from 'jszip';
import { appendEvidenceFiles,verifyOfficialEvidence,REQUIRED_EVIDENCE_FILES } from '../evidenceManifest';
async function fixture(missing?:string,empty?:string){
 const zip=new JSZip();
 const folder=zip.folder('study')!;
 await appendEvidenceFiles(folder,REQUIRED_EVIDENCE_FILES.filter(n=>n!==missing).map(n=>[n,n===empty?'':'abc']),['Arquivos e hashes SHA-256:']);
 const reopened=await JSZip.loadAsync(await zip.generateAsync({type:'uint8array'}));
 return reopened.folder('study')!;
}
describe('A2 official evidence contract',()=>{
 it('accepts complete reopened folder',async()=>expect(verifyOfficialEvidence(await fixture())).resolves.toBeUndefined());
 it.each(REQUIRED_EVIDENCE_FILES)('rejects missing %s even with consistent manifest',async name=>expect(verifyOfficialEvidence(await fixture(name))).rejects.toThrow('Arquivo obrigatório'));
 it('rejects empty SQLite',async()=>expect(verifyOfficialEvidence(await fixture(undefined,'banco.sqlite'))).rejects.toThrow('Arquivo obrigatório'));
});
