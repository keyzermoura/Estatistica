import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN_INPUT, type DesignType } from '../../lib/types';
import { buildDesign, rerandomize } from '../design';

describe('PE-01 • identidade entre prévia e reconstrução para salvar', () => {
  const designs: DesignType[] = [
    'gage_rr', 'nested_destructive', 'crossed', 'nested', 'rbd', 'crd',
    'factorial', 'split_plot', 'attribute_agreement', 'iso5725',
  ];
  it.each(designs)('%s independe de todos os sorteios anteriores', (designType) => {
    const input = { ...DEFAULT_DESIGN_INPUT, designType, seed: 4821, nSamples: 6,
      nDays: 2, nLots: 2, nAnalysts: 3, nReplicates: 2 };
    const profile = designType === 'attribute_agreement' ? 'attribute' :
      designType === 'gage_rr' ? 'physical-nondestructive' :
      designType === 'nested_destructive' ? 'physical-destructive' : 'analytical';
    const options = { profileId: profile };
    const original = buildDesign(input, options);
    const before = JSON.stringify(original);
    const next = rerandomize(rerandomize(original, 42, profile), 9437, profile);
    const rebuilt = buildDesign({ ...input, seed: 9437 }, options);
    expect(next.runs).toEqual(rebuilt.runs);
    expect(next.summary).toEqual(rebuilt.summary);
    expect(rerandomize(next, input.seed, profile).runs).toEqual(original.runs);
    expect(JSON.stringify(original)).toBe(before);
  });

  it('reproduz também uma prévia genérica com limite explícito', () => {
    const input = { ...DEFAULT_DESIGN_INPUT, designType: 'crossed' as const };
    const result = rerandomize(buildDesign(input, { maxRuns: 9 }), 7);
    expect(result.runs).toHaveLength(9);
    expect(result.runs).toEqual(buildDesign({ ...input, seed: 7 }, { maxRuns: 9 }).runs);
  });
});
