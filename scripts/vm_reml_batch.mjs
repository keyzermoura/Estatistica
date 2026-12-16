// Node >= 22.18. Executa o TypeScript do repositório sem modificar a árvore.
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline';

const temp = mkdtempSync(join(tmpdir(), 'vm-reml-'));
try {
  for (const name of ['physicalImpact', 'experimentalReml']) {
    const source = readFileSync(new URL('../src/stats/' + name + '.ts', import.meta.url), 'utf8');
    writeFileSync(join(temp, name + '.mts'), source.replace("from './physicalImpact'", "from './physicalImpact.mts'"));
  }
  const { fitExperimental } = await import(pathToFileURL(join(temp, 'experimentalReml.mts')).href);
  for await (const line of createInterface({ input: process.stdin })) {
    const { rows, design } = JSON.parse(line);
    console.log(JSON.stringify(fitExperimental(rows, design)));
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
