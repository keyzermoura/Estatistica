import { describe,it,expect } from 'vitest';
import { acquireWriterLease } from '../writerLease';
function manager(){
 let held=false;
 return {request:async (_name:string,_options:unknown,callback:(lock:unknown)=>Promise<void>)=>{
  if(held) return callback(null);
  held=true;
  try{await callback({name:'validametodo.sqlite.v1.writer'});}finally{held=false;}
 }} as unknown as LockManager;
}
describe('A3 exclusive writer lease',()=>{
 it('fails closed without Web Locks',async()=>expect(acquireWriterLease(undefined)).rejects.toThrow('indisponível'));
 it('rejects competing writer and permits acquisition after release',async()=>{
  const locks=manager(),first=await acquireWriterLease(locks);
  await expect(acquireWriterLease(locks)).rejects.toThrow('Outra aba');
  first.release();
  await Promise.resolve();
  const second=await acquireWriterLease(locks);
  second.release();
 });
});
