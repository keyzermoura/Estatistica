import { CriticalOperations } from './criticalOperations';
import { flush, getPersistenceStatus, transaction, setMutationGuard } from './db';

let authorized = false;
export const criticalDatabase = new CriticalOperations({
  flush,
  status: getPersistenceStatus,
  transaction: <T>(fn: () => T): T => {
    authorized = true;
    try { return transaction(fn); }
    finally { authorized = false; }
  },
});
setMutationGuard(() => {
  if (!authorized && criticalDatabase.state !== 'idle') {
    throw new Error('Alterações bloqueadas: operação crítica em curso ou pendente.');
  }
});
