import { describe,it,expect } from 'vitest';
import {createBackupPackage,verifyBackupPackage} from '../backupManifest';
const metadata={softwareVersion:'1.0.0',schemaVersion:4,responsible:'Teste'};
describe('A4 — manifesto e integridade',()=>{
 it('A4-M01 referência SHA-256 abc',async()=>{
  const p=await createBackupPackage(new TextEncoder().encode('abc'),metadata);
  expect(p.manifest.sha256).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  expect(await verifyBackupPackage(p.bytes,p.manifest,4)).toEqual(p.bytes);
 });
 it('A4-M02 rejeita alteração de conteúdo',async()=>{
  const p=await createBackupPackage(new Uint8Array([1,2]),metadata);
  p.bytes[0]=3;
  await expect(verifyBackupPackage(p.bytes,p.manifest,4)).rejects.toThrow('divergente');
 });
 it('A4-M03 rejeita versão futura',async()=>{
  const p=await createBackupPackage(new Uint8Array([1]),{...metadata,schemaVersion:5});
  await expect(verifyBackupPackage(p.bytes,p.manifest,4)).rejects.toThrow('incompatível');
 });
 it('A4-M04 preserva snapshot durante geração',async()=>{
  const bytes=new Uint8Array([1,2]);
  const pending=createBackupPackage(bytes,metadata); bytes[0]=9;
  const p=await pending; expect(p.bytes[0]).toBe(1);
 });
 it('A4-M05 rejeita tamanho divergente',async()=>{
  const p=await createBackupPackage(new Uint8Array([1]),metadata);
  await expect(verifyBackupPackage(p.bytes,{...p.manifest,byteLength:2},4)).rejects.toThrow('inválido');
 });
});
