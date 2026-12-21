import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import initSqlJs, { type Database } from 'sql.js';
import {
  applyMigrations,
  getSchemaVersion,
  initializeSchema,
  LATEST_SCHEMA_VERSION,
  tableColumns,
} from '../schema';

/**
 * Migração a partir de um `.sqlite` real da versão anterior (schema v1).
 *
 * O fixture `fixtures/schema-v1.sqlite` foi gerado com `fixtures/schema-v1.sql`
 * (sqlite3/Python) e contém métodos, validações, versões, relatório, auditoria
 * e medições. O teste compara os dados antigos coluna a coluna antes/depois.
 */

const METHOD_V1_COLUMNS = [
  'id',
  'code',
  'name',
  'type',
  'unit',
  'range_min',
  'range_max',
  'equipment',
  'reference_norm',
  'validation_type',
  'description',
  'criteria_json',
  'created_at',
  'updated_at',
];

const MEASUREMENT_V1_COLUMNS = [
  'id',
  'validation_id',
  'run_order',
  'level',
  'analyst',
  'day',
  'equipment',
  'lot',
  'sample',
  'replicate',
  'value',
  'reference_value',
  'text_value',
  'notes',
];

const AUDIT_LOG_V1_COLUMNS = [
  'id',
  'validation_id',
  'entity',
  'action',
  'actor',
  'before_json',
  'after_json',
  'reason',
  'timestamp',
];

const LEGACY_TABLES = [
  'validations',
  'validation_parameters',
  'designs',
  'analyses',
  'uncertainty_items',
  'reports',
  'validation_versions',
  'settings',
];

function query(db: Database, sql: string): Array<Record<string, unknown>> {
  const result = db.exec(sql);
  if (!result[0]) return [];
  const { columns, values } = result[0];
  return values.map((row) =>
    Object.fromEntries(columns.map((column, index) => [column, row[index]])),
  );
}

function snapshotLegacy(db: Database) {
  const snapshot: Record<string, Array<Record<string, unknown>>> = {
    methods: query(
      db,
      `SELECT ${METHOD_V1_COLUMNS.join(', ')} FROM methods ORDER BY id`,
    ),
    measurements: query(
      db,
      `SELECT ${MEASUREMENT_V1_COLUMNS.join(', ')} FROM measurements ORDER BY id`,
    ),
    audit_logs: query(
      db,
      `SELECT ${AUDIT_LOG_V1_COLUMNS.join(', ')} FROM audit_logs ORDER BY rowid`,
    ),
  };
  for (const table of LEGACY_TABLES) {
    snapshot[table] = query(db, `SELECT * FROM ${table} ORDER BY rowid`).map(row => { if (table === 'uncertainty_items') delete row.evidence_json; return row; });
  }
  return snapshot;
}

async function openFixture(): Promise<Database> {
  const SQL = await initSqlJs({
    locateFile: (file) =>
      resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
  const bytes = readFileSync(
    resolve(process.cwd(), 'src/lib/__tests__/fixtures/schema-v1.sqlite'),
  );
  return new SQL.Database(new Uint8Array(bytes));
}

describe('migração versionada do banco', () => {
  it('abre um .sqlite da versão anterior preservando todos os dados', async () => {
    const db = await openFixture();
    const before = snapshotLegacy(db);

    expect(getSchemaVersion(db)).toBe(0);
    const result = initializeSchema(db);

    expect(result.from).toBe(0);
    expect(result.to).toBe(LATEST_SCHEMA_VERSION);
    expect(result.applied).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(getSchemaVersion(db)).toBe(LATEST_SCHEMA_VERSION);

    const after = snapshotLegacy(db);
    expect(after).toEqual(before);
    expect(query(db, 'SELECT planned_run_id FROM measurements WHERE planned_run_id IS NOT NULL')).toEqual([]);
    expect(before.methods).toHaveLength(2);
    expect(before.measurements).toHaveLength(4);
    expect(before.validation_versions).toHaveLength(2);
    expect(before.audit_logs).toHaveLength(2);

    // Família padrão dos métodos existentes e colunas novas disponíveis.
    const methods = query(
      db,
      'SELECT id, family, lsl, usl, resolution, measurand, tolerance_unit FROM methods ORDER BY id',
    );
    expect(methods).toEqual([
      {
        id: 'method_old_a',
        family: 'analytical',
        lsl: null,
        usl: null,
        resolution: null,
        measurand: '',
        tolerance_unit: '',
      },
      {
        id: 'method_old_b',
        family: 'analytical',
        lsl: null,
        usl: null,
        resolution: null,
        measurand: '',
        tolerance_unit: '',
      },
    ]);

    // Campos de medição antigos permanecem e os novos têm defaults seguros.
    const measurements = query(
      db,
      `SELECT id, value, reference_value, part_id, specimen, destructive,
              condition_json, ref_value, ref_uncertainty, category
         FROM measurements ORDER BY id`,
    );
    expect(measurements[0]).toMatchObject({
      id: 'm_old_1',
      value: 1.02,
      reference_value: 1,
      part_id: null,
      specimen: null,
      destructive: 0,
      condition_json: null,
      ref_value: null,
      ref_uncertainty: null,
      category: null,
    });

    expect(tableColumns(db, 'methods')).toEqual(
      expect.arrayContaining([
        'family',
        'lsl',
        'usl',
        'resolution',
        'measurand',
        'tolerance_unit',
      ]),
    );
    expect(tableColumns(db, 'measurements')).toEqual(
      expect.arrayContaining([
        'part_id',
        'specimen',
        'destructive',
        'condition_json',
        'ref_value',
        'ref_uncertainty',
        'category',
        'manufacturer',
      ]),
    );

    // As colunas novas aceitam nulo (não são NOT NULL).
    const measurementInfo = query(db, 'PRAGMA table_info(measurements)');
    for (const column of [
      'part_id',
      'specimen',
      'destructive',
      'condition_json',
      'ref_value',
      'ref_uncertainty',
      'category',
      'manufacturer',
    ]) {
      const info = measurementInfo.find((row) => row.name === column);
      expect(info?.notnull, `${column} deve aceitar nulo`).toBe(0);
    }

    const auditInfo = query(db, 'PRAGMA table_info(audit_logs)');
    for (const column of ['previous_hash', 'current_hash']) {
      const info = auditInfo.find((row) => row.name === column);
      expect(info?.notnull, `${column} deve aceitar nulo`).toBe(0);
    }

    // Um banco migrado continua aceitando inserts no formato antigo, com
    // defaults/null para as colunas novas.
    db.run(
      `INSERT INTO methods (id, code, name, type, created_at, updated_at)
       VALUES ('method_new', 'NOVO-1', 'Método novo', 'quantitative', '2026-01-01', '2026-01-01')`,
    );
    const insertedMethod = query(
      db,
      "SELECT family, lsl, usl, resolution, measurand, tolerance_unit FROM methods WHERE id = 'method_new'",
    )[0];
    expect(insertedMethod).toEqual({
      family: 'analytical',
      lsl: null,
      usl: null,
      resolution: null,
      measurand: '',
      tolerance_unit: '',
    });

    db.run(
      `INSERT INTO measurements (id, validation_id, value) VALUES ('m_new', 'val_old_b', 10.5)`,
    );
    const insertedMeasurement = query(
      db,
      `SELECT destructive, part_id, specimen, condition_json, ref_value,
              ref_uncertainty, category
         FROM measurements WHERE id = 'm_new'`,
    )[0];
    expect(insertedMeasurement).toEqual({
      destructive: 0,
      part_id: null,
      specimen: null,
      condition_json: null,
      ref_value: null,
      ref_uncertainty: null,
      category: null,
    });

    db.close();
  });

  it('é idempotente em execuções repetidas', async () => {
    const db = await openFixture();
    const first = initializeSchema(db);
    expect(first.applied).toEqual([1, 2, 3, 4, 5, 6, 7]);

    const second = applyMigrations(db);
    expect(second).toEqual({
      from: LATEST_SCHEMA_VERSION,
      to: LATEST_SCHEMA_VERSION,
      applied: [],
      addedColumns: [],
    });

    const versions = query(
      db,
      'SELECT version, description FROM schema_migrations ORDER BY version',
    );
    expect(versions).toHaveLength(7);
    expect(versions.map((row) => row.version)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    db.close();
  });
});

describe('PE-05 schema v6', () => {
  it('preserva snapshots ao migrar e reabrir um banco v5', async () => {
    const db = await openFixture();
    initializeSchema(db);
    db.run('DROP TABLE resource_scenarios');
    db.run('DELETE FROM schema_migrations WHERE version >= 6');
    const before = snapshotLegacy(db);
    expect(applyMigrations(db).applied).toEqual([6, 7]);
    expect(snapshotLegacy(db)).toEqual(before);
    expect(tableColumns(db, 'resource_scenarios')).toEqual(['id','validation_id','study_version','design_id','payload_json','created_at','actor']);
    db.run("INSERT INTO resource_scenarios VALUES ('scenario1','val_old_b',1,NULL,'{}','2026-12-17','test')");
    const SQL = await initSqlJs({locateFile: file => resolve(process.cwd(),'node_modules/sql.js/dist',file)});
    const reopened = new SQL.Database(db.export());
    expect(initializeSchema(reopened).applied).toEqual([]);
    expect(query(reopened, 'SELECT * FROM resource_scenarios')).toEqual(query(db, 'SELECT * FROM resource_scenarios'));
    expect(snapshotLegacy(reopened)).toEqual(before);
    reopened.close();
    db.close();
  });
});

describe('V7 reconciliation', () => {
  for (const origin of ['v5','v6-metrology','v6-resources','v6-both']) {
    it('preserves records from '+origin, async () => {
      const db=await openFixture();
      initializeSchema(db);
      db.run("INSERT INTO uncertainty_items (id,validation_id,source,type,distribution,value,evidence_json) VALUES ('v7-u','val_old_b','precision','A','normal',0.03,'{}')");
      db.run("INSERT INTO resource_scenarios VALUES ('v7-r','val_old_b',1,NULL,'{}','2026-12-21','test')");
      db.run('DELETE FROM schema_migrations WHERE version=7');
      if(origin==='v5'||origin==='v6-resources') db.run('ALTER TABLE uncertainty_items DROP COLUMN evidence_json');
      if(origin==='v5'||origin==='v6-metrology') db.run('DROP TABLE resource_scenarios');
      if(origin==='v5') db.run('DELETE FROM schema_migrations WHERE version=6');
      const before=snapshotLegacy(db);
      expect(applyMigrations(db).applied).toEqual(origin==='v5'?[6,7]:[7]);
      expect(snapshotLegacy(db)).toEqual(before);
      expect(query(db,"SELECT evidence_json FROM uncertainty_items WHERE id='v7-u'")).toEqual([{evidence_json:origin==='v5'||origin==='v6-resources'?null:'{}'}]);
      expect(query(db,"SELECT id FROM resource_scenarios WHERE id='v7-r'")).toEqual(origin==='v5'||origin==='v6-metrology'?[]:[{id:'v7-r'}]);
      expect(applyMigrations(db).applied).toEqual([]);
      db.close();
    });
  }
  it('rejects future versions without changing migration records', async () => {
    const db=await openFixture(); initializeSchema(db);
    db.run("INSERT INTO schema_migrations VALUES (8,'2026-12-21','future')");
    const before=query(db,'SELECT * FROM schema_migrations');
    expect(()=>initializeSchema(db)).toThrow();
    expect(query(db,'SELECT * FROM schema_migrations')).toEqual(before);
    db.close();
  });
  it('rolls back V7 if existing resource structure is incompatible', async () => {
    const db=await openFixture(); initializeSchema(db);
    db.run('DELETE FROM schema_migrations WHERE version=7');
    db.run('ALTER TABLE uncertainty_items DROP COLUMN evidence_json');
    db.run('DROP TABLE resource_scenarios');
    db.run('CREATE TABLE resource_scenarios (validation_id TEXT, study_version INTEGER)');
    expect(()=>applyMigrations(db)).toThrow();
    expect(getSchemaVersion(db)).toBe(6);
    expect(tableColumns(db,'uncertainty_items')).not.toContain('evidence_json');
    db.close();
  });
  it('rejects a damaged schema already marked V7', async () => {
    const db=await openFixture(); initializeSchema(db);
    db.run('DROP INDEX idx_resource_scenarios_study');
    expect(()=>initializeSchema(db)).toThrow();
    db.close();
  });
});
