const fields = ["validation","analyses","audit","versions","measurements","parameters","design","method","uncertainty"] as const;
type Snapshot = Record<typeof fields[number], unknown>;
export function assertExportFresh(fresh: (Snapshot & {report: unknown}) | null | undefined, displayed: Snapshot, report: unknown): void {
  if (!fresh || JSON.stringify(fresh.report) !== JSON.stringify(report) ||
      fields.some(field => JSON.stringify(fresh[field]) !== JSON.stringify(displayed[field]))) {
    throw new Error('Dados alterados. Recarregue o estudo antes de exportar.');
  }
}
