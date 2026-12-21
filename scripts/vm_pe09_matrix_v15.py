"""Paired audit of independent runs, with a separate small bootstrap check."""
import json
from scipy.stats import binomtest
from vm_pe09_matrix_v14 import read, ROOT, write, classify
from vm_pe09_v15 import PLANS
from vm_pe09_boot_v15 import COUNT

def select(data,g,m,truth):
    return [r for r in data if int(r['groups'])==g and int(r['m'])==m and float(r['truth'])==truth]

def audit():
    sizes,boot = read('SIZE_v15'),read('BOOT_v15')
    for g,m in PLANS:
        null,power = [select(sizes,g,m,t) for t in (0,.01)]
        if any([r['rep'] for r in rows]!=['1','2'] for rows in (null,power)):
            raise ValueError('Missing replication')
        def status(goal):
            decisions = [classify(n,p,goal) for n,p in zip(null,power)]
            if any(n['valid']!=n['calibration'] for n in null):
                return 'rever calibração'
            if 'rever ajuste' in decisions or 'rever erro I' in decisions:
                return 'revisar'
            return decisions[0] if decisions[0]==decisions[1] else 'inconclusiva'
        stats = {}
        for name,t in [('null',0),('power',.01)]:
            subset = select(boot,g,m,t)
            if len(subset)!=COUNT:
                raise ValueError('Incomplete bootstrap')
            hits = sum(r['state']=='reject' for r in subset)
            ci = binomtest(hits,COUNT).proportion_ci()
            stats[name+'Hits'] = hits
            stats[name+'Low'] = ci.low
            stats[name+'High'] = ci.high
            stats[name+'Open'] = sum(r['state'] not in ('reject','retain') for r in subset)
        yield dict(groups=g,m=m,total=g*m,error1=float(null[0]['rate']),error2=float(null[1]['rate']),
                   p1=float(power[0]['rate']),p2=float(power[1]['rate']),
                   floor=min(float(p['low']) for p in power),
                   goal80=status(.8),goal90=status(.9),count=COUNT,**stats)

if __name__=='__main__':
    data = sorted(audit(),key=lambda r:r['total'])
    write('VM_PE09_MATRIX_v15.csv',data)
    (ROOT.parents[1]/'src/pages/steps/power-v15.json').write_text(
        json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
