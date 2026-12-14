import JSZip from 'jszip';
import {createBackupPackage,verifyBackupPackage,type BackupManifest} from './backupManifest';

export async function buildBackupArchive(bytes:Uint8Array,metadata:Pick<BackupManifest,'softwareVersion'|'schemaVersion'|'responsible'>):Promise<Uint8Array>{
 const p=await createBackupPackage(bytes,metadata);
 const zip=new JSZip();
 zip.file('banco.sqlite',p.bytes);
 zip.file('manifesto.json',JSON.stringify(p.manifest,null,2));
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}
export async function readBackupArchive(bytes:Uint8Array,supportedSchema:number):Promise<{bytes:Uint8Array;manifest:BackupManifest}>{
 const zip=await JSZip.loadAsync(bytes.slice(),{checkCRC32:true});
 const names=Object.keys(zip.files).sort();
 if(names.length!==2 || names[0]!=='banco.sqlite' || names[1]!=='manifesto.json') throw new Error('Estrutura do backup inválida.');
 const bank=zip.file('banco.sqlite'),meta=zip.file('manifesto.json');
 if(!bank || !meta || bank.unsafeOriginalName!== 'banco.sqlite' || meta.unsafeOriginalName!=='manifesto.json') throw new Error('Arquivos do backup inválidos.');
 const manifest=JSON.parse(await meta.async('string')) as BackupManifest;
 return {bytes:await verifyBackupPackage(await bank.async('uint8array'),manifest,supportedSchema),manifest};
}
