import { expect, it } from 'vitest';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { physicalRuns, physicalSchedule } from '../physicalSchedule';
import { lossReview } from '../lossReview';

const plan = physicalRuns(physicalSchedule({...DEFAULT_DESIGN_INPUT, designType:'nested_destructive',
  nAnalysts:2,nLots:2,nSamples:2,nDays:2,nReplicates:2}),42);
const rows = plan.map(r=>({...r,value:1}));
const first = rows[0];
const outside = rows.filter(r=>r.analyst!==first.analyst || r.lot!==first.lot);

it('aninhado · distingue origens, dias e corpos em todas as máscaras locais',()=>{
  const local = rows.filter(r=>!outside.includes(r));
  expect(local).toHaveLength(8);
  for (let mask=0;mask<256;mask++) {
    const keep = local.filter((_,i)=>mask & (1<<i));
    const result = lossReview(plan,[...outside,...keep]).eligibility.nested!;
    const pairs = keep.filter(a=>keep.some(b=>a!==b && a.sample===b.sample && a.day===b.day)).length/2;
    const contrast = keep.some(a=>keep.some(b=>a.sample!==b.sample));
    expect(result.rows[0].withinDf).toBe(pairs);
    expect(result.state).toBe(!contrast || !pairs ? 'sem suporte' : mask===255 ? 'observado':'revisar');
  }
});

it('aninhado · falha local mesmo com posto aditivo conjunto intacto',()=>{
  const e = lossReview(plan,outside).eligibility;
  expect(e.joint.retainedRank).toBe(e.joint.maximum);
  expect(e.nested?.rows[0].lost).toHaveLength(2);
  expect(e.nested?.state).toBe('sem suporte');
});

it('aninhado · rejeita reutilização de corpo ou origem entre grupos',()=>{
  for (const override of [{specimen:first.specimen},{sample:first.sample}]) {
    const changed = plan.map(r=>r===plan.find(p=>p.analyst!==first.analyst)? {...r,...override}:r);
    expect(lossReview(changed,rows).eligibility.nested?.invalid).toBe(true);
  }
});

it('cruzado · não aplica a triagem aninhada',()=>{
  expect(lossReview(plan.map(r=>({...r,destructive:false})),rows).eligibility.nested).toBeNull();
});
