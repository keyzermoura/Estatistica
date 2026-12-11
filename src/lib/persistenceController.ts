/** Serializa snapshots e confirma apenas a revisão efetivamente gravada. */
export class PersistenceController {
  revision = 0;
  persistedRevision = 0;
  private pending: Promise<void> | null = null;
  constructor(private readonly write: () => Promise<void>) {}
  mark(): void { this.revision += 1; }
  get dirty(): boolean { return this.revision !== this.persistedRevision; }
  async flush(): Promise<void> {
    while (this.dirty) {
      if (!this.pending) {
        const revision = this.revision;
        this.pending = Promise.resolve().then(() => this.write()).then(() => {
          this.persistedRevision = revision;
        }).finally(() => { this.pending = null; });
      }
      await this.pending;
    }
  }
}
