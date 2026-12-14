import { describe,it,expect } from 'vitest';
import JSZip from 'jszip';
import { appendEvidenceFiles } from '../evidenceManifest';
describe('A2 evidence manifest',()=>{
 it('hashes actual UTF-8 and binary bytes in reopened archive',async()=>{
  const zip=new JSZip();
  await appendEvidenceFiles(zip,[['text.txt','abc'],['binary.dat',new Uint8Array([97,98,99])]],[]);
  const reopened=await JSZip.loadAsync(await zip.generateAsync({type:'uint8array'}));
  const digest='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  expect(await reopened.file('MANIFESTO.txt')!.async('string')).toBe(digest+'  text.txt\r\n'+digest+'  binary.dat');
  expect(await reopened.file('text.txt')!.async('string')).toBe('abc');
  expect(Array.from(await reopened.file('binary.dat')!.async('uint8array'))).toEqual([97,98,99]);
 });
 it('copies binary input before asynchronous hashing',async()=>{
  const zip=new JSZip(),input=new Uint8Array([97,98,99]);
  const pending=appendEvidenceFiles(zip,[['data',input]],[]);
  input.fill(0);
  await pending;
  const reopened=await JSZip.loadAsync(await zip.generateAsync({type:'uint8array'}));
  expect(Array.from(await reopened.file('data')!.async('uint8array'))).toEqual([97,98,99]);
 });
});
