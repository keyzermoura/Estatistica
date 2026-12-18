import { readScenarios,storageKey } from '../lib/resourceScenarios';
import { resourceCsv } from '../lib/resourceCsv';
import { useState, useEffect } from 'react';
import { physicalSchedule, physicalInputIssue } from '../stats/physicalSchedule';
import { DEFAULT_DESIGN_INPUT } from '../lib/types';
import { downloadText } from '../lib/utils';
import type { PhysicalSchedule } from '../lib/types';
import { simulateResources, type ResourceAssumptions } from '../stats/resourceSimulation';

import { criticalDatabase } from '../lib/criticalDatabase';
import { saveResourceScenario, listResourceScenarios } from '../lib/repository';

const initial: ResourceAssumptions = {reservePercent:0,dailyCapacity:48,preparationMinutesPerUnit:null,measurementMinutesPerRun:null,costPerUnit:null,costPerRun:null,source:''};
const fields = [
 ['reservePercent','Reserva (%)'],['dailyCapacity','Capacidade diária (execuções)'],
 ['preparationMinutesPerUnit','Preparação (min/unidade)'],['measurementMinutesPerRun','Medição (min/execução)'],
 ['costPerUnit','Material (R$/unidade)'],['costPerRun','Execução (R$/execução)'],
] as const;
type Scenario = {id:number; assumptions:ResourceAssumptions; days:number; lots:number; samples:number; analysts:number; repeats:number};
export function ResourceSimulation({created,seed,locked,schedule,studyId,studyVersion,designId}:{created?:string;seed:number;locked:boolean;schedule:PhysicalSchedule;studyId:string;studyVersion:string;designId:string|null}) {
 const [scenarios,setScenarios] = useState<Scenario[]>([{id:1,assumptions:initial,days:schedule.days,lots:schedule.lots,samples:schedule.samples,analysts:schedule.analysts,repeats:schedule.repeats}]);
 const [legacy,setLegacy]=useState<Scenario[]>([]);
 function loadLegacy(){
   if(!designId||!created||locked)return;
   const context={study:studyId,version:Number(studyVersion),design:designId,created,seed,baseline:schedule};
   setLegacy([]);
   try{
     const raw=localStorage.getItem(storageKey(context));
     if(!raw){setMessage('Nenhuma cópia local encontrada para esta versão do plano.');return;}
     setLegacy(readScenarios(raw,context));
     setMessage('Confira as premissas antes de salvar. A cópia anterior será preservada.');
   }catch{setMessage('Não foi possível ler ou validar a cópia local. Nenhum cenário foi alterado.');}
 }
 const [nextId,setNextId] = useState(2);
 const [saved,setSaved] = useState<ReturnType<typeof listResourceScenarios>>([]);
 const [message,setMessage] = useState('');
 const [phase,setPhase] = useState(criticalDatabase.state);
 useEffect(()=>criticalDatabase.subscribe(setPhase),[]);
 const refresh = async () => {
   try {const records=await criticalDatabase.readConfirmed(()=>listResourceScenarios(studyId)); setSaved(records); if(!records.length) setMessage('Nenhum cenário salvo neste estudo.');}
   catch(e){setMessage(e instanceof Error?e.message:'Falha ao consultar cenários.');}
 };
 const restore = async (id:string) => {
   try {
     const record=await criticalDatabase.readConfirmed(()=>listResourceScenarios(studyId).find(x=>x.id===id));
     if(!record || record.stale || !record.payload || record.designId!==designId || record.studyVersion!==Number(studyVersion)) throw new Error('Registro incompatível com o planejamento atual.');
     const payload=record.payload as {schema?:string;input?:typeof DEFAULT_DESIGN_INPUT;result?:{assumptions?:ResourceAssumptions}};
     if(payload.schema!=='PE05-snapshot-1'||!payload.input||!payload.result?.assumptions) throw new Error('Formato de cenário inválido.');
     const input=payload.input;
     const assumptions=payload.result.assumptions;
     const issue=physicalInputIssue(input);
     if(issue) throw new Error(issue);
     if(input.designType!==(schedule.destructive?'nested_destructive':'gage_rr')) throw new Error('Natureza incompatível.');
     simulateResources(physicalSchedule(input),assumptions);
     if(scenarios.length>=4) throw new Error('Remova um cenário antes de recuperar outro.');
     setScenarios(prev=>[...prev,{id:nextId,days:input.nDays,lots:input.nLots,samples:input.nSamples,analysts:input.nAnalysts,repeats:input.nReplicates,assumptions:{...assumptions}}]);
     setNextId(n=>n+1);
     setMessage('Premissas recuperadas como nova simulação; registro original preservado.');
   } catch(e){setMessage(e instanceof Error?e.message:'Falha ao recuperar cenário.');}
 };
 const save = async (s:Scenario) => {
   if(locked || !designId) return;
   setMessage('');
   try {
     const input={...DEFAULT_DESIGN_INPUT,designType:schedule.destructive?'nested_destructive' as const:'gage_rr' as const,nDays:s.days,nLots:s.lots,nSamples:s.samples,nAnalysts:s.analysts,nReplicates:s.repeats};
     await criticalDatabase.execute(()=>saveResourceScenario(studyId,Number(studyVersion),designId,input,s.assumptions));
     setMessage('Cenário salvo com persistência confirmada.');
     await refresh();
   } catch(e){setMessage(e instanceof Error?e.message:'Falha ao salvar cenário.');}
 };
 const update = (id:number,patch:Partial<ResourceAssumptions>) => setScenarios(prev=>prev.map(s=>s.id===id?{...s,assumptions:{...s.assumptions,...patch}}:s));
 return <section aria-label="Simulação de recursos" className="rounded-lg border p-4 space-y-4">
 <h3 className="font-semibold">Simulação de recursos — PE-05</h3>
 <p className="text-sm">Cenários independentes, sem alterar o planejamento oficial. Premissas não informadas permanecem indeterminadas.</p>
 <p role="status" className="text-sm">{message}</p>
 {locked&&<p>Estudo bloqueado. Crie uma nova versão para salvar cenários.</p>} { !designId&&<p className="text-sm">Salve o planejamento oficial antes de registrar cenários.</p>}
 {phase==='pending'&&<button type="button" onClick={async()=>{try{await criticalDatabase.recover();setMessage('Persistência recuperada.');await refresh();}catch(e){setMessage(e instanceof Error?e.message:'Falha na recuperação.');}}}>Recuperar persistência pendente</button>}
 <button type="button" disabled={phase!=='idle'} onClick={()=>void refresh()}>Consultar cenários salvos</button>
 {!locked && designId && created && <div className="space-y-2 text-sm">
 <button type="button" className="underline" disabled={phase!=='idle'} onClick={loadLegacy}>Consultar cópia local anterior</button>
 {legacy.map(item=><div key={item.id} className="rounded border p-2">
 <p>{item.assumptions.source} · {item.days} dia(s) · {item.assumptions.reservePercent}% de reserva</p>
 <button type="button" disabled={phase!=='idle'||scenarios.length>=4} className="underline disabled:opacity-50" onClick={()=>{
 setScenarios(prev=>[...prev,{...item,id:nextId}]);
 setNextId(n=>n+1);
 setLegacy(prev=>prev.filter(x=>x.id!==item.id));
 setMessage('Simulação adicionada. Use “Salvar cenário” para registrar no banco.');
 }}>Adicionar cenário local {item.id}</button></div>)}
 </div>}
 {saved.length>0&&<ul className="text-sm space-y-2">{saved.map(record=><li key={record.id}>{record.createdAt} — {record.actor} — {record.stale?'Desatualizado':'Vinculado ao plano atual'} <button type="button" className="underline" disabled={phase!=='idle'} onClick={()=>void criticalDatabase.readConfirmed(()=>downloadText(JSON.stringify(record,null,2),record.id+'.json','application/json')).catch(e=>setMessage(String(e)))}>Exportar registro</button> <button type="button" className="underline" disabled={record.stale||!designId||phase!=='idle'||scenarios.length>=4} onClick={()=>void restore(record.id)}>Recuperar premissas</button></li>)}</ul>}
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
 {result&&<button type="button" className="ml-2 text-sm underline" disabled={locked||!designId||phase!=='idle'} onClick={()=>void save(s)}>Salvar cenário</button>}
 {result&&<button type="button" className="ml-2 text-sm underline" onClick={()=>downloadText(JSON.stringify({schema:"PE05-scenario-1",studyId,studyVersion,designId,exportedAt:new Date().toISOString(),scenario:s,baseline:schedule,result},null,2),`cenario-pe05-${s.id}.json`,"application/json")}>Exportar cenário JSON</button>}
 {result&&<button type="button" className="ml-2 text-sm underline" onClick={()=>{const entries=Object.entries({schema:'PE05-scenario-1',studyId,studyVersion,designId,exportedAt:new Date().toISOString(),scenarioId:s.id,destructive:schedule.destructive,days:s.days,lots:s.lots,samples:s.samples,analysts:s.analysts,repeats:s.repeats,...s.assumptions,units:result.units,runs:result.runs,reserve:result.reserve,totalUnits:result.totalUnits,effortMinutes:result.effortMinutes,totalCost:result.totalCost,minimumDays:result.minimumDays,scientificApproval:false});downloadText(resourceCsv(entries),`cenario-pe05-${s.id}.csv`,'text/csv;charset=utf-8');}}>Exportar CSV</button>}
 {scenarios.length>1&&<button type="button" className="ml-2 text-sm underline" onClick={()=>setScenarios(prev=>prev.filter(x=>x.id!==s.id))}>Remover cenário</button>}
 </article>;})}</div>
 <p className="text-xs">Não estima poder, precisão ou conformidade. Dias agregados não equivalem a cronograma real. Reserva não é preparada nem medida automaticamente.</p>
 </section>;
}
