import { chi2Inv } from './distributions';

// Experimento isolado. Entradas são unidades independentes de um único lote,
// a um nível, com analyst × day completo e efeitos aleatórios gaussianos.
type Reading = { unit: string; lot: string; analyst: string; day: string; value: number };
export function balancedPrecision(rows: Reading[]) {
  const a = new Map<string, number>();
  const d = new Map<string, number>();
  const cells = new Map<string, number[]>();
  const ids = new Set<string>();
  for (const m of rows) {
    const i = m.analyst.trim(), j = m.day.trim(), id = m.unit.trim();
    if (!i || !j || !id || !m.lot.trim() || m.lot.trim() !== rows[0].lot.trim() ||
        ids.has(id) || !Number.isFinite(m.value)) throw new Error('Unidade ou lote incompatível.');
    ids.add(id);
    a.set(i, (a.get(i) ?? 0) + m.value);
    d.set(j, (d.get(j) ?? 0) + m.value);
    const key = JSON.stringify([i, j]);
    const values = cells.get(key) ?? [];
    values.push(m.value);
    cells.set(key, values);
  }
  const A = a.size, D = d.size, r = rows.length / (A * D);
  if (A < 2 || D < 2 || r < 2 || cells.size !== A * D ||
      [...cells.values()].some(v => v.length !== r)) throw new Error('Exige desenho completo e balanceado.');
  const grand = rows.reduce((s, m) => s + m.value, 0) / rows.length;
  const ss = [0, 0, 0, 0];
  for (const v of a.values()) ss[0] += D*r * (v/(D*r) - grand)**2;
  for (const v of d.values()) ss[1] += A*r * (v/(A*r) - grand)**2;
  for (const [key, values] of cells) {
    const [i, j] = JSON.parse(key);
    const mean = values.reduce((s, v) => s + v, 0) / r;
    ss[2] += r * (mean - a.get(i)!/(D*r) - d.get(j)!/(A*r) + grand)**2;
    for (const v of values) ss[3] += (v - mean)**2;
  }
  const df = [A-1, D-1, (A-1)*(D-1), A*D*(r-1)];
  const ms = ss.map((s, i) => s / df[i]);
  if (!ms.every(Number.isFinite)) throw new Error('Falha numérica.');
  const [ma, md, mad, me] = ms;
  const moments = { analyst: (ma-mad)/(D*r), day: (md-mad)/(A*r),
    interaction: (mad-me)/r, residual: me };
  // Preservar momentos negativos para revisão. Não truncar nem transferir ao orçamento.
  if (me <= 0 || Object.values(moments).some(v => v < 0))
    return { df, ms, moments, estimate: null };
  const weights = [1/(D*r), 1/(A*r), (1-1/A-1/D)/r, 1-1/r];
  const total = (tail?: number) => Math.sqrt(ms.reduce((s, x, i) =>
    s + weights[i] * x * (tail === undefined ? 1 : df[i]/chi2Inv(tail, df[i])), 0));
  const alpha = .05 / 8;
  return { df, ms, moments, estimate: { sd: total(), low: total(1-alpha), high: total(alpha) } };
}
