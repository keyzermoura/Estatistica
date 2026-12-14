import { describe, it, expect } from 'vitest';
import initSqlJs from 'sql.js';
import { initializeSchema, LATEST_SCHEMA_VERSION } from '../schema';
import { assertBackupIdentity } from '../backupIdentity';

describe('A4 — identidade estrutural de backup', () => {
  it('A4-ID-01 aceita esquema atual', async () => {
    const SQL=await initSqlJs(); const db=new SQL.Database();
    try { initializeSchema(db); expect(()=>assertBackupIdentity(db)).not.toThrow(); } finally { db.close(); }
  });
  it('A4-ID-02 rejeita SQLite alheio', async () => {
    const SQL=await initSqlJs(); const db=new SQL.Database();
    try { db.run('CREATE TABLE unrelated (id INTEGER)'); expect(()=>assertBackupIdentity(db)).toThrow('não reconhecido'); } finally { db.close(); }
  });
  it('A4-ID-03 rejeita versão futura', async () => {
    const SQL=await initSqlJs(); const db=new SQL.Database();
    try { initializeSchema(db); db.run('INSERT INTO schema_migrations (version,applied_at,description) VALUES (?,?,?)',[LATEST_SCHEMA_VERSION+1,'2026-12-14','future']); expect(()=>assertBackupIdentity(db)).toThrow('incompatível'); } finally { db.close(); }
  });
  it('A4-ID-04 rejeita histórico incompleto', async () => {
    const SQL=await initSqlJs(); const db=new SQL.Database();
    try { initializeSchema(db); db.run('DELETE FROM schema_migrations WHERE version=2'); expect(()=>assertBackupIdentity(db)).toThrow('incompatível'); } finally { db.close(); }
  });
});
