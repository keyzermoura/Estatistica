import campaign from '../../../docs/auditoria/VM_PE09_ADAPTIVE_v11.csv?raw';
import type { Counts } from '../bootstrapPrecision';
import extendedCampaign from '../../../docs/auditoria/VM_PE09_PATHS_v12.csv?raw';
import { expect, it } from 'vitest';
import { assessBootstrap, checkpoints, extendedCheckpoints } from '../bootstrapPrecision';

it('PE09 · reproduz as regiões exatas de decisão do SciPy em cada etapa', () => {
  const previous = [undefined, { valid:199, exceed:10 }, { valid:799, exceed:40 }];
  for (const [i, n] of checkpoints.entries()) {
    const prior = previous[i];
    const low = [2,25,76][i];
    const high = [19,56,125][i];
    const middle = i===2 ? 'inconclusive' : 'continue';
    for (const [k,state] of [[low,'reject'],[low+1,middle],[high-1,middle],[high,'retain']] as const)
      expect(assessBootstrap(i,{valid:n,exceed:k},prior)?.state).toBe(state);
  }
});

it('PE09 · falhas ampliam a incerteza e podem impedir a decisão', () => {
  expect(assessBootstrap(0,{valid:199,exceed:0})?.state).toBe('reject');
  expect(assessBootstrap(0,{valid:195,exceed:0})?.state).toBe('continue');
  expect(assessBootstrap(0,{valid:189,exceed:30})?.state).toBe('numerical');
  expect(assessBootstrap(0,{valid:199,exceed:199})?.upper).toBe(1);
});

it('PE09 · não aceita contagens incoerentes ou etapas puladas', () => {
  for (const [valid,exceed] of [[200,0],[100,101],[10,-1],[1.5,0]])
    expect(assessBootstrap(0,{valid,exceed})).toBeNull();
  expect(assessBootstrap(1,{valid:799,exceed:30})).toBeNull();
  const previous = {valid:198,exceed:10};
  for (const [valid,exceed] of [[799,40],[198,11],[798,9],[197,10]])
    expect(assessBootstrap(1,{valid,exceed},previous)).toBeNull();
});

for (const [name, data, schedule] of [
  ['v11',campaign,checkpoints], ['v12',extendedCampaign,extendedCheckpoints],
] as const) {
  it('PE09 · reproduz no navegador os limites e decisões publicados pelo Python · '+name, () => {
    const [header,...lines] = data.trim().split(/\r?\n/);
    const fields = header.split(',');
    let previous: Counts | undefined;
    for (const line of lines) {
      const row = line.split(',');
      const column = (name: string) => row[fields.indexOf(name)];
      const attempts = Number(column('attempts'));
      if (!attempts) {
        expect(column('state')).toBe('numerical');
        continue;
      }
      const i = schedule.findIndex(n => n === attempts);
      if (!i) previous = undefined;
      const counts = {valid:Number(column('valid')),exceed:Number(column('exceed'))};
      const result = assessBootstrap(i,counts,previous,schedule);
      expect(result?.state).toBe(column('state'));
      expect(result?.lower).toBeCloseTo(Number(column('lower')),8);
      expect(result?.upper).toBeCloseTo(Number(column('upper')),8);
      previous = counts;
    }
  });
}

it('PE09 · separa a falha numérica do resultado inconclusivo na v12',()=>{
  expect(assessBootstrap(0,{valid:46,exceed:2},undefined,extendedCheckpoints)?.state).toBe('numerical');
  expect(assessBootstrap(4,{valid:4999,exceed:250},{valid:1999,exceed:100},extendedCheckpoints)?.state)
    .toBe('inconclusive');
});
