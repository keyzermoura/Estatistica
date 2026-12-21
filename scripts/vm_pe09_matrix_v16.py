"""Audit adaptive outcomes separately from two independent cut-off calibrations."""
import json
from scipy.stats import binomtest
from vm_pe09_matrix_v14 import read, write, ROOT, classify
from vm_pe09_v16 import scenarios, BOUNDARY, RATES

def index(rows):
    result = {}
    for r in rows:
        key = (int(r['groups']),int(r['m']),int(r['target']),float(r['truth']))
        bucket = result.setdefault(key,{})
        j = int(r['study'])
        if j in bucket or r['state'] not in ('reject','retain','inconclusive','numerical'):
            raise ValueError('Duplicate or unfinished trial')
        bucket[j] = r
    expected = {(g,m,r,t):set(range(1,n+1)) for g,m,r,n in scenarios() for t in (0,.01)}
    if expected!={k:set(v) for k,v in result.items()}:
        raise ValueError('Unexpected study grid')
    return result

def interval(k,n):
    ci = binomtest(k,n).proportion_ci()
    return ci.low,ci.high

def summary(rows):
    n = len(rows)
    counts = {s:sum(r['state']==s for r in rows) for s in
              ('reject','retain','inconclusive','numerical')}
    k = counts['reject']
    low,high = interval(k,n)
    unresolved = n-k-counts['retain']
    return dict(n=n,**counts,rate=k/n,low=low,high=high,unresolved=unresolved,
                possible=(k+unresolved)/n,possibleHigh=interval(k+unresolved,n)[1],
                attempts=sum(int(r['attempts']) for r in rows),
                valid=sum(int(r['valid']) for r in rows))

def decision(null,power,goal):
    if null['numerical'] or power['numerical']:
        return 'rever ajuste'
    if not null['low']<=.05<=null['high']:
        return 'rever erro I'
    if power['low']>=goal:
        return 'atingida'
    if power['possibleHigh']<goal:
        return 'insuficiente'
    return 'inconclusiva'

def calibration(data,g,m,rate,goal):
    rows = [r for r in data if (int(r['groups']),int(r['m']),int(r.get('target',30)))==(g,m,rate)]
    pairs = {(int(r['rep']),float(r['truth'])):r for r in rows}
    if len(rows)!=4 or len(pairs)!=4:
        raise ValueError('Expected two complete runs')
    decisions = [classify(pairs[i,0],pairs[i,.01],goal) for i in (1,2)]
    if any(r['valid']!=r['calibration'] for r in rows):
        status = 'rever calibração'
    elif any(d.startswith('rever') for d in decisions):
        status = 'revisar'
    else:
        status = decisions[0] if decisions[0]==decisions[1] else 'inconclusiva'
    return dict(grid=status,gridA=float(pairs[1,.01]['rate']),gridB=float(pairs[2,.01]['rate']),
                gridFloor=min(float(pairs[i,.01]['low']) for i in (1,2)))

def matrix(groups):
    data = read('SIZE_v15')+read('SIZE_v16')
    for g,m,r,n in scenarios():
        goal = .80 if m in (95,120) else .90
        null,power = [summary(groups[g,m,r,t].values()) for t in (0,.01)]
        base = calibration(data,g,m,r,goal)
        state = decision(null,power,goal)
        yield dict(groups=g,m=m,target=r,goal=goal,**base,adaptive=state,
                   confirmed=state==base['grid']=='atingida',
                   **{prefix+'_'+k:v for prefix,stats in [('null',null),('power',power)]
                      for k,v in stats.items()})

def paired(groups):
    for g,m in BOUNDARY:
        for t in (0,.01):
            base = groups[g,m,30,t]
            for rate in RATES[:-1]:
                current = groups[g,m,rate,t]
                gain = loss = open_pairs = 0
                for j in base:
                    a,b = base[j]['state'],current[j]['state']
                    if {a,b}-{'reject','retain'}:
                        open_pairs += 1
                    elif a!=b:
                        gain += int(b=='reject')
                        loss += int(a=='reject')
                yield dict(groups=g,m=m,truth=t,target=rate,reference=30,
                           decisive=len(base)-open_pairs,unresolved=open_pairs,
                           only_current=gain,only_reference=loss)

if __name__=='__main__':
    groups = index(read('BOOT_v16'))
    rows = list(matrix(groups))
    write('VM_PE09_MATRIX_v16.csv',rows)
    write('VM_PE09_PAIRED_v16.csv',list(paired(groups)))
    path = ROOT.parents[1]/'src/pages/steps/power-v16.json'
    path.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
