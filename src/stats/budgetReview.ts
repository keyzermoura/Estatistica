import type { UncertaintyItem } from '../lib/types';

type Source = Pick<UncertaintyItem, 'source'>;
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().trim().replace(/\s+/g, ' ');

// Triagem lexical. A confirmação depende do mensurando e da origem de cada estimativa.
export function budgetReview(items: Source[], destructive: boolean) {
  const warnings: string[] = [];
  const seen = new Map<string, number>();
  const combined: number[] = [];
  const individual: number[] = [];
  const material: number[] = [];
  const residual: number[] = [];
  items.forEach(({ source }, i) => {
    const line = i + 1;
    const key = normalize(source);
    if (!key) return;
    if (key.includes('u(rw) provisorio'))
      warnings.push('Linha ' + line + ' · ' + source + '. Confirme a aplicabilidade antes de usar como precisão intermediária.');
    if (seen.has(key)) warnings.push('Fontes com mesmo nome nas linhas ' + seen.get(key) + ' e ' + line + '. Confira se representam a mesma contribuição.');
    else seen.set(key, line);
    if (/precisao intermediaria|u\s*\(rw\)|\bs_ip\b|reprodutibilidade intralaboratorial/.test(key)) combined.push(line);
    else if (/repetibilidade|reprodutibilidade|entre (dias|analistas|operadores)|residual/.test(key)) individual.push(line);
    if (/heterogeneidade|variacao entre corpos/.test(key)) material.push(line);
    if (/residual|repetibilidade entre corpos/.test(key)) residual.push(line);
  });
  if (combined.length && (individual.length || combined.length > 1)) {
    warnings.push('Precisão intermediária nas linhas ' + combined.join(', ') +
      (individual.length ? ' e componentes nas linhas ' + individual.join(', ') : '') +
      '. Confira se os mesmos efeitos já estão incluídos no estudo de precisão.');
  }
  if (destructive && material.some(m => residual.some(r => r !== m))) {
    warnings.push('Heterogeneidade nas linhas ' + material.join(', ') +
      ' e variação residual nas linhas ' + residual.join(', ') +
      '. A dispersão entre corpos pode estar incluída no residual.');
  }
  return warnings;
}
