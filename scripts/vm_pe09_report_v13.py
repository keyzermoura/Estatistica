"""Build the offline, self-contained v13 scenario explorer."""
import csv
import json
from vm_pe09_v5 import ROOT


def load(label):
    with (ROOT/('VM_PE09_'+label+'_v13.csv')).open(encoding='utf8') as stream:
        return [{k:float(v) for k,v in row.items() if k not in ('design','metric')}
                | dict(design=row.get('design','')) for row in csv.DictReader(stream)]


def render():
    payload = json.dumps([load('POWER'),load('FIXED')],separators=(',',':')).replace('<',r'\u003c')
    return PAGE.replace('__DATA__',payload)


PAGE = """<!doctype html>
<html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ValidaMétodo · Potência sob censura</title>
<style>
*{box-sizing:border-box}body{background:#f4f6f5;color:#132f35;font:16px/1.45 system-ui;margin:0}
main{max-width:1190px;margin:auto;padding:32px 24px}header{border-top:4px solid #006d61;padding-top:16px}
small{display:block;color:#446267;font-size:13px}header small{font-weight:700;letter-spacing:.09em}
h1{font-size:clamp(26px,4vw,40px);line-height:1.15;letter-spacing:-.04em;margin:12px 0}
h2{font-size:21px;margin:22px 0 4px}p{max-width:86ch;margin:8px 0 16px}
section{display:flex;gap:12px;flex-wrap:wrap}label{font-size:14px;font-weight:600;display:grid;gap:6px}
select{font:inherit;color:inherit;max-width:100%;padding:10px 14px;border-radius:8px;border:1px solid #9eb4b2;background:white}
.wrap{overflow:auto;border-radius:12px;border:1px solid #ccdad8;background:white}
table{border-collapse:collapse;width:100%;min-width:790px;text-align:left;font-variant-numeric:tabular-nums}
th,td{padding:12px 15px;border-bottom:1px solid #e2eae9;vertical-align:middle}
thead{background:#163e45;color:white;font-size:14px}tbody th{width:18%}td{width:20.5%}
tr:last-child>*{border:0}tbody tr:hover{background:#f3fcf9}
.track{position:relative;height:7px;background:#e1eae8;border-radius:5px;margin:8px 0}
.bar,.ci,.mark{position:absolute;left:0;height:100%;border-radius:4px}
.bar{background:#4aad99}.ci{border:2px solid #17383e;height:11px;top:-2px;background:#fff9}
.mark{border-left:2px solid #ad431c;top:-4px;height:15px}
strong{font-size:18px;color:#005c50}footer{font-size:14px;color:#35565d;margin-top:17px}
@media(max-width:650px){main{padding:18px 12px}label{width:100%}th,td{padding:10px}tbody th{position:sticky;left:0;background:white}}
</style>
<main><header><small>VALIDAMÉTODO &nbsp; / &nbsp; PE-09 V13 &nbsp; / &nbsp; ESTUDO SINTÉTICO</small>
<h1>Detecção da variância entre grupos</h1>
<p>O teste avalia se a variância entre grupos é zero. Escolha o valor verdadeiro na simulação e compare a frequência de rejeição em 1.000 estudos por cenário.</p></header>
<section><label>Variância verdadeira entre grupos<select id="truth">
<option value="0">0 · hipótese verdadeira</option><option value="0.01">0,01 · efeito pequeno</option>
<option selected value="0.1">0,10</option><option value="0.5">0,50</option></select></label>
<label>Distribuição das leituras<select id="mode">
<option value="0">Média de 20 por grupo</option><option value="1">Total fixo de 160</option></select></label></section>
<div aria-live="polite"><h2 id="title"></h2><p id="hint"></p></div>
<div class="wrap" tabindex="0" role="region" aria-label="Comparação dos cenários">
<table aria-labelledby="title"><thead><tr><th scope="col">Grupos e leituras</th>
<th scope="col">5% de censura</th><th scope="col">10% de censura</th><th scope="col">20% de censura</th><th scope="col">30% de censura</th>
</tr></thead><tbody id="grid"></tbody></table></div>
<footer><p>O traço escuro indica o intervalo binomial exato de 95% para a taxa de rejeição, condicionado ao corte. A calibração usa 1.999 simulações independentes da avaliação em cada desenho e limite. A incerteza do corte não está incluída.</p>
<p id="design"></p>
<p>As taxas de censura são alvos. Cada linha reutiliza os mesmos estudos entre os quatro limites. As falhas permanecem no denominador. O painel mostra a calibração padronizada. Consulte o relatório para o bootstrap adaptativo por estudo. Sem parecer de conformidade.</p></footer></main>
<script>
const data=__DATA__;
const el=id=>document.getElementById(id);
const pct=x=>(100*x).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
function draw(){
 const b=Number(el('truth').value),fixed=Number(el('mode').value);
 const rows=data[fixed].filter(r=>r.truth===b);
 const scale=b?1:Math.max(.15,...rows.map(r=>r.high));
 el('title').textContent=b?'Potência estatística':'Erro de tipo I';
 el('hint').textContent=b?'Rejeitar zero significa detectar a variação simulada. Escala de 0 a 100%.':
 'Cada rejeição é um falso positivo. A linha laranja marca 5%. Escala de 0 a '+pct(scale)+'.';
 el('design').textContent=fixed?'A redistribuição mantém 160 leituras. A referência sem censura usa o teste F exato.':
 'Em grupos desbalanceados, os tamanhos alternam entre 5 e 35. Aumentar o número de grupos também aumenta o total de leituras.';
 const grouped=new Map();
 for(const row of rows){
   const key=row.groups+' × '+(fixed?row.size:row.design==='20-20'?'20':'5 ou 35');
   if(!grouped.has(key))grouped.set(key,[]);
   grouped.get(key).push(row);
 }
 el('grid').innerHTML=Array.from(grouped,([key,group])=>{
    const first=group[0];
    const detail=fixed?'Sem censura '+pct(first.uncensored_exact):first.readings+' leituras';
    const cells=group.sort((a,b)=>a.target-b.target).map(r=>
      '<td><strong>'+pct(r.rate)+'</strong><div class="track" aria-hidden="true">'+
      '<i class="bar" style="width:'+100*r.rate/scale+'%"></i>'+
      '<i class="ci" style="left:'+100*r.low/scale+'%;width:'+100*(r.high-r.low)/scale+'%"></i>'+
      (b?'':'<i class="mark" style="left:'+5/scale+'%"></i>')+'</div>'+
      '<small>IC '+pct(r.low)+' – '+pct(r.high)+'</small><small>'+r.reject+' rejeições · '+r.failed+' falha(s)</small></td>').join('');
    return '<tr><th scope="row">'+key+'<small>'+detail+'</small></th>'+cells+'</tr>';
 }).join('');
}
el('truth').onchange=draw;el('mode').onchange=draw;draw();
</script></html>"""


if __name__=='__main__':
    (ROOT/'VM_PE09_EXPLORER_v13.html').write_text(render(),encoding='utf8')
