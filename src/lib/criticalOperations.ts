export type CriticalState = 'idle' | 'running' | 'pending';
export interface CriticalAdapter {
  flush(): Promise<void>;
  status(): string;
  transaction<T>(fn: () => T): T;
}

/** One instance per database. A pending commit is recovered by flushing, not replaying. */
export class CriticalOperations {
  private phase: CriticalState = 'idle';
  get state(): CriticalState { return this.phase; }
  constructor(private readonly adapter: CriticalAdapter) {}

  private async confirm(): Promise<void> {
    await this.adapter.flush();
    if (this.adapter.status() !== 'saved') {
      throw new Error('Persistência não confirmada.');
    }
  }

  async execute<T>(mutate: () => T): Promise<T> {
    if (this.phase !== 'idle') throw new Error('Operação crítica em curso ou pendente.');
    this.phase = 'running';
    let committed = false;
    try {
      await this.confirm();
      const result = this.adapter.transaction(mutate);
      committed = true;
      await this.confirm();
      this.phase = 'idle';
      return result;
    } catch (error) {
      this.phase = committed ? 'pending' : 'idle';
      if (committed) throw Object.assign(new Error('Operação aplicada em memória; persistência pendente. Recupere sem repetir a operação.'), { cause: error });
      throw error;
    }
  }

  async recover(): Promise<void> {
    if (this.phase !== 'pending') throw new Error('Não há operação pendente para recuperar.');
    this.phase = 'running';
    try {
      await this.confirm();
      this.phase = 'idle';
    } catch (error) {
      this.phase = 'pending';
      throw error;
    }
  }
}
