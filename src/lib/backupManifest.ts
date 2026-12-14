export interface BackupManifest {
  format: 'validametodo-backup-v1';
  backupId: string;
  createdAt: string;
  softwareVersion: string;
  schemaVersion: number;
  responsible: string;
  byteLength: number;
  sha256: string;
}
async function digest(bytes: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
}
export async function createBackupPackage(bytes: Uint8Array, metadata: Pick<BackupManifest,'softwareVersion'|'schemaVersion'|'responsible'>): Promise<{bytes:Uint8Array;manifest:BackupManifest}> {
  const snapshot = bytes.slice();
  if (!snapshot.length || !metadata.softwareVersion.trim() || !metadata.responsible.trim() || !Number.isSafeInteger(metadata.schemaVersion) || metadata.schemaVersion < 1) throw new Error('Metadados de backup inválidos.');
  const manifest: BackupManifest = {format:'validametodo-backup-v1',backupId:crypto.randomUUID(),createdAt:new Date().toISOString(),softwareVersion:metadata.softwareVersion,schemaVersion:metadata.schemaVersion,responsible:metadata.responsible,byteLength:snapshot.length,sha256:await digest(snapshot)};
  return {bytes:snapshot,manifest};
}
export async function verifyBackupPackage(bytes: Uint8Array, manifest: BackupManifest, supportedSchema: number): Promise<Uint8Array> {
  const snapshot=bytes.slice();
  const m={...manifest};
  if (m.format !== 'validametodo-backup-v1' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(m.backupId) || !Number.isFinite(Date.parse(m.createdAt)) || typeof m.softwareVersion !== 'string' || !m.softwareVersion.trim() || typeof m.responsible !== 'string' || !m.responsible.trim() || !Number.isSafeInteger(m.schemaVersion) || m.schemaVersion<1 || m.schemaVersion>supportedSchema || !snapshot.length || m.byteLength!==snapshot.length || !/^[a-f0-9]{64}$/.test(m.sha256)) throw new Error('Manifesto de backup inválido ou incompatível.');
  if (await digest(snapshot)!==m.sha256) throw new Error('Hash SHA-256 do backup divergente.');
  return snapshot;
}
