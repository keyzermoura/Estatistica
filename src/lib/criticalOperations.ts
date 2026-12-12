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
  private listeners = new Set<(state: CriticalState) => void>();
  subscribe(listener: (state: CriticalState) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  private change(state: CriticalState): void {
    this.phase = state;
    for (const listener of this.listeners) {
      try { listener(state); } catch (error) { console.error(error); }
    }
  }
  constructor(private readonly adapter: CriticalAdapter) {}

  private async confirm(): Promise<void> {
    await this.adapter.flush();
    if (this.adapter.status() !== 'saved') {
      throw new Error('Persistência não confirmada.');
    }
  }

  async execute<T>(mutate: () => T): Promise<T> {
    if (this.phase !== 'idle') throw new Error('Operação crítica em curso ou pendente.');
    this.change('running');
    let committed = false;
    try {
      await this.confirm();
      const result = this.adapter.transaction(mutate);
      committed = true;
      await this.confirm();
      this.change('idle');
      return result;
    } catch (error) {
      this.change(committed ? 'pending' : 'idle');
      if (committed) throw Object.assign(new Error('Operação aplicada em memória; persistência pendente. Recupere sem repetir a operação.'), { cause: error });
      throw error;
    }
  }

  async readConfirmed<T>(read: () => T | Promise<T>): Promise<T> {
    if (this.phase !== 'idle') throw new Error('Exportação bloqueada: operação crítica em curso ou pendente.');
    this.change('running');
    try {
      await this.confirm();
      return await read();
    } finally { this.change('idle'); }
  }

  async recover(): Promise<void> {
    if (this.phase !== 'pending') throw new Error('Não há operação pendente para recuperar.');
    this.change('running');
    try {
      await this.confirm();
      this.change('idle');
    } catch (error) {
      this.change('pending');
      throw error;
    }
  }
}
