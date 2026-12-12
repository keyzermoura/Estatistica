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

/** Verify the manifest against the files in a dedicated evidence folder.
 * Integrity only: a rewritten manifest is not authenticated.
 */
export async function verifyEvidenceFiles(folder: JSZip): Promise<void> {
  const manifest = folder.file('MANIFESTO.txt');
  if (!manifest) throw new Error('Manifesto ausente.');
  const lines = (await manifest.async('string')).split(/\r?\n/);
  const marker = lines.indexOf('Arquivos e hashes SHA-256:');
  if (marker < 0) throw new Error('Seção de hashes ausente.');
  const declared = new Set<string>();
  for (const line of lines.slice(marker + 1)) {
    if (!line.trim()) continue;
    const match = /^([a-f0-9]{64})  ([^/\\]+)$/.exec(line);
    if (!match || match[2] === 'MANIFESTO.txt' || declared.has(match[2])) throw new Error('Entrada de manifesto inválida.');
    const [,digest,name] = match;
    declared.add(name);
    const file = folder.file(name);
    if (!file || await sha256(await file.async('uint8array')) !== digest) throw new Error('Arquivo ausente ou alterado: ' + name);
  }
  if (!declared.size) throw new Error('Manifesto vazio.');
  folder.forEach((name,file)=>{
    if (!file.dir && name !== 'MANIFESTO.txt' && !declared.has(name)) throw new Error('Arquivo não declarado: ' + name);
  });
}

export const REQUIRED_EVIDENCE_FILES = ['dados.csv','metodo.json','resultados.json','relatorio.docx','relatorio.pdf','banco.sqlite'] as const;
export async function verifyOfficialEvidence(folder: JSZip): Promise<void> {
  await verifyEvidenceFiles(folder);
  for (const name of REQUIRED_EVIDENCE_FILES) {
    const file = folder.file(name);
    if (!file || !(await file.async('uint8array')).byteLength) throw new Error('Arquivo obrigatório ausente ou vazio: ' + name);
  }
}
