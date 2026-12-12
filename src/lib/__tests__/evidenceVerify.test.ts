import { describe,it,expect } from 'vitest';
import JSZip from 'jszip';
import { appendEvidenceFiles,verifyEvidenceFiles } from '../evidenceManifest';
async function fixture(){
 const zip=new JSZip();
 await appendEvidenceFiles(zip,[['dados.csv','abc']],['Arquivos e hashes SHA-256:']);
 return JSZip.loadAsync(await zip.generateAsync({type:'uint8array'}));
}
describe('A2 evidence verification',()=>{
 it('accepts intact archive',async()=>expect(verifyEvidenceFiles(await fixture())).resolves.toBeUndefined());
 it('rejects changed file',async()=>{const z=await fixture();z.file('dados.csv','changed');await expect(verifyEvidenceFiles(z)).rejects.toThrow('alterado');});
 it('rejects missing file',async()=>{const z=await fixture();z.remove('dados.csv');await expect(verifyEvidenceFiles(z)).rejects.toThrow('ausente');});
 it('rejects undeclared file',async()=>{const z=await fixture();z.file('extra.txt','x');await expect(verifyEvidenceFiles(z)).rejects.toThrow('não declarado');});
 it('rejects missing manifest',async()=>{const z=await fixture();z.remove('MANIFESTO.txt');await expect(verifyEvidenceFiles(z)).rejects.toThrow('Manifesto ausente');});
});
