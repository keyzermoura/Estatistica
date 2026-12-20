"""PE-09 v12. Independent high-precision protocol and end-to-end null trials."""
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.stats import binomtest
from vm_pe09_v10 import (design, settings, constrained, unrestricted, objective, generate,
                         statistic, LIMIT, ERRORS, write)
from vm_pe09_coverage_v10 import studies
from vm_pe09_challenge_v10 import challenges
from vm_pe09_score_v12 import fast_lr

LOOKS = (49,199,799,1999,4999)
SEED = 172623
OUTER = 100


def assess(n,valid,k):
    if n not in LOOKS or not 0<=k<=valid<=n:
        raise ValueError('Invalid cumulative counts')
    confidence = 1-.05/len(LOOKS)
    low = binomtest(k,n).proportion_ci(confidence).low
    high = binomtest(k+n-valid,n).proportion_ci(confidence).high
    if valid<.95*n:
        state = 'numerical'
    elif high<.05:
        state = 'reject'
    elif low>.05:
        state = 'retain'
    else:
        state = 'inconclusive' if n==LOOKS[-1] else 'continue'
    return dict(attempts=n,valid=valid,exceed=k,lower=low,upper=high,state=state)


def trial(case):
    panel,g,u,i,j = case
    sizes = design(g,u)
    params = [g,int(u),i,j]
    if panel=='challenge':
        y = studies(g,u,i)[1][j]
    else:
        y = generate(np.random.default_rng([SEED,*params]),sizes,LIMIT,settings(i),1)[1][0]
    rng = np.random.default_rng([SEED+1,int(panel=='challenge'),*params])
    meta = dict(panel=panel,groups=g,design='5-35' if u else '20-20',icc=i/100,study=j+1,
                censored=int(sizes.sum()-np.isfinite(y).sum()))
    return adaptive_trial(y,sizes,LIMIT,i/100,rng,meta)


def adaptive_trial(y,sizes,limit,candidate,rng,meta):
    """Run the five-look protocol under the candidate, independent of data truth."""
    try:
        fun = objective(y,sizes,limit)
        theta,free = unrestricted(fun,[np.nanmean(y),-.2,.05])
        null,fixed = constrained(fun,candidate,theta)
        observed = statistic(fixed,free)
    except ERRORS:
        return [dict(**meta,observed=None,attempts=0,valid=0,exceed=0,
                     lower=0.,upper=1.,state='numerical')]
    path = []
    previous = valid = k = 0
    for n in LOOKS:
        _,samples = generate(rng,sizes,limit,null,n-previous)
        for sample in samples:
            try:
                value = fast_lr(sample,sizes,limit,candidate)
            except ERRORS:
                continue
            valid += 1
            k += int(value>=observed)
        row = assess(n,valid,k)
        path.append(dict(**meta,observed=observed,**row))
        if row['state']!='continue':
            break
        previous = n
    return path


def cases():
    for g,u,i,j,_ in challenges():
        yield 'challenge',g,u,i,j
    for j in range(OUTER):
        for i in (0,10):
            for u in (False,True):
                yield 'null',8,u,i,j


def summary(rows):
    final = [r for r in rows if r['state']!='continue']
    for panel,i,u in [('challenge',None,None)]+[('null',i,u) for i in (0,.1) for u in (False,True)]:
        group = [r for r in final if r['panel']==panel and
                 (i is None or (r['icc']==i and (r['design']=='5-35')==u))]
        states = {s:sum(r['state']==s for r in group)
                  for s in ('reject','retain','inconclusive','numerical')}
        uncertainty = {}
        if panel=='null':
            k,n = states['reject'],len(group)
            ci = binomtest(k,n).proportion_ci()
            uncertainty = dict(type1=k/n,low=ci.low,high=ci.high,
                               unresolved_upper=(n-states['retain'])/n)
        yield dict(panel=panel,icc=i,design=None if u is None else '5-35' if u else '20-20',
                   cases=len(group),**states,attempts=sum(r['attempts'] for r in group),
                   valid=sum(r['valid'] for r in group),type1=uncertainty.get('type1'),
                   low=uncertainty.get('low'),high=uncertainty.get('high'),
                   unresolved_upper=uncertainty.get('unresolved_upper'))


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=7) as pool:
        rows = [r for path in pool.map(trial,cases()) for r in path]
    write('VM_PE09_PATHS_v12.csv',rows)
    write('VM_PE09_ERROR_v12.csv',list(summary(rows)))
