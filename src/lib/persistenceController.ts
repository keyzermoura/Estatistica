/** Serializa snapshots e confirma apenas a revisão efetivamente gravada. */
export class PersistenceController {
  private current = 0;
  private confirmed = 0;
  get revision(): number { return this.current; }
  get persistedRevision(): number { return this.confirmed; }
  private pending: Promise<void> | null = null;
  constructor(private readonly write: () => Promise<void>) {}
  mark(): void { this.current += 1; }
  get dirty(): boolean { return this.revision !== this.persistedRevision; }
  async flush(): Promise<void> {
    while (this.dirty) {
      if (!this.pending) {
        const revision = this.revision;
        this.pending = Promise.resolve().then(() => this.write()).then(() => {
          this.confirmed = revision;
        }).finally(() => { this.pending = null; });
      }
      await this.pending;
    }
  }
}
