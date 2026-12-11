import { describe, expect, it } from 'vitest';
import { PersistenceController } from '../persistenceController';

describe('PersistenceController — A.1', () => {
  it('confirma somente após gravação', async () => {
    const c = new PersistenceController(async () => {});
    c.mark();
    expect(c.persistedRevision).toBe(0);
    await c.flush();
    expect(c.persistedRevision).toBe(1);
    expect(c.dirty).toBe(false);
  });
  it('serializa chamadas concorrentes e preserva alteração durante gravação', async () => {
    let release!: () => void;
    let writes = 0;
    const c = new PersistenceController(async () => {
      writes++;
      if (writes === 1) await new Promise<void>(resolve => { release = resolve; });
    });
    c.mark();
    const first = c.flush();
    await Promise.resolve();
    c.mark();
    const second = c.flush();
    expect(writes).toBe(1);
    release();
    await Promise.all([first, second]);
    expect(writes).toBe(2);
    expect(c.persistedRevision).toBe(2);
  });
  it('propaga falha e permite nova tentativa sem perder revisão', async () => {
    let fail = true;
    const c = new PersistenceController(async () => {
      if (fail) throw new Error('quota');
    });
    c.mark();
    await expect(c.flush()).rejects.toThrow('quota');
    expect(c.dirty).toBe(true);
    expect(c.persistedRevision).toBe(0);
    fail = false;
    await c.flush();
    expect(c.dirty).toBe(false);
  });
});
