import { criticalDatabase } from '../criticalDatabase';
import { importDatabase, resetDatabase } from '../db';
import { CriticalOperations } from '../criticalOperations';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { initDb, setDatabaseForTests, run, flush, getPersistenceStatus, transaction, exportDatabase } from '../db';

const storage = vi.hoisted(() => ({
  get: vi.fn(), set: vi.fn(), del: vi.fn(), setMany: vi.fn(),
}));
vi.mock('idb-keyval', () => storage);
vi.mock('sql.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('sql.js')>();
  return { ...actual, default: () => actual.default() };
});

describe('A.1 — integração SQLite com adaptador de armazenamento simulado', () => {
  beforeEach(() => {
    setDatabaseForTests(null);
    vi.resetAllMocks();
    storage.get.mockResolvedValue(undefined);
    storage.set.mockResolvedValue(undefined);
  });
  afterEach(() => setDatabaseForTests(null));

  it('compartilha inicialização concorrente', async () => {
    const [a,b] = await Promise.all([initDb(), initDb()]);
    expect(a).toBe(b);
    expect(storage.get).toHaveBeenCalledTimes(1);
    expect(storage.set).toHaveBeenCalledTimes(1);
    expect(getPersistenceStatus()).toBe('saved');
    a.close();
  });

  it('não publica banco quando gravação inicial falha e permite retry', async () => {
    storage.set.mockRejectedValueOnce(new Error('quota'));
    await expect(initDb()).rejects.toThrow('quota');
    expect(getPersistenceStatus()).toBe('error');
    const db = await initDb();
    expect(storage.get).toHaveBeenCalledTimes(2);
    expect(getPersistenceStatus()).toBe('saved');
    db.close();
  });

  it('rejeita arquivo inválido sem sobrescrever e permite retry', async () => {
    storage.get.mockResolvedValueOnce(new Uint8Array(512).fill(255));
    await expect(initDb()).rejects.toThrow();
    expect(storage.set).not.toHaveBeenCalled();
    const db = await initDb();
    db.close();
  });

  it('confere snapshot SQLite e rollback', async () => {
    const db = await initDb();
    run('CREATE TABLE a1_probe (value INTEGER)');
    run('INSERT INTO a1_probe VALUES (1)');
    await flush();
    const count = storage.set.mock.calls.length;
    expect(() => transaction(() => {
      run('INSERT INTO a1_probe VALUES (2)');
      throw new Error('rollback');
    })).toThrow('rollback');
    await flush();
    expect(storage.set).toHaveBeenCalledTimes(count);
    const SQL = await initSqlJs();
    const snapshot = new SQL.Database(storage.set.mock.calls[count-1][1] as Uint8Array);
    expect(snapshot.exec('SELECT value FROM a1_probe')[0].values).toEqual([[1]]);
    snapshot.close();
    db.close();
  });

  it('modo memória não grava nem confirma persistência', async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    setDatabaseForTests(db);
    run('CREATE TABLE a1_probe (value INTEGER)');
    await flush();
    expect(storage.set).not.toHaveBeenCalled();
    expect(getPersistenceStatus()).toBe('memory_only');
    db.close();
  });
});

describe('A.1 — integridade referencial após serialização', () => {
  beforeEach(() => {
    setDatabaseForTests(null);
    vi.resetAllMocks();
    storage.get.mockResolvedValue(undefined);
    storage.set.mockResolvedValue(undefined);
  });
  afterEach(() => setDatabaseForTests(null));
  for (const [id, mode] of [['01','init'],['02','flush'],['03','export'],['04','orphan'],['05','repeat']] as const) {
    it('A1-FK-' + id + ': ' + mode, async () => {
      const db = await initDb();
      try {
        if (mode !== 'init') {
          run('CREATE TABLE a1_parent (id INTEGER PRIMARY KEY)');
          run('CREATE TABLE a1_child (parent_id INTEGER REFERENCES a1_parent(id))');
          if (mode === 'flush' || mode === 'orphan') await flush();
          if (mode === 'export') exportDatabase();
          if (mode === 'repeat') {
            for (let i=1;i<=3;i++) {
              run('INSERT INTO a1_parent VALUES (?)',[i]);
              await flush();
              exportDatabase();
              expect(db.exec('PRAGMA foreign_keys')[0].values).toEqual([[1]]);
            }
          }
          if (mode === 'orphan') expect(() => run('INSERT INTO a1_child VALUES (999)')).toThrow(/FOREIGN KEY/i);
        }
        expect(db.exec('PRAGMA foreign_keys')[0].values).toEqual([[1]]);
      } finally { db.close(); }
    });
  }
});

 describe('A.2 — integração transacional real', () => {
  beforeEach(() => {
    setDatabaseForTests(null);
    vi.resetAllMocks();
    storage.get.mockResolvedValue(undefined);
    storage.set.mockResolvedValue(undefined);
  });
  afterEach(() => setDatabaseForTests(null));
  it('A2-DB-01 rollback preserva conjunto anterior e snapshot', async () => {
    const db = await initDb();
    try {
      run('CREATE TABLE a2_probe (value INTEGER)');
      run('INSERT INTO a2_probe VALUES (1)');
      await flush();
      const count = storage.set.mock.calls.length;
      const critical = new CriticalOperations({flush,status:getPersistenceStatus,transaction});
      await expect(critical.execute(() => {
        run('DELETE FROM a2_probe');
        run('INSERT INTO a2_probe VALUES (2)');
        throw new Error('falha intermediária');
      })).rejects.toThrow('falha intermediária');
      expect(db.exec('SELECT value FROM a2_probe')[0].values).toEqual([[1]]);
      await flush();
      expect(storage.set).toHaveBeenCalledTimes(count);
      expect(critical.state).toBe('idle');
    } finally { db.close(); }
  });
  it('A2-DB-02 recuperação persiste sem repetir mutação', async () => {
    const db = await initDb();
    try {
      run('CREATE TABLE a2_probe (value INTEGER)');
      await flush();
      const critical = new CriticalOperations({flush,status:getPersistenceStatus,transaction});
      storage.set.mockRejectedValueOnce(new Error('quota'));
      await expect(critical.execute(() => run('INSERT INTO a2_probe VALUES (1)'))).rejects.toThrow('persistência pendente');
      expect(critical.state).toBe('pending');
      await critical.recover();
      const SQL = await initSqlJs();
      const snapshot = new SQL.Database(storage.set.mock.calls.at(-1)![1] as Uint8Array);
      try { expect(snapshot.exec('SELECT value FROM a2_probe')[0].values).toEqual([[1]]); }
      finally { snapshot.close(); }
    } finally { db.close(); }
  });
});

describe('A.2 — guarda compartilhada de mutações', () => {
  beforeEach(() => {
    setDatabaseForTests(null);
    vi.resetAllMocks();
    storage.get.mockResolvedValue(undefined);
    storage.set.mockResolvedValue(undefined);
  });
  afterEach(async () => {
    if (criticalDatabase.state === 'pending') {
      storage.set.mockResolvedValue(undefined);
      await criticalDatabase.recover();
    }
    setDatabaseForTests(null);
  });
  it('A2-DB-03 bloqueia mutações externas durante execução', async () => {
    await initDb();
    run('CREATE TABLE a2_guard (value INTEGER)');
    await flush();
    const operation = criticalDatabase.execute(() => run('INSERT INTO a2_guard VALUES (1)'));
    expect(() => run('INSERT INTO a2_guard VALUES (2)')).toThrow('bloqueadas');
    expect(() => transaction(() => 1)).toThrow('bloqueadas');
    await operation;
  });
  async function pending() {
    await initDb();
    run('CREATE TABLE a2_guard (value INTEGER)');
    await flush();
    storage.set.mockRejectedValueOnce(new Error('quota'));
    await expect(criticalDatabase.execute(() => run('INSERT INTO a2_guard VALUES (1)'))).rejects.toThrow('persistência pendente');
  }
  it('A2-DB-04 bloqueia mutações durante pendência', async () => {
    await pending();
    expect(() => run('INSERT INTO a2_guard VALUES (2)')).toThrow('bloqueadas');
    expect(() => transaction(() => 1)).toThrow('bloqueadas');
  });
  it('A2-DB-05 bloqueia restauração durante pendência', async () => {
    await pending();
    await expect(importDatabase(exportDatabase())).rejects.toThrow('bloqueadas');
  });
  it('A2-DB-06 bloqueia reset durante pendência', async () => {
    await pending();
    await expect(resetDatabase()).rejects.toThrow('bloqueadas');
    expect(storage.del).not.toHaveBeenCalled();
  });
  it('A2-DB-07 libera mutações após recuperação', async () => {
    await pending();
    await criticalDatabase.recover();
    run('INSERT INTO a2_guard VALUES (2)');
    await flush();
    const SQL = await initSqlJs();
    const snapshot = new SQL.Database(storage.set.mock.calls.at(-1)![1] as Uint8Array);
    try { expect(snapshot.exec('SELECT value FROM a2_guard ORDER BY value')[0].values).toEqual([[1],[2]]); }
    finally { snapshot.close(); }
  });
  it('A2-DB-08 mantém bloqueio após nova falha de recuperação', async () => {
    await pending();
    storage.set.mockRejectedValueOnce(new Error('quota'));
    await expect(criticalDatabase.recover()).rejects.toThrow('quota');
    expect(criticalDatabase.state).toBe('pending');
    expect(() => run('INSERT INTO a2_guard VALUES (2)')).toThrow('bloqueadas');
    await criticalDatabase.recover();
  });
});

describe('V7 — staged import and recovery', () => {
  beforeEach(() => {
    setDatabaseForTests(null);
    vi.resetAllMocks();
    storage.get.mockResolvedValue(undefined);
    storage.set.mockResolvedValue(undefined);
    storage.setMany.mockResolvedValue(undefined);
  });
  afterEach(() => setDatabaseForTests(null));

  async function candidate() {
    const SQL = await initSqlJs();
    const db = new SQL.Database(exportDatabase());
    db.run('UPDATE v7_probe SET value=2');
    const bytes = db.export();
    db.close();
    return bytes;
  }

  it('preserves active database when atomic write fails', async () => {
    const active = await initDb();
    run('CREATE TABLE v7_probe(value INTEGER)');
    run('INSERT INTO v7_probe VALUES (1)');
    await flush();
    const bytes = await candidate();
    storage.setMany.mockRejectedValueOnce(new Error('quota'));
    await expect(importDatabase(bytes)).rejects.toThrow('quota');
    expect(await initDb()).toBe(active);
    expect(active.exec('SELECT value FROM v7_probe')[0].values).toEqual([[1]]);
    expect(getPersistenceStatus()).toBe('error');
    active.close();
  });

  it('publishes candidate after backup and persistence', async () => {
    await initDb();
    run('CREATE TABLE v7_probe(value INTEGER)');
    run('INSERT INTO v7_probe VALUES (1)');
    await flush();
    await importDatabase(await candidate());
    const active = await initDb();
    expect(active.exec('SELECT value FROM v7_probe')[0].values).toEqual([[2]]);
    const entries = storage.setMany.mock.calls.at(-1)![0];
    const SQL = await initSqlJs();
    const backup = new SQL.Database(entries[0][1]);
    expect(backup.exec('SELECT value FROM v7_probe')[0].values).toEqual([[1]]);
    expect(entries[0][0]).toContain('.pre-import');
    expect(getPersistenceStatus()).toBe('saved');
    backup.close(); active.close();
  });

  it('rejects invalid candidate without writing replacement', async () => {
    const active = await initDb();
    await expect(importDatabase(new Uint8Array(512).fill(255))).rejects.toThrow();
    expect(await initDb()).toBe(active);
    expect(storage.setMany).not.toHaveBeenCalled();
    active.close();
  });
});
