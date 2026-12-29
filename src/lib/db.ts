/**
 * Persistência SQLite (sql.js/WASM) + IndexedDB.
 *
 * O banco vive inteiramente no navegador: um arquivo SQLite real é mantido em
 * memória, serializado e gravado em IndexedDB a cada alteração. A exportação
 * gera um `.sqlite` que pode ser aberto por qualquer ferramenta SQLite.
 */

import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { get, set, setMany } from 'idb-keyval';
import { assertExistingDatabase, initializeSchema, getSchemaVersion, LATEST_SCHEMA_VERSION } from './schema';
import { PersistenceController } from './persistenceController';
import { acquireWriterLease, type WriterLease } from './writerLease';

const STORAGE_KEY = 'validametodo.sqlite.v1';
const MIGRATION_BACKUP_KEY = STORAGE_KEY + '.pre-v7';
const IMPORT_BACKUP_KEY = STORAGE_KEY + '.pre-import';
let importing = false;
function serialize(d: Database): Uint8Array {
  if (txDepth !== 0) throw new Error('Exportação durante transação');
  try { return d.export(); } finally { d.run('PRAGMA foreign_keys = ON'); }
}
let SQL: SqlJsStatic | null = null;
let database: Database | null = null;
let initialization: Promise<Database> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let memoryOnly = false;
let newInstallation = false;

/** Diferencia primeira instalação de uma base existente intencionalmente vazia. */
export function isNewInstallation(): boolean { return newInstallation; }
let writerLease: WriterLease | null = null;

// O SQLite em memória é um snapshot integral. Duas abas com escrita
// simultânea podem gravar versões divergentes, mesmo com transações locais.
function requiresWriterLease(): boolean {
  return typeof window !== 'undefined' && !memoryOnly;
}

async function acquireLocalWriter(): Promise<boolean> {
  if (!requiresWriterLease() || writerLease) return false;
  writerLease = await acquireWriterLease(navigator.locks);
  return true;
}

async function releaseLocalWriter(): Promise<void> {
  const lease = writerLease;
  writerLease = null;
  if (lease) await lease.release();
}

function assertLocalWriter(): void {
  if (requiresWriterLease() && !writerLease) {
    throw new Error('Banco local sem exclusividade de escrita.');
  }
}

let controller = newController();
function newController(): PersistenceController {
  return new PersistenceController(async () => {
    assertLocalWriter();
    await set(STORAGE_KEY, serialize(db()));
  });
}
let txDepth = 0;
let mutationGuard: () => void = () => {};
export function setMutationGuard(guard: () => void): void { mutationGuard = guard; }
function assertMutationAllowed(): void {
  if (importing) throw new Error('Importação em andamento');
  if (database) assertLocalWriter();
  mutationGuard();
}
let lifecycleRegistered = false;
const listeners = new Set<() => void>();

/** Estado observável da gravação do banco local no IndexedDB. */
export type PersistenceStatus = 'idle' | 'saving' | 'saved' | 'error' | 'memory_only';
let persistenceStatus: PersistenceStatus = 'idle';
const persistenceListeners = new Set<(status: PersistenceStatus) => void>();

function setPersistenceStatus(next: PersistenceStatus): void {
  if (persistenceStatus === next) return;
  persistenceStatus = next;
  for (const listener of persistenceListeners) listener(next);
}

export function getPersistenceStatus(): PersistenceStatus {
  return persistenceStatus;
}

export function onPersistenceStatusChange(
  listener: (status: PersistenceStatus) => void,
): () => void {
  persistenceListeners.add(listener);
  return () => persistenceListeners.delete(listener);
}

/** Estado da permissão de armazenamento persistente do navegador (StorageManager API). */
export type StoragePersistenceState = 'persisted' | 'not_persisted' | 'unsupported';

/**
 * Consulta se o armazenamento local possui permissão de persistência (evita evicção automática).
 */
export async function getStoragePersistenceState(): Promise<StoragePersistenceState> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return 'unsupported';
  }
  try {
    const isPersisted = await navigator.storage.persisted();
    return isPersisted ? 'persisted' : 'not_persisted';
  } catch {
    return 'unsupported';
  }
}

/**
 * Solicita ao navegador a permissão de persistência durável dos dados locais.
 */
export async function requestStoragePersistence(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persist !== 'function'
  ) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

function registerLifecycleFlush(): void {
  if (typeof window === 'undefined' || lifecycleRegistered) return;
  lifecycleRegistered = true;
  window.addEventListener('pagehide', () => {
    if (controller.dirty && database) void flush().catch(console.error);
  });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && controller.dirty && database) void flush().catch(console.error);
    });
  }
}

export function setDatabaseForTests(next: Database | null): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  database = next;
  newInstallation = false;
  controller = newController();
  memoryOnly = next !== null;
  txDepth = 0;
  setPersistenceStatus(memoryOnly ? 'memory_only' : 'idle');
}

export function initDb(): Promise<Database> {
  if (importing) return Promise.reject(new Error('Substituição do banco em andamento'));
  if (initialization) return initialization;
  if (database) return Promise.resolve(database);
  initialization = initializeDatabase().finally(() => { initialization = null; });
  return initialization;
}

async function initializeDatabase(): Promise<Database> {
  setPersistenceStatus('saving');
  let candidate: Database | null = null;
  let acquired = false;
  try {
    // Adquirir antes de consultar o IndexedDB; não carregar snapshot antigo
    // enquanto outra aba mantém direito de gravar.
    acquired = await acquireLocalWriter();
    if (!SQL) SQL = await initSqlJs({ locateFile: () => wasmUrl });
    const persisted = await get<Uint8Array>(STORAGE_KEY);
    if (persisted !== undefined && !persisted.byteLength) throw new Error('Backup local vazio; recuperação necessária');
    candidate = persisted ? new SQL.Database(persisted) : new SQL.Database();
    candidate.run('PRAGMA foreign_keys = ON');
    if (persisted) assertExistingDatabase(candidate);
    const previousVersion = getSchemaVersion(candidate);
    initializeSchema(candidate);
    // Não publicar a instância até confirmar a gravação do schema.
    if (persisted?.byteLength && previousVersion < LATEST_SCHEMA_VERSION) {
      await setMany([[MIGRATION_BACKUP_KEY, persisted], [STORAGE_KEY, serialize(candidate)]]);
    } else {
      await set(STORAGE_KEY, serialize(candidate));
    }
    database = candidate;
    newInstallation = persisted === undefined;
    candidate = null;
    controller = newController();
    setPersistenceStatus('saved');
    registerLifecycleFlush();
    void requestStoragePersistence();
    return database;
  } catch (error) {
    candidate?.close();
    if (acquired) await releaseLocalWriter();
    setPersistenceStatus('error');
    throw error;
  }
}

function db(): Database {
  if (!database) throw new Error('Banco não inicializado. Chame initDb() antes.');
  return database;
}

export function markDirty() {
  if (txDepth > 0) return;
  controller.mark();
  if (memoryOnly) return;
  setPersistenceStatus('saving');
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void persist().catch(console.error);
  }, 200);
}

export async function persist(): Promise<void> {
  if (!database || memoryOnly || !controller.dirty) return;
  setPersistenceStatus('saving');
  try {
    await controller.flush();
    setPersistenceStatus(controller.dirty ? 'saving' : 'saved');
  } catch (error) {
    setPersistenceStatus('error');
    throw error;
  }
}

export async function flush(): Promise<void> {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  await persist();
}

export function exportDatabase(): Uint8Array {
  return serialize(db());
}

export async function importDatabase(bytes: Uint8Array): Promise<void> {
  assertMutationAllowed();
  if (initialization) throw new Error('Inicialização em andamento');
  if (txDepth !== 0) throw new Error('Importação durante transação');
  importing = true;
  let next: Database | null = null;
  let acquired = false;
  try {
    acquired = await acquireLocalWriter();
    if (!SQL) SQL = await initSqlJs({ locateFile: () => wasmUrl });
    if (!bytes.byteLength) throw new Error('Arquivo de backup vazio');
    next = new SQL.Database(bytes);
    next.run('PRAGMA foreign_keys = ON');
    assertExistingDatabase(next);
    initializeSchema(next);
    const serialized = serialize(next);
    const check = new SQL.Database(serialized);
    try { initializeSchema(check); } finally { check.close(); }
    await flush();
    const previous = database;
    if (!memoryOnly) {
      setPersistenceStatus('saving');
      const backup = (previous ? serialize(previous) : undefined) ?? await get<Uint8Array>(STORAGE_KEY);
      if (backup !== undefined) {
        await setMany([[IMPORT_BACKUP_KEY, backup], [STORAGE_KEY, serialized]]);
      } else {
        await set(STORAGE_KEY, serialized);
      }
    }
    database = next;
    newInstallation = false;
    next = null;
    controller = newController();
    txDepth = 0;
    previous?.close();
    setPersistenceStatus(memoryOnly ? 'memory_only' : 'saved');
  } catch (error) {
    next?.close();
    if (acquired) await releaseLocalWriter();
    setPersistenceStatus(memoryOnly ? 'memory_only' : 'error');
    throw error;
  } finally {
    importing = false;
  }
  listeners.forEach(listener => listener());
}

/** Leitura bruta, sem abrir o SQLite ou adquirir direito de escrita. */
export async function exportStoredSnapshot(kind: 'current' | 'migration' | 'import'): Promise<Uint8Array | undefined> {
  const key = kind === 'current' ? STORAGE_KEY : kind === 'migration' ? MIGRATION_BACKUP_KEY : IMPORT_BACKUP_KEY;
  const value = await get<unknown>(key);
  if (value === undefined) return undefined;
  if (!(value instanceof Uint8Array)) throw new Error('A cópia local não contém bytes SQLite exportáveis.');
  return value;
}

export async function exportRecoveryBackup(kind: 'migration' | 'import'): Promise<Uint8Array | undefined> {
  return exportStoredSnapshot(kind);
}

export async function resetDatabase(): Promise<void> {
  assertMutationAllowed();
  if (initialization || txDepth !== 0) throw new Error('Banco ocupado');
  // Preparação síncrona após carregar o motor; importDatabase faz a troca
  // somente depois de validar e persistir o candidato e o backup.
  if (!SQL) throw new Error('Banco não inicializado');
  const empty = new SQL.Database();
  try {
    initializeSchema(empty);
    await importDatabase(serialize(empty));
  } finally { empty.close(); }
}

export function onDatabaseChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function rows<T = Record<string, unknown>>(
  sql: string,
  params: Array<string | number | null | Uint8Array> = [],
): T[] {
  const stmt = db().prepare(sql);
  try {
    stmt.bind(params as never);
    const out: T[] = [];
    while (stmt.step()) out.push(stmt.getAsObject() as T);
    return out;
  } finally {
    stmt.free();
  }
}

export function row<T = Record<string, unknown>>(
  sql: string,
  params: Array<string | number | null | Uint8Array> = [],
): T | null {
  const result = rows<T>(sql, params);
  return result.length ? result[0] : null;
}

export function run(
  sql: string,
  params: Array<string | number | null | Uint8Array> = [],
): void {
  assertMutationAllowed();
  db().run(sql, params as never);
  markDirty();
}

export function transaction<T>(fn: () => T): T {
  assertMutationAllowed();
  const d = db();
  if (txDepth > 0) {
    const sp = `sp_${txDepth + 1}`;
    d.run(`SAVEPOINT ${sp}`);
    txDepth += 1;
    try {
      const result = fn();
      txDepth -= 1;
      d.run(`RELEASE SAVEPOINT ${sp}`);
      return result;
    } catch (error) {
      txDepth -= 1;
      d.run(`ROLLBACK TO SAVEPOINT ${sp}`);
      d.run(`RELEASE SAVEPOINT ${sp}`);
      throw error;
    }
  }
  d.run('BEGIN');
  txDepth = 1;
  try {
    const result = fn();
    txDepth = 0;
    d.run('COMMIT');
    markDirty();
    return result;
  } catch (error) {
    txDepth = 0;
    d.run('ROLLBACK');
    throw error;
  }
}

export function lastInsertId(): number {
  const result = row<{ id: number }>('SELECT last_insert_rowid() AS id');
  return result?.id ?? 0;
}
