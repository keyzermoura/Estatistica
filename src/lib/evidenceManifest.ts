import type JSZip from 'jszip';
import { sha256 } from './utils';
export async function appendEvidenceFiles(folder: JSZip, files: Array<[string, Uint8Array | string]>, manifestLines: string[]): Promise<void> {
  const snapshots = files.map(([name,content])=>({name,bytes:typeof content==='string'?new TextEncoder().encode(content):content.slice()}));
  for(const {name,bytes} of snapshots){
    folder.file(name,bytes);
    manifestLines.push(`${await sha256(bytes)}  ${name}`);
  }
  folder.file('MANIFESTO.txt',manifestLines.join('\r\n'));
}
