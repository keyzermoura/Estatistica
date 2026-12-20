"""Research eligibility at ICC 1%. Never modifies individual study decisions."""
import csv
import json
from vm_pe09_v5 import ROOT, write

def read(name):
    with (ROOT/('VM_PE09_'+name+'.csv')).open(encoding='utf8') as f:
        return list(csv.DictReader(f))

def classify(null,power,goal):
    if not (float(null['low'])<=.05<=float(null['high'])):
        return 'rever erro I'
    if any(int(r['failed']) for r in (null,power)):
        return 'rever ajuste'
    if float(power['low'])>=goal:
        return 'atingida'
    if float(power['high'])<goal:
        return 'insuficiente'
    return 'inconclusiva'

def key(r):
    return (int(r['groups']),r['design'],int(r['target']))

def matrix():
    calibration = {key(r):int(r['draws'])-int(r['valid']) for r in read('NULL_v13')}
    checks = {key(r):r for r in read('CHECK_v14') if float(r['truth'])==.01}
    for name in ('SIZE_v14','POWER_v13'):
        rows = read(name)
        for r in rows:
            if 'per_group' in r:
                r['design'] = r['per_group']+'-'+r['per_group']
        nulls = {key(r):r for r in rows if float(r['truth'])==0}
        for p in rows:
            if float(p['truth'])!=.01:
                continue
            g,d,t = key(p)
            n = nulls[key(p)]
            a = checks.get(key(p))
            lost = int(p['calibration'])-int(p['valid']) if 'valid' in p else calibration[key(p)]
            yield dict(groups=g,design=d,target=t,total=g*sum(map(int,d.split('-')))//2,
                       source=name,type1=float(n['rate']),power=float(p['rate']),
                       calibrationLost=lost,failures=int(n['failed'])+int(p['failed']),
                       low=float(p['low']),high=float(p['high']),
                       goal80=classify(n,p,.8),goal90=classify(n,p,.9),
                       bootstrap=int(a['studies']) if a else None,
                       rejected=int(a['reject']) if a else None,
                       unresolved=int(a['inconclusive'])+int(a['numerical']) if a else None)

if __name__=='__main__':
    rows = list(matrix())
    write('VM_PE09_MATRIX_v14.csv',rows)
    path = ROOT.parents[1]/'src/pages/steps/power-v14.json'
    path.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
