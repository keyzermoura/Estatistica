import { describe, expect, it } from 'vitest';
import { computeUncertainty, computeTopDownUncertainty, typeAFromPrecisionExplicit, type UncertaintyInputItem } from './uncertainty';

const source: UncertaintyInputItem = { id: 'a', source: 'Calibração', type: 'B', distribution: 'normal', value: 0.01 };

describe('VM-SEFI C01 — integridade do orçamento', () => {
  it('rejeita orçamento vazio', () => expect(() => computeUncertainty([])).toThrow());
  it.each([NaN, Infinity, -1])('rejeita valor inválido %s sem omitir fonte', (value) => {
    expect(() => computeUncertainty([source, { ...source, id: 'b', value }])).toThrow();
  });
  it.each([0, -1, Infinity, NaN])('rejeita divisor inválido %s', (divisor) => {
    expect(() => computeUncertainty([{ ...source, divisor }])).toThrow();
  });
  it('rejeita sensibilidade não finita', () => expect(() => computeUncertainty([{ ...source, sensitivity: NaN }])).toThrow());
  it.each([0, 1, NaN])('rejeita confiança inválida %s', (confidence) => {
    expect(() => computeUncertainty([source], confidence)).toThrow();
  });
  it('rejeita correlação sem fonte correspondente', () => {
    expect(() => computeUncertainty([source], 0.95, [{ sourceA: 'a', sourceB: 'missing', correlation: 0.5 }])).toThrow();
  });
  it('preserva combinação independente válida', () => {
    const result = computeUncertainty([source, { ...source, id: 'b', value: 0.02 }]);
    expect(result.combined).toBeCloseTo(Math.sqrt(0.0005), 12);
  });
});

describe('VM-SEFI C04 — matriz de correlação', () => {
  const items = ['a', 'b', 'c'].map(id => ({ ...source, id }));
  it('rejeita matriz indefinida mesmo com variância combinada positiva', () => {
    expect(() => computeUncertainty(items, 0.95, [
      { sourceA: 'a', sourceB: 'b', correlation: 0.9 },
      { sourceA: 'a', sourceB: 'c', correlation: 0.9 },
      { sourceA: 'b', sourceB: 'c', correlation: -0.9 },
    ])).toThrow(/semidefinida/);
  });
  it('aceita matriz singular válida com correlação perfeita', () => {
    const result = computeUncertainty(items.slice(0, 2), 0.95, [
      { sourceA: 'a', sourceB: 'b', correlation: 1 },
    ]);
    expect(result.combined).toBeCloseTo(0.02, 12);
  });
  it('aceita matriz definida positiva', () => {
    const result = computeUncertainty(items, 0.95, [
      { sourceA: 'a', sourceB: 'b', correlation: 0.5 },
    ]);
    expect(result.combined).toBeCloseTo(0.02, 12);
  });
  it('rejeita IDs duplicados', () => {
    expect(() => computeUncertainty([source, source])).toThrow(/duplicados/);
  });
});

it('reproduz Welch–Satterthwaite fracionário da referência independente', () => {
  const result = computeUncertainty([
    {...source, id:'a', type:'A', value:0.02, dof:9},
    {...source, id:'b', value:0.01},
    {...source, id:'c', value:0.005},
  ]);
  expect(result.combined).toBeCloseTo(0.0229128784747792,12);
  expect(result.effectiveDof).toBeCloseTo(15.50390625,10);
  expect(result.coverageFactor).toBeCloseTo(2.1254316312320354,7);
  expect(result.expanded).toBeCloseTo(0.048699756672871346,8);
});

it.each([0,-1,NaN,-Infinity])('sinaliza GL Tipo B explícito inválido %s', (dof) => {
  const result = computeUncertainty([{...source, dof}]);
  expect(result.dofComplete).toBe(false);
  expect(result.effectiveDof).toBeNull();
  expect(result.warnings.some(w => w.includes('Tipo B'))).toBe(true);
});

describe('INC-05 — mensurando explícito', () => {
  it('preserva desvio-padrão individual e GL do estudo', () => {
    const item = typeAFromPrecisionExplicit(0.03, {kind:'individual'}, 60);
    expect(item.value).toBe(0.03);
    expect(item.dof).toBe(60);
  });
  it('reduz somente média independente e preserva GL de origem', () => {
    const item = typeAFromPrecisionExplicit(0.03, {kind:'independent_mean',n:9}, 60);
    expect(item.value).toBeCloseTo(0.01,12);
    expect(item.dof).toBe(60);
  });
  it('não inventa GL ausentes', () => {
    expect(computeUncertainty([typeAFromPrecisionExplicit(0.03,{kind:'individual'},null)]).dofComplete).toBe(false);
  });
  it.each([0,-1,1.5,NaN,Infinity])('rejeita n inválido %s', n => {
    expect(() => typeAFromPrecisionExplicit(0.03,{kind:'independent_mean',n},60)).toThrow();
  });
  it('rejeita desvio-padrão negativo', () => {
    expect(() => typeAFromPrecisionExplicit(-0.03,{kind:'individual'},60)).toThrow();
  });
});

describe('INC-06/07 — integridade top-down', () => {
  const base = {intermediatePrecisionSd:0.02, intermediatePrecisionDof:20, measuredValues:[1,2],referenceValues:[1,2],referenceUncertainties:[0.02],refCoverageFactor:2};
  it('rejeita comprimentos diferentes',()=>expect(()=>computeTopDownUncertainty({...base,referenceValues:[1]})).toThrow());
  it('rejeita ausência de pares',()=>expect(()=>computeTopDownUncertainty({...base,measuredValues:[],referenceValues:[]})).toThrow());
  it('rejeita par único',()=>expect(()=>computeTopDownUncertainty({...base,measuredValues:[1],referenceValues:[1]})).toThrow());
  it('rejeita par não finito',()=>expect(()=>computeTopDownUncertainty({...base,measuredValues:[1,NaN]})).toThrow());
  it('rejeita ausência de incerteza da referência',()=>expect(()=>computeTopDownUncertainty({...base,referenceUncertainties:[]})).toThrow());
  it.each([0,-1,NaN,Infinity])('rejeita incerteza de referência inválida %s',u=>expect(()=>computeTopDownUncertainty({...base,referenceUncertainties:[u]})).toThrow());
  it('rejeita fator de abrangência inválido',()=>expect(()=>computeTopDownUncertainty({...base,refCoverageFactor:0})).toThrow());
  it('preserva cálculo válido',()=>expect(computeTopDownUncertainty(base).combined).toBeCloseTo(Math.sqrt(0.0005),12));
});
