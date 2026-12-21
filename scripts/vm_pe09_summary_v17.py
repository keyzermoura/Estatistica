"""External operating characteristics. Sensitivity scenarios never replace the primary result."""
import json
from scipy.stats import binom
from vm_pe09_v17 import plan, PRIMARY, write, tasks, PILOT, BLOCK, expected, widths
from vm_pe09_matrix_v14 import ROOT, read
from vm_pe09_matrix_v16 import summary, decision

def key(row):
    return (int(row['groups']),int(row['m']),int(row['target']),round(float(row['truth'])*100),int(row['study'])-1)

def check_key(row):
    return int(row['m']),float(row['truth']),int(row['study'])

def minimum_hits(n,goal):
    # Lower endpoint of the two-sided exact 95% interval >= goal.
    k = int(binom.ppf(.975,n,goal))+1
    while k<=n and binom.sf(k-1,n,goal)>.025:
        k += 1
    while k>0 and binom.sf(k-2,n,goal)<=.025:
        k -= 1
    return k

def worst_case():
    """First block meeting the width criterion for every rejection count."""
    for tolerance in (.03,.04):
        for n in range(BLOCK,5001,BLOCK):
            maximum = float(widths(n).max())
            if maximum<=tolerance:
                yield dict(tolerance=tolerance,studies=n,maximum=maximum,
                           previous=float(widths(n-BLOCK).max()))
                break
        else:
            raise ValueError('Width outside conservative grid')

def projections():
    # Prospective planning, conditional on the pilot, without peeking at v17.
    for design in plan():
        if not design['truth']:
            continue
        m = design['m']
        goal,p = (.8 if m==120 else .9),PILOT[m]
        for target in (0.,.8,.9):
            for n in range(design['studies'],10001,BLOCK):
                k = minimum_hits(n,goal)
                probability = float(binom.sf(k-1,n,p))
                if probability>=target and expected(n,p)<=design['tolerance']:
                    yield dict(m=m,goal=goal,reference=p,requested=target,studies=n,
                               minimum=k,probability=probability,expected=expected(n,p))
                    break
            else:
                raise ValueError('Unattainable on projection grid')

def validate(rows,checks):
    if len(rows)!=len(tasks()) or set(map(key,rows))!=set(tasks()):
        raise ValueError('Missing or duplicate external trials')
    pending = {check_key(r):r for r in rows if r['state']=='inconclusive'}
    if len(checks)!=len(pending) or set(map(check_key,checks))!=set(pending):
        raise ValueError('Unmatched rechecks')
    for row in checks:
        if row['original']!=pending[check_key(row)]['exceed']:
            raise ValueError('Wrong source trial')

def audit(rows,checks):
    validate(rows,checks)
    replacements = {check_key(r):r['state'] for r in checks}
    for design in plan():
        m,t = design['m'],design['truth']
        subset = [r for r in rows if int(r['m'])==m and float(r['truth'])==t]
        for scenario in ('primary','independent','upper'):
            revised = []
            for r in subset:
                state = r['state']
                if state=='inconclusive':
                    if scenario=='independent':
                        state = replacements[check_key(r)]
                    elif scenario=='upper':
                        state = 'reject'
                revised.append(dict(r,state=state))
            stats = summary(revised)
            half = (stats['high']-stats['low'])/2
            # Attempts in summary belong to the original protocol only.
            stats.pop('attempts')
            stats.pop('valid')
            yield dict(**design,scenario=scenario,**stats,half=half,precise=half<=design['tolerance'])

def display(data):
    for _,m in PRIMARY:
        goal = .80 if m==120 else .90
        def pack(scenario):
            pair = {r['truth']:r for r in data if r['m']==m and r['scenario']==scenario}
            null,power = pair[0],pair[.01]
            fields = ('n','reject','low','rate','high','half','precise','unresolved')
            return dict(state=decision(null,power,goal),
                        null={k:null[k] for k in fields},power={k:power[k] for k in fields})
        primary = pack('primary')
        n = primary['power']['n']
        k = minimum_hits(n,goal)
        p = next(r['reference'] for r in data if r['m']==m and r['truth']==.01)
        yield dict(m=m,goal=goal,minimum=k,assurance=float(binom.sf(k-1,n,p)),
                   primary=primary,independent=pack('independent'),upper=pack('upper'))

if __name__=='__main__':
    write('VM_PE09_CONSERVATIVE_v17.csv',list(worst_case()))
    write('VM_PE09_PROJECTION_v17.csv',list(projections()))
    data = list(audit(read('BOOT_v17'),read('RECHECK_v17')))
    write('VM_PE09_AUDIT_v17.csv',data)
    path = ROOT.parents[1]/'src/pages/steps/power-v17.json'
    path.write_text(json.dumps(list(display(data)),indent=2,ensure_ascii=False)+'\n',encoding='utf8')
