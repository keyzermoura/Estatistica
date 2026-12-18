import { expect, it } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { physicalRuns, physicalSchedule } from '../physicalSchedule';
import { lossReview } from '../lossReview';
import { budgetReview } from '../budgetReview';

for (const nested of [false, true]) {
  const schedule = physicalSchedule({ ...DEFAULT_DESIGN_INPUT,
    designType: nested ? 'nested_destructive' : 'gage_rr',
    nSamples: nested ? 4 : 6, nDays: nested ? 3 : 2, nLots: 2, nAnalysts: 3, nReplicates: 2 });
  const plan = physicalRuns(schedule, 42);
  const rows = plan.map(r => ({ ...r, value: 0 }));
  it('PE-09 · matriz separa perda, duplicata e suporte por fator · ' + nested, () => {
    const full = lossReview(plan,rows).eligibility;
    expect(full).toMatchObject({unusable:0,lossPercent:0,scientificApproval:false});
    const half = lossReview(plan,rows.filter(r=>r.replicate===1)).eligibility;
    expect(half).toMatchObject({unusable:72,lossPercent:50,scientificApproval:false});
    expect(half.criteria.map(c=>c.state)).toEqual(['observado','revisar','observado','revisar',
      ...(nested ? ['sem suporte'] : [])]);
    const collision=lossReview(plan,[...rows,rows[0]]).eligibility;
    expect(collision.criteria[0].state).toBe('revisar');
    expect(collision.unusable).toBe(1);
    const empty=lossReview(plan,[]).eligibility;
    expect(empty.lossPercent).toBe(100);
    expect(empty.criteria[2].state).toBe('sem suporte');
    expect(lossReview([],[]).eligibility.lossPercent).toBeNull();
  });
  it('PE-09 · perda balanceada preserva posto mas exige investigar seleção · ' + nested, () => {
    const half = lossReview(plan, rows.filter(r => r.replicate === 1));
    expect(half.pairs.every(pair => pair.lostRank === 0)).toBe(true);
    expect(half.messages.join()).toContain('seleção pelo resultado');
    expect(lossReview(plan, rows).messages.join()).not.toContain('seleção pelo resultado');
  });
  it('PE-08 distingue origens de réplicas perdidas · ' + nested, () => {
    const a = lossReview(plan, rows.filter(r => r.replicate === 1));
    const b = lossReview(plan, rows.filter(r => Number(r.sample.slice(-1)) % 2 === 0));
    expect(a.observed).toBe(72);
    expect(b.observed).toBe(72);
    expect(a.affected).toHaveLength(72);
    expect(b.affected).toHaveLength(36);
    expect(a.levels[3].absent).toHaveLength(0);
    expect(b.levels[3].absent).toHaveLength(nested ? 12 : 6);
  });
  it('PE-08 separa ausência, duplicação e resultado pendente · ' + nested, () => {
    const result = lossReview(plan, [...rows.slice(2), rows[2], { ...rows[0], value: null },
      { plannedRunId: 'extra', value: 5 }, { value: 8 }]);
    expect(result.observed).toBe(141);
    expect(result.affected.flatMap(c => c.pending)).toEqual([rows[0].plannedRunId]);
    expect(result.affected.flatMap(c => c.missing)).toEqual([rows[1].plannedRunId]);
    expect(result.affected.flatMap(c => c.duplicate)).toEqual([rows[2].plannedRunId]);
    expect(result.extras).toEqual(['extra']);
    expect(result.unlinked).toBe(1);
  });
  it('PE-08 confusão sem ausência de níveis · ' + nested, () => {
    const result = lossReview(plan, rows.filter(r =>
      (Number(r.analyst.slice(-1)) - 1) % schedule.days === Number(r.day.slice(-1)) - 1));
    expect(result.levels[0].absent).toEqual([]);
    expect(result.levels[1].absent).toEqual([]);
    expect(result.messages.join()).toContain('Analista × Dia');
  });
}
it('orçamento · sinaliza sobreposição sem remover fontes', () => {
  const items = ['Precisão intermediária', 'Repetibilidade entre corpos', 'Heterogeneidade',
    'Calibração', ' CALIBRACAO '].map(source => ({ source }));
  expect(budgetReview(items, true)).toHaveLength(3);
  expect(budgetReview(items, false)).toHaveLength(2);
  expect(items).toHaveLength(5);
  expect(budgetReview([{ source: 'Calibração' }, { source: 'Resolução' }], true)).toEqual([]);
});

it('PE09 · compara todas as máscaras do cubo com menores inteiros', () => {
  const seed = physicalRuns(physicalSchedule({...DEFAULT_DESIGN_INPUT, designType:'gage_rr'}),42)[0];
  const plan = Array.from({length:8},(_,i)=>({...seed, plannedRunId:String(i),
    analyst:String(i>>2), day:String((i>>1)&1), lot:String(i&1), value:1}));
  function determinant(a:number[][]):number {
    if (!a.length) return 1;
    return a[0].reduce((s,x,j)=>s+(-1)**j*x*determinant(a.slice(1).map(r=>r.filter((_,k)=>k!==j))),0);
  }
  let blind = 0;
  for (let mask=0;mask<256;mask++) {
    const kept = plan.filter((_,i)=>mask & (1<<i));
    const {eligibility,pairs} = lossReview(plan,kept);
    const x = kept.map(r=>[1,+r.analyst,+r.day,+r.lot]);
    // Any three distinct cube vertices are affinely independent.
    const full = x.some((a,i)=>x.some((b,j)=>j>i && x.some((c,k)=>k>j &&
      x.some((d,l)=>l>k && determinant([a,b,c,d])!==0))));
    expect(eligibility.joint.retainedRank).toBe(full ? 4 : Math.min(3,x.length));
    expect(eligibility.criteria[2].state).toBe(full ? 'observado':'sem suporte');
    if (!full && pairs.every(p=>!p.lostRank)) blind++;
  }
  expect(blind).toBe(8);
});

for (const key of ['analyst','day','lot'] as const) {
  it('PE09 · concentração por '+key,()=>{
    const plan = physicalRuns(physicalSchedule({...DEFAULT_DESIGN_INPUT,designType:'gage_rr',
      nAnalysts:4,nDays:4,nLots:4,nSamples:2,nReplicates:5}),42);
    const rows = plan.map(r=>({...r,value:0})).sort((a,b)=>a[key].localeCompare(b[key]));
    for (const rate of [5,10,20,25,30]) {
      const e = lossReview(plan,rows.slice(plan.length*rate/100)).eligibility;
      expect(e.lossPercent).toBe(rate);
      expect(e.concentration.find(r=>r.key===key)?.peak).toBe(Math.min(rate*4,100));
      expect(e.criteria[2].state).toBe(rate>=25?'sem suporte':'observado');
    }
  });
}

it('PE09 · distingue plano vazio, empate e limite de cálculo conjunto',()=>{
  expect(lossReview([],[]).eligibility.joint).toEqual({plannedRank:0,retainedRank:0,maximum:0});
  const seed = physicalRuns(physicalSchedule({...DEFAULT_DESIGN_INPUT, designType:'gage_rr'}),42)[0];
  const plan = Array.from({length:31},(_,i)=>({...seed,plannedRunId:String(i),analyst:String(i),value:1}));
  expect(lossReview(plan,[]).eligibility.concentration[0].worst).toHaveLength(31);
  const full = lossReview(plan,plan).eligibility;
  expect(full.joint.retainedRank).toBeNull();
  expect(full.criteria[2].state).toBe('revisar');
  expect(full.concentration[0].worst).toHaveLength(0);
});
