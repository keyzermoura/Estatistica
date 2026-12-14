import {describe,it,expect} from 'vitest';
import JSZip from 'jszip';
import {buildBackupArchive,readBackupArchive} from '../backupArchive';
const metadata={softwareVersion:'1.0.0',schemaVersion:4,responsible:'Teste'};
describe('A4 — arquivo ZIP',()=>{
 it('A4-Z01 roundtrip',async()=>{
 const bytes=new Uint8Array([1,2,3]);
 const result=await readBackupArchive(await buildBackupArchive(bytes,metadata),4);
 expect(result.bytes).toEqual(bytes);expect(result.manifest.schemaVersion).toBe(4);
 });
 it('A4-Z02 rejeita arquivo adicional',async()=>{
 const zip=await JSZip.loadAsync(await buildBackupArchive(new Uint8Array([1]),metadata));
 zip.file('extra.txt','extra');
 await expect(readBackupArchive(await zip.generateAsync({type:'uint8array'}),4)).rejects.toThrow('Estrutura');
 });
 it('A4-Z03 rejeita banco adulterado mesmo com CRC recalculado',async()=>{
 const zip=await JSZip.loadAsync(await buildBackupArchive(new Uint8Array([1]),metadata));
 zip.file('banco.sqlite',new Uint8Array([2]));
 await expect(readBackupArchive(await zip.generateAsync({type:'uint8array'}),4)).rejects.toThrow('divergente');
 });
 it('A4-Z04 rejeita manifesto ausente',async()=>{
 const zip=new JSZip();zip.file('banco.sqlite',new Uint8Array([1]));
 await expect(readBackupArchive(await zip.generateAsync({type:'uint8array'}),4)).rejects.toThrow('Estrutura');
 });
});

it('A4-Z05 rejeita manifesto comprimido com expansão excessiva',async()=>{
 const zip=new JSZip();zip.file('banco.sqlite',new Uint8Array([1]));zip.file('manifesto.json',' '.repeat(65537));
 const bytes=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
 await expect(readBackupArchive(bytes,4)).rejects.toThrow('Limite de descompressão');
});
