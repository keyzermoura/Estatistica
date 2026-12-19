"""PE-09 v11: finite-look parametric bootstrap of censored likelihood ratios."""
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from scipy.stats import binomtest, norm

from vm_pe09_v10 import (SEED, DESIGNS, ERRORS, design, settings, generate, lr,
                         objective, constrained, unrestricted, statistic, write)
from vm_pe09_coverage_v10 import STUDIES
from vm_pe09_challenge_v10 import challenges

LOOKS = (199, 799, 1999)
RATES = (5, 10, 20, 30)
ALPHA = .05
MC_ERROR = .05


def assess(n, valid, exceed):
    """Simultaneous per-case bounds. Failed fits could fall on either side."""
    if n not in LOOKS or not 0 <= exceed <= valid <= n:
        raise ValueError('Invalid checkpoint or counts')
    confidence = 1-MC_ERROR/len(LOOKS)
    lo = binomtest(exceed,n).proportion_ci(confidence,method='exact').low
    hi = binomtest(exceed+n-valid,n).proportion_ci(confidence,method='exact').high
    if valid < .95*n:
        state = 'numerical'
    elif hi < ALPHA:
        state = 'reject'
    elif lo > ALPHA:
        state = 'retain'
    else:
        state = 'inconclusive' if n==LOOKS[-1] else 'continue'
    return dict(attempts=n,valid=valid,exceed=exceed,lower=lo,upper=hi,state=state)


def adaptive(y,sizes,limit,b,rng):
    fun = objective(y,sizes,limit)
    theta,free = unrestricted(fun,[np.nanmean(y),-.2,.05])
    null,fixed = constrained(fun,b,theta)
    observed = statistic(fixed,free)
    previous = valid = exceed = censored = 0
    for n in LOOKS:
        latent,samples = generate(rng,sizes,limit,null,n-previous)
        censored += int((latent<limit).sum())
        for sample in samples:
            try:
                value = lr(sample,sizes,limit,b)
            except ERRORS:
                continue
            valid += 1
            exceed += int(value>=observed)
        result = assess(n,valid,exceed)
        yield dict(observed=observed,realized=censored/(n*sizes.sum()),**result)
        if result['state']!='continue':
            break
        previous = n


def run(case):
    g,u,icc,idx,rate,kind = case
    sizes = design(g,u)
    limit = norm.ppf(rate/100)
    # Same latent studies at all limits. Preserve the v10 first look at 30%.
    rng = np.random.default_rng([SEED+1,g,int(u),icc])
    y = generate(rng,sizes,limit,settings(icc),STUDIES)[1][idx]
    seed = [SEED+2,g,int(u),icc,idx] if rate==30 else [SEED+4,g,int(u),icc,idx,rate]
    draws = np.random.default_rng(seed)
    meta = dict(panel=kind,groups=g,design='5-35' if u else '20-20',icc=icc/100,
                study=idx+1,target=rate,limit=limit,actual=1-np.isfinite(y).sum()/sizes.sum())
    try:
        return [dict(**meta,**step) for step in adaptive(y,sizes,limit,icc/100,draws)]
    except ERRORS:
        return [dict(**meta,observed=None,realized=None,attempts=0,valid=0,exceed=0,
                     lower=0.,upper=1.,state='numerical')]


def cases():
    for g,u,i,j,_ in challenges():
        yield g,u,i,j,30,'challenge'
    for rate in RATES:
        for g,u in DESIGNS:
            for i in (0,10):
                for j in range(3):
                    yield g,u,i,j,rate,'direct'


def summarize(rows):
    for panel,rate in [('challenge',30)]+[('direct',r) for r in RATES]:
        subset = [r for r in rows if r['target']==rate and r['panel']==panel]
        final = [r for r in subset if r['state']!='continue']
        totals = {s:sum(r['state']==s for r in final)
                  for s in ('reject','retain','inconclusive','numerical')}
        yield dict(panel=panel,target=rate,cases=len(final),
                   **{'stop_'+str(n):sum(r['attempts']==n for r in final) for n in LOOKS},
                   **totals,attempts=sum(r['attempts'] for r in final),
                   valid=sum(r['valid'] for r in final),maximum=LOOKS[-1]*len(final))


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=7) as pool:
        rows = [row for part in pool.map(run,cases(),chunksize=1) for row in part]
    write('VM_PE09_ADAPTIVE_v11.csv',rows)
    write('VM_PE09_PRECISION_v11.csv',list(summarize(rows)))
