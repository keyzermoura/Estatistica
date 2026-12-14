import {criticalDatabase} from './criticalDatabase';
import {exportDatabase,getActiveSchemaVersion,importDatabase} from './db';
import {LATEST_SCHEMA_VERSION} from './schema';
import {buildBackupArchive,readBackupArchive} from './backupArchive';

export async function exportVerifiedBackup(softwareVersion:string,responsible:string):Promise<Uint8Array>{
 return criticalDatabase.readConfirmed(()=>buildBackupArchive(exportDatabase(),{softwareVersion,responsible,schemaVersion:getActiveSchemaVersion()}));
}
export async function restoreVerifiedBackup(archive:Uint8Array):Promise<void>{
 const verified=await readBackupArchive(archive,LATEST_SCHEMA_VERSION);
 await importDatabase(verified.bytes,verified.manifest.schemaVersion);
}
