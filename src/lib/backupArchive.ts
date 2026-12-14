import JSZip from 'jszip';
import {createBackupPackage,verifyBackupPackage,type BackupManifest} from './backupManifest';

const MAX_ARCHIVE = 100*1024*1024;
const MAX_DATABASE = 100*1024*1024;
const MAX_MANIFEST = 64*1024;

interface BoundedZipStream {
 on(event:'data',callback:(chunk:Uint8Array)=>void): BoundedZipStream;
 on(event:'error',callback:(error:Error)=>void): BoundedZipStream;
 on(event:'end',callback:()=>void): BoundedZipStream;
 pause():void;
 resume():void;
}

function readBounded(file:JSZip.JSZipObject,limit:number):Promise<Uint8Array>{
 return new Promise((resolve,reject)=>{
  const chunks:Uint8Array[]=[];let size=0;let failed=false;
  const entry=file as JSZip.JSZipObject & {internalStream?:(type:'uint8array')=>BoundedZipStream};
  if(typeof entry.internalStream!=='function'){reject(new Error('Leitura limitada de ZIP indisponível.'));return;}
  const stream=entry.internalStream('uint8array');
  stream.on('data',(chunk:Uint8Array)=>{
   if(failed)return;
   size+=chunk.byteLength;
   if(size>limit){failed=true;stream.pause();chunks.length=0;reject(new Error('Limite de descompressão do backup excedido.'));return;}
   chunks.push(chunk);
  });
  stream.on('error',reject);
  stream.on('end',()=>{
   if(failed)return;
   const result=new Uint8Array(size);let offset=0;
   for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
   resolve(result);
  });
  stream.resume();
 });
}

export async function buildBackupArchive(bytes:Uint8Array,metadata:Pick<BackupManifest,'softwareVersion'|'schemaVersion'|'responsible'>):Promise<Uint8Array>{
 if(bytes.byteLength>MAX_DATABASE) throw new Error('Banco excede limite do backup.');
 const p=await createBackupPackage(bytes,metadata);
 const zip=new JSZip();
 zip.file('banco.sqlite',p.bytes);
 const manifest=JSON.stringify(p.manifest,null,2);
 if(new TextEncoder().encode(manifest).length>MAX_MANIFEST) throw new Error('Manifesto excede limite do backup.');
 zip.file('manifesto.json',manifest);
 const archive=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
 if(archive.length>MAX_ARCHIVE) throw new Error('ZIP excede limite do backup.');
 return archive;
}
export async function readBackupArchive(bytes:Uint8Array,supportedSchema:number):Promise<{bytes:Uint8Array;manifest:BackupManifest}>{
 if(bytes.byteLength>MAX_ARCHIVE) throw new Error('ZIP excede limite do backup.');
 // Do not eagerly inflate all entries for CRC; validate structure first and bound streamed output.
 const zip=await JSZip.loadAsync(bytes.slice());
 const names=Object.keys(zip.files).sort();
 if(names.length!==2 || names[0]!=='banco.sqlite' || names[1]!=='manifesto.json') throw new Error('Estrutura do backup inválida.');
 const bank=zip.file('banco.sqlite'),meta=zip.file('manifesto.json');
 if(!bank || !meta || bank.unsafeOriginalName!== 'banco.sqlite' || meta.unsafeOriginalName!=='manifesto.json') throw new Error('Arquivos do backup inválidos.');
 const manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBounded(meta,MAX_MANIFEST))) as BackupManifest;
 return {bytes:await verifyBackupPackage(await readBounded(bank,MAX_DATABASE),manifest,supportedSchema),manifest};
}
