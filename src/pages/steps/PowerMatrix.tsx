import { useState } from 'react';
import rows from './power-v14.json';

const percent = (x:number) => x.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:2});

export function PowerMatrix() {
  const [rate,setRate] = useState(30);
  return <details className="my-3 rounded-lg border p-3 text-sm">
    <summary className="cursor-pointer font-semibold">Potência para efeito pequeno · PE-09 v14</summary>
    <p className="my-2">Referência simulada para grupos independentes, intercepto aleatório gaussiano e
      correlação intraclasse de 1%. A censura inferior difere de uma perda de coleta.
      Esta tabela não avalia os dados atuais nem altera o parecer.</p>
    <label>Censura simulada
      <select className="ml-2 rounded border p-1" value={rate} onChange={e=>setRate(Number(e.target.value))}>
        {[5,10,20,30].map(x=><option key={x} value={x}>{x}%</option>)}
      </select>
    </label>
    {rate!==30 && <p className="mt-2">Os desenhos ampliados foram avaliados apenas com 30% de censura.</p>}
    <div className="overflow-x-auto">
      <table className="my-2 w-full whitespace-nowrap text-left tabular-nums">
        <caption className="py-2 text-left font-semibold">Metas de potência por desenho</caption>
        <thead><tr>{['Grupos × leituras','Total','Erro I','Falhas','Potência (IC 95%)','80%','90%','Bootstrap¹'].map(h=>
          <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{rows.filter(r=>r.target===rate).map(r=>
          <tr key={r.groups+'-'+r.design} className="border-t">
            <th className="p-2" scope="row">{r.groups} × {r.design==='5-35'?'5/35':r.design.split('-')[0]}</th>
            <td className="p-2">{r.total}</td><td className="p-2">{percent(r.type1)}</td>
            <td className="p-2">{r.calibrationLost} / {r.failures}</td>
            <td className="p-2">{percent(r.power)} ({percent(r.low)}–{percent(r.high)})</td>
            {[r.goal80,r.goal90].map((s,i)=><td key={i} className={s==='atingida'?'p-2 font-semibold text-teal-800':'p-2'}>{s}</td>)}
            <td className="p-2">{r.bootstrap ? r.rejected+'/'+r.bootstrap+' ('+r.unresolved+' sem decisão)' : '—'}</td>
          </tr>)}</tbody>
      </table>
    </div>
    <p className="text-xs">Falhas em calibração / avaliação. A meta exige limite inferior do IC de potência igual ou superior ao alvo, IC do erro tipo I
      contendo 5% e nenhum ajuste de avaliação perdido. Os intervalos são pontuais e condicionais à calibração.
      5/35 indica grupos alternados. ¹ Rejeições no subconjunto adaptativo com efeito de 1%. Traço indica ausência dessa verificação.</p>
  </details>;
}
