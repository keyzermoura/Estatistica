import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { criticalDatabase } from '../criticalDatabase';
import { importDatabase, resetDatabase, exportRecoveryBackup } from '../db';
import { initializeSchema, getSchemaVersion } from '../schema';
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

describe('VM-INT-07 — recuperação de backups e isolamento do candidato', () => {
  beforeEach(() => {
    setDatabaseForTests(null);
    vi.resetAllMocks();
    storage.get.mockResolvedValue(undefined);
    storage.set.mockResolvedValue(undefined);
    storage.setMany.mockResolvedValue(undefined);
  });
  afterEach(() => setDatabaseForTests(null));

  it('preserva bytes originais e não publica migração V5 se a gravação atômica falhar; permite retry', async () => {
    const SQL = await initSqlJs();
    const legacy = new SQL.Database(new Uint8Array(readFileSync(resolve(process.cwd(),'src/lib/__tests__/fixtures/schema-v1.sqlite'))));
    let original: Uint8Array;
    try {
      initializeSchema(legacy);
      legacy.run('DELETE FROM schema_migrations WHERE version >= 6');
      legacy.run('ALTER TABLE uncertainty_items DROP COLUMN evidence_json');
      legacy.run('DROP TABLE resource_scenarios');
      original = legacy.export();
    } finally { legacy.close(); }

    const durable = new Map<string, Uint8Array>([['validametodo.sqlite.v1', original]]);
    storage.get.mockImplementation(async (key: string) => durable.get(key));
    storage.setMany.mockRejectedValueOnce(new Error('quota'));
    storage.setMany.mockImplementation(async (entries: Array<[string, Uint8Array]>) => {
      for (const [key, bytes] of entries) durable.set(key, bytes);
    });

    await expect(initDb()).rejects.toThrow('quota');
    expect(() => exportDatabase()).toThrow(/não inicializado/);
    expect(getPersistenceStatus()).toBe('error');
    expect(durable.get('validametodo.sqlite.v1')).toEqual(original);
    expect(durable.has('validametodo.sqlite.v1.pre-v7')).toBe(false);
    expect(storage.set).not.toHaveBeenCalled();

    const active = await initDb();
    try {
      expect(getSchemaVersion(active)).toBe(7);
      expect(await exportRecoveryBackup('migration')).toEqual(original);
      const saved = new SQL.Database(durable.get('validametodo.sqlite.v1')!);
      const before = new SQL.Database(original);
      try {
        expect(getSchemaVersion(before)).toBe(5);
        expect(getSchemaVersion(saved)).toBe(7);
        for (const table of ['measurements','reports','validation_versions','audit_logs','analyses','designs']) {
          expect(saved.exec('SELECT * FROM '+table+' ORDER BY rowid')).toEqual(before.exec('SELECT * FROM '+table+' ORDER BY rowid'));
        }
        expect(saved.exec('PRAGMA foreign_key_check')).toEqual([]);
      } finally { saved.close(); before.close(); }
      expect(getPersistenceStatus()).toBe('saved');
    } finally { active.close(); }
  });

  it('rejeita backup vazio ou SQLite alheio sem substituir o banco ativo', async () => {
    const active = await initDb();
    const SQL = await initSqlJs();
    const unrelated = new SQL.Database();
    try {
      unrelated.run('CREATE TABLE unrelated (value TEXT)');
      unrelated.run("INSERT INTO unrelated VALUES ('foreign')");
      const before = exportDatabase();
      const calls = storage.set.mock.calls.length;
      await expect(importDatabase(new Uint8Array())).rejects.toThrow(/backup vazio/i);
      await expect(importDatabase(unrelated.export())).rejects.toThrow(/incompatível/);
      expect(await initDb()).toBe(active);
      expect(exportDatabase()).toEqual(before);
      expect(storage.set.mock.calls.length).toBe(calls);
      expect(storage.setMany).not.toHaveBeenCalled();
    } finally { unrelated.close(); active.close(); }
  });

  it('não trata snapshot local de zero bytes como instalação nova', async () => {
    storage.get.mockResolvedValue(new Uint8Array());
    await expect(initDb()).rejects.toThrow(/Backup local vazio/);
    expect(storage.set).not.toHaveBeenCalled();
    expect(storage.setMany).not.toHaveBeenCalled();
    expect(() => exportDatabase()).toThrow(/não inicializado/);
  });

  it('bloqueia mutação, segunda importação, reset e inicialização até publicar o candidato', async () => {
    const active = await initDb();
    run('CREATE TABLE vm07_probe(value INTEGER)');
    run('INSERT INTO vm07_probe VALUES (1)');
    await flush();
    const SQL = await initSqlJs();
    const next = new SQL.Database(exportDatabase());
    next.run('UPDATE vm07_probe SET value=2');
    const bytes = next.export();
    next.close();

    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    storage.setMany.mockImplementationOnce(async () => gate);
    const operation = importDatabase(bytes);
    try {
      await vi.waitFor(() => expect(storage.setMany).toHaveBeenCalledTimes(1));
      expect(active.exec('SELECT value FROM vm07_probe')[0].values).toEqual([[1]]);
      expect(() => run('UPDATE vm07_probe SET value=3')).toThrow(/Importação em andamento/);
      expect(() => transaction(() => 1)).toThrow(/Importação em andamento/);
      await expect(importDatabase(bytes)).rejects.toThrow(/Importação em andamento/);
      await expect(resetDatabase()).rejects.toThrow(/Importação em andamento/);
      await expect(initDb()).rejects.toThrow(/Substituição do banco em andamento/);
    } finally {
      release();
      await operation;
    }
    const published = await initDb();
    try {
      expect(published.exec('SELECT value FROM vm07_probe')[0].values).toEqual([[2]]);
      expect(published.exec('PRAGMA foreign_keys')[0].values).toEqual([[1]]);
    } finally { published.close(); }
  });
});
