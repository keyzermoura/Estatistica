import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { initDb, setDatabaseForTests, run, flush, getPersistenceStatus, transaction, exportDatabase } from '../db';

const storage = vi.hoisted(() => ({
  get: vi.fn(), set: vi.fn(), del: vi.fn(),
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
