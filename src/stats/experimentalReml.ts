import { projectedPair } from './physicalImpact';

export interface ExperimentalRow {
  analyst: string;
  day: string;
  lot: string;
  partId?: string;
  sample?: string;
  specimen?: string;
  value: number;
}
export type Design = 'crossed' | 'nested';

type Failure = 'limit' | 'invalid' | 'not_identifiable' | 'zero_contrasts' | 'unstable' | 'not_converged';
export type Fit =
  | { ok: false; reason: Failure }
  | { ok: true; groupVariance: number; residualVariance: number; df: number;
      boundary: 'group' | 'residual' | null; evaluations: number };

// Contrastes de Helmert ortonormais dentro de cada célula fixa.
function contrasts(cells: string[], groups: string[], y: number[]) {
  const blocks = new Map<string, number[]>();
  cells.forEach((cell, i) => {
    const indices = blocks.get(cell) ?? [];
    indices.push(i);
    blocks.set(cell, indices);
  });
  const u: number[] = [];
  const z: number[][] = [];
  const keys = [...new Set(groups)];
  for (const rows of blocks.values()) {
    for (let k = 1; k < rows.length; k++) {
      const row = Array<number>(keys.length).fill(0);
      const norm = Math.sqrt(k * (k + 1));
      let sum = 0;
      for (let j = 0; j < k; j++) {
        sum += y[rows[j]] - y[rows[k]];
        row[keys.indexOf(groups[rows[j]])]++;
      }
      row[keys.indexOf(groups[rows[k]])] -= k;
      u.push(sum / norm);
      z.push(row.map(v => v / norm));
    }
  }
  return { u, gram: z.map(a => z.map(b => a.reduce((s, x, k) => s + x * b[k], 0))) };
}

// Covariância restrita proporcional a (1-h)I + h K'ZZ'K.
function profile(gram: number[][], y: number[], h: number) {
  const l: number[][] = [];
  const v: number[] = [];
  let logDet = 0;
  for (let i = 0; i < y.length; i++) {
    l.push([]);
    let rhs = y[i];
    for (let j = 0; j <= i; j++) {
      let x = h * gram[i][j] + (i === j ? 1 - h : 0);
      for (let k = 0; k < j; k++) x -= l[i][k] * l[j][k];
      if (i === j) {
        if (!(x > 1e-12)) return null;
        l[i][i] = Math.sqrt(x);
        logDet += Math.log(x);
        v.push(rhs / l[i][i]);
      } else {
        l[i][j] = x / l[j][j];
        rhs -= l[i][j] * v[j];
      }
    }
  }
  const scale = v.reduce((s, x) => s + x * x, 0) / y.length;
  const loss = logDet + y.length * Math.log(scale);
  return Number.isFinite(loss) ? { h, scale, loss } : null;
}

// Sem vínculo com resultados oficiais. Não imputar linhas ausentes.
export function fitExperimental(rows: readonly ExperimentalRow[], design: Design, maxIterations = 80): Fit {
  if (rows.length > 160) return { ok: false, reason: 'limit' };
  if (!['crossed', 'nested'].includes(design) || !Number.isInteger(maxIterations) ||
      maxIterations < 1 || maxIterations > 150) return { ok: false, reason: 'invalid' };
  const cells: string[] = [];
  const groups: string[] = [];
  const seen = new Set<string>();
  const lots = new Map<string, string>();
  for (const m of rows) {
    if (!Number.isFinite(m.value) || !m.analyst?.trim() || !m.day?.trim() || !m.lot?.trim())
      return { ok: false, reason: 'invalid' };
    cells.push(JSON.stringify([m.analyst.trim(), m.day.trim(), m.lot.trim()]));
    if (design === 'nested') {
      const cp = m.specimen?.trim();
      if (!cp || seen.has(cp) || !m.sample?.trim()) return { ok: false, reason: 'invalid' };
      seen.add(cp);
      groups.push(JSON.stringify([m.analyst.trim(), m.lot.trim(), m.sample.trim()]));
    } else {
      if (!m.partId?.trim()) return { ok: false, reason: 'invalid' };
      const part = m.partId.trim();
      if (lots.has(part) && lots.get(part) !== m.lot.trim()) return { ok: false, reason: 'invalid' };
      lots.set(part, m.lot.trim());
      groups.push(part);
    }
  }
  const { rank, df } = projectedPair(cells, groups);
  if (rank !== 2) return { ok: false, reason: 'not_identifiable' };
  const { u, gram } = contrasts(cells, groups, rows.map(m => m.value));
  const magnitude = Math.max(...u.map(Math.abs));
  if (!magnitude) return { ok: false, reason: 'zero_contrasts' };
  if (!Number.isFinite(magnitude)) return { ok: false, reason: 'unstable' };
  const y = u.map(x => x / magnitude);
  let evaluations = 0;
  const at = (h: number) => { evaluations++; return profile(gram, y, h); };
  const left = at(0);
  if (!left) return { ok: false, reason: 'unstable' };
  const right = at(1);
  const grid = [left];
  for (let k = -48; k <= 48; k++) {
    const point = at(1 / (1 + Math.exp(-k / 2)));
    if (!point) return { ok: false, reason: 'unstable' };
    grid.push(point);
  }
  if (right) grid.push(right);
  let best = right && right.loss < left.loss ? right : left;
  const ratio = (Math.sqrt(5) - 1) / 2;
  for (let i = 1; i < grid.length - 1; i++) {
    if (grid[i].loss > grid[i-1].loss || grid[i].loss > grid[i+1].loss) continue;
    let a = grid[i-1].h;
    let b = grid[i+1].h;
    for (let j = 0; j < maxIterations && b - a > 1e-10; j++) {
      const p = at(b - ratio * (b - a));
      const q = at(a + ratio * (b - a));
      if (!p || !q) return { ok: false, reason: 'unstable' };
      if (p.loss < q.loss) b = q.h;
      else a = p.h;
    }
    if (b - a > 1e-10) return { ok: false, reason: 'not_converged' };
    const candidate = at((a + b) / 2);
    if (candidate && candidate.loss < best.loss - 1e-10) best = candidate;
  }
  if (!right && grid[grid.length - 1].loss <= best.loss + 1e-8)
    return { ok: false, reason: 'unstable' };
  const total = best.scale * magnitude * magnitude;
  if (!Number.isFinite(total) || total <= 0 || (best.h < 1 && best.h > 1 - 1e-7))
    return { ok: false, reason: 'unstable' };
  return { ok: true, groupVariance: best.h * total, residualVariance: (1 - best.h) * total,
    boundary: best.h === 0 ? 'group' : best.h === 1 ? 'residual' : null, df, evaluations };
}
