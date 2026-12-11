import { CriticalOperations } from './criticalOperations';
import { flush, getPersistenceStatus, transaction } from './db';

/** Shared controller for the current local database. */
export const criticalDatabase = new CriticalOperations({
  flush,
  status: getPersistenceStatus,
  transaction,
});
