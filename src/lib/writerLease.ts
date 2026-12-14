/** Exclusive browser writer lease. Hold until explicit release or document destruction. */
export interface WriterLease { release(): Promise<void>; }
export async function acquireWriterLease(locks: LockManager | undefined): Promise<WriterLease> {
  if (!locks) throw new Error('Exclusividade de escrita indisponível neste navegador.');
  return new Promise<WriterLease>((resolve,reject)=>{
    let unlock!: () => void;
    const hold = new Promise<void>(r=>{unlock=r;});
    const completion = locks.request('validametodo.sqlite.v1.writer',{mode:'exclusive',ifAvailable:true},async lock=>{
      if (!lock) { reject(new Error('Outra aba possui a exclusividade de escrita.')); return; }
      resolve({release:async()=>{unlock();await completion;}});
      await hold;
    });
    void completion.catch(reject);
  });
}
