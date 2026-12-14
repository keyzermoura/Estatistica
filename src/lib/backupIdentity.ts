import type { Database } from 'sql.js';
import { LATEST_SCHEMA_VERSION } from './schema';

/** Structural compatibility check, not authentication or full schema qualification. */
export function assertBackupIdentity(db: Database): void {
  const required = ['methods','validations','measurements','schema_migrations'];
  const tables = new Set(db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0]?.values.map(r => String(r[0])) ?? []);
  if (required.some(name => !tables.has(name))) throw new Error('Arquivo não reconhecido como backup ValidaMétodo.');
  const versions = db.exec('SELECT version FROM schema_migrations ORDER BY version')[0]?.values.map(r => r[0]) ?? [];
  if (!versions.length || versions.some((v,i) => typeof v !== 'number' || !Number.isInteger(v) || v !== i+1 || v > LATEST_SCHEMA_VERSION)) {
    throw new Error('Versão de esquema do backup incompatível.');
  }
}
