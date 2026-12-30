/** Serialização canônica compartilhada; a versão 2 mantém exatamente a codificação anterior. */
export function canonicalAnalysisJson(value: unknown): string {
  const ancestors = new WeakSet<object>();
  function normalize(v: unknown): unknown {
    if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('Entrada não finita no hash V2');
    if (v === null || typeof v !== 'object') return v;
    if (ancestors.has(v)) throw new Error('Referência circular no hash V2');
    ancestors.add(v);
    try {
      if (Array.isArray(v)) return v.map(normalize);
      return Object.fromEntries(Object.keys(v).sort().map(k => [k, normalize((v as Record<string, unknown>)[k])]));
    } finally { ancestors.delete(v); }
  }
  return JSON.stringify(normalize(value));
}

/** Version 2 requires real SHA-256; historical hashes are not rewritten. */
export async function analysisInputHashV2(value: unknown): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('SHA-256 indisponível neste ambiente');
  const bytes = new TextEncoder().encode(canonicalAnalysisJson(value));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
}
