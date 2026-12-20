"""Fitted five-look bootstrap on a prespecified paired subset of v13."""
from concurrent.futures import ProcessPoolExecutor
import csv

import numpy as np
from scipy.stats import norm, binomtest
from vm_pe09_v5 import ROOT, write
from vm_pe09_v12 import adaptive_trial
from vm_pe09_v13 import simulate, SEED

CASES = ((4,True,30),(16,False,5))
COUNT = 150


def trial(case):
    g,u,rate,i,j = case
    start = 50*(j//50)
    sizes,latent = simulate(g,u,i,1,start,50)
    limit = norm.ppf(rate/100)
    y = np.where(latent[j-start]<limit,np.nan,latent[j-start])
    rng = np.random.default_rng([SEED,2,g,int(u),rate,i,j])
    meta = dict(groups=g,design='5-35' if u else '20-20',target=rate,truth=i/100,
                study=j+1,censored=int(sizes.sum()-np.isfinite(y).sum()))
    return adaptive_trial(y,sizes,limit,0.,rng,meta)[-1]


def summary(rows,cases=CASES,effects=(0,10)):
    with (ROOT/'VM_PE09_NULL_v13.csv').open(encoding='utf8') as stream:
        cuts = {(int(r['groups']),r['design'],int(r['target'])):float(r['critical'])
                for r in csv.DictReader(stream)}
    for g,u,rate in cases:
        name = '5-35' if u else '20-20'
        for i in effects:
            batch = [r for r in rows if r['groups']==g and r['design']==name and
                     r['target']==rate and r['truth']==i/100]
            states = {s:sum(r['state']==s for r in batch)
                      for s in ('reject','retain','inconclusive','numerical')}
            k = states['reject']
            n = len(batch)
            ci = binomtest(k,n).proportion_ci()
            decisive = [r for r in batch if r['state'] in ('reject','retain')]
            same = sum((r['observed']>cuts[g,name,rate])==(r['state']=='reject') for r in decisive)
            yield dict(groups=g,design=name,target=rate,truth=i/100,studies=n,**states,
                       rate=k/n,low=ci.low,high=ci.high,decisive=len(decisive),agree=same,
                       attempts=sum(r['attempts'] for r in batch),valid=sum(r['valid'] for r in batch))


if __name__=='__main__':
    tasks = [(g,u,r,i,j) for j in range(COUNT) for g,u,r in CASES for i in (0,10)]
    with ProcessPoolExecutor(max_workers=5) as pool:
        rows = list(pool.map(trial,tasks))
    write('VM_PE09_DIRECT_v13.csv',rows)
    write('VM_PE09_CHECK_v13.csv',list(summary(rows)))
