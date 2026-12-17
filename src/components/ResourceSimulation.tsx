import { useState } from 'react';
import { physicalSchedule, physicalInputIssue } from '../stats/physicalSchedule';
import { DEFAULT_DESIGN_INPUT } from '../lib/types';
import { downloadText } from '../lib/utils';
import type { PhysicalSchedule } from '../lib/types';
import { simulateResources, type ResourceAssumptions } from '../stats/resourceSimulation';

const initial: ResourceAssumptions = {reservePercent:0,dailyCapacity:48,preparationMinutesPerUnit:null,measurementMinutesPerRun:null,costPerUnit:null,costPerRun:null,source:''};
const fields = [
 ['reservePercent','Reserva (%)'],['dailyCapacity','Capacidade diária (execuções)'],
 ['preparationMinutesPerUnit','Preparação (min/unidade)'],['measurementMinutesPerRun','Medição (min/execução)'],
 ['costPerUnit','Material (R$/unidade)'],['costPerRun','Execução (R$/execução)'],
] as const;
type Scenario = {id:number; assumptions:ResourceAssumptions; days:number; lots:number; samples:number; analysts:number; repeats:number};
export function ResourceSimulation({schedule,studyId,studyVersion,designId}:{schedule:PhysicalSchedule;studyId:string;studyVersion:string;designId:string|null}) {
 const [scenarios,setScenarios] = useState<Scenario[]>([{id:1,assumptions:initial,days:schedule.days,lots:schedule.lots,samples:schedule.samples,analysts:schedule.analysts,repeats:schedule.repeats}]);
 const [nextId,setNextId] = useState(2);
 const update = (id:number,patch:Partial<ResourceAssumptions>) => setScenarios(prev=>prev.map(s=>s.id===id?{...s,assumptions:{...s.assumptions,...patch}}:s));
 return <section aria-label="Simulação de recursos" className="rounded-lg border p-4 space-y-4">
 <h3 className="font-semibold">Simulação de recursos — PE-05</h3>
 <p className="text-sm">Cenários temporários, sem alterar o planejamento oficial. Premissas não informadas permanecem indeterminadas.</p>
 <div className="grid gap-4 md:grid-cols-2">{scenarios.map(s=>{
 let result:ReturnType<typeof simulateResources>|null=null; let error='';
 try {const input={...DEFAULT_DESIGN_INPUT,designType: schedule.destructive ? 'nested_destructive' as const : 'gage_rr' as const,nDays:s.days,nLots:s.lots,nSamples:s.samples,nAnalysts:s.analysts,nReplicates:s.repeats}; const issue=physicalInputIssue(input); if(issue) throw new Error(issue); result=simulateResources(physicalSchedule(input),s.assumptions);} catch(e){error=e instanceof Error?e.message:'Premissas inválidas.';}
 return <article key={s.id} className="rounded border p-3 space-y-2">
 <h4 className="font-medium">Cenário {s.id}</h4>
 {([['days','Dias'],['lots','Lotes'],['samples','Amostras por grupo'],['analysts','Analistas'],['repeats','Repetições por dia']] as const).map(([key,label])=><label key={key} className="block text-sm">{label}<input className="block w-full rounded border p-1" type="number" min={1} step={1} value={s[key]||''} onChange={e=>setScenarios(prev=>prev.map(x=>x.id===s.id?{...x,[key]:Number(e.target.value)}:x))}/></label>)}

 {fields.map(([key,label])=><label key={key} className="block text-sm">{label}
 <input className="block w-full rounded border p-1" type="number" min={key==='dailyCapacity'?1:0} step={key==='dailyCapacity'?1:'any'} value={s.assumptions[key]??''} onChange={e=>update(s.id,{[key]:e.target.value===''?null:Number(e.target.value)})}/></label>)}
 <label className="block text-sm">Fonte das premissas<input className="block w-full rounded border p-1" value={s.assumptions.source} onChange={e=>update(s.id,{source:e.target.value})}/></label>
 {result?<dl className="text-sm space-y-1">
 <dt>Unidades físicas / execuções</dt><dd>{result.units} / {result.runs}</dd>
 <dt>Reserva / total de unidades</dt><dd>{result.reserve} / {result.totalUnits}</dd>
 <dt>Esforço total (min)</dt><dd>{result.effortMinutes??'Indeterminado'}</dd>
 <dt>Custo direto (R$)</dt><dd>{result.totalCost===null?'Indeterminado':result.totalCost.toFixed(2)}</dd>
 <dt>Dias mínimos agregados</dt><dd>{result.minimumDays}</dd>
 <dt>Capacidade diária</dt><dd>{result.exceedsDailyCapacity?'Insuficiente':'Suficiente em termos agregados'}</dd>
 </dl>:<p role="status" className="text-sm">{error}</p>}
 <button type="button" className="rounded border px-2 py-1 text-sm" disabled={scenarios.length>=4} onClick={()=>{setScenarios(prev=>[...prev,{...s,id:nextId,assumptions:{...s.assumptions}}]);setNextId(n=>n+1);}}>Duplicar cenário</button>
 {result&&<button type="button" className="ml-2 text-sm underline" onClick={()=>downloadText(JSON.stringify({schema:"PE05-scenario-1",studyId,studyVersion,designId,exportedAt:new Date().toISOString(),scenario:s,baseline:schedule,result},null,2),`cenario-pe05-${s.id}.json`,"application/json")}>Exportar cenário JSON</button>}
 {result&&<button type="button" className="ml-2 text-sm underline" onClick={()=>{const entries=Object.entries({schema:'PE05-scenario-1',studyId,studyVersion,designId,exportedAt:new Date().toISOString(),scenarioId:s.id,destructive:schedule.destructive,days:s.days,lots:s.lots,samples:s.samples,analysts:s.analysts,repeats:s.repeats,...s.assumptions,units:result.units,runs:result.runs,reserve:result.reserve,totalUnits:result.totalUnits,effortMinutes:result.effortMinutes,totalCost:result.totalCost,minimumDays:result.minimumDays,scientificApproval:false});const cell=(v:unknown)=>{let t=v===null?'':String(v);if(typeof v==='string'&&/^[\\s]*[=+@-]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};downloadText('\\uFEFF'+entries.map(([k,v])=>cell(k)+';'+cell(v)).join('\\r\\n'),`cenario-pe05-${s.id}.csv`,'text/csv;charset=utf-8');}}>Exportar CSV</button>}
 {scenarios.length>1&&<button type="button" className="ml-2 text-sm underline" onClick={()=>setScenarios(prev=>prev.filter(x=>x.id!==s.id))}>Remover cenário</button>}
 </article>;})}</div>
 <p className="text-xs">Não estima poder, precisão ou conformidade. Dias agregados não equivalem a cronograma real. Reserva não é preparada nem medida automaticamente.</p>
 </section>;
}
