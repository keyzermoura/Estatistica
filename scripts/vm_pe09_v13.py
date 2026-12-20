"""PE-09 v13. Independent calibration and validation of the censored LR at b=0."""
from concurrent.futures import ProcessPoolExecutor
from itertools import product
from math import ceil

import numpy as np
from scipy.stats import norm, binomtest
from vm_pe09_v10 import design, settings, DESIGNS, ERRORS, write, CUTOFF
from vm_pe09_score_v12 import fast_lr

SEED, CAL, N = 172626, 1999, 1000
RATES, TRUE = (5,10,20,30), (0,1,10,50)


def simulate(g,u,i,phase,block,n):
    # Share latent normal variates between thresholds, designs and alternatives.
    # Separate seeds for calibration, validation and direct bootstrap.
    sizes = design(g,u)
    rng = np.random.default_rng([SEED,phase,g,block])
    mu,ls,b = settings(i)
    intercept = rng.normal(size=(n,g,1))*np.sqrt(b)
    errors = rng.normal(size=(n,g,35))*np.exp(ls)
    y = mu+intercept+errors
    y[:,np.arange(35)>=sizes[:,None]] = np.nan
    return sizes,y


def batch(args):
    g,u,i,phase,j,n = args
    sizes,latent = simulate(g,u,i,phase,j,n)
    return evaluate(sizes,latent,(g,u,i,phase))


def evaluate(sizes,latent,key):
    n = len(latent)
    result = []
    for rate in RATES:
        limit = norm.ppf(rate/100)
        data = np.where(latent<limit,np.nan,latent)
        lr = np.full(n,np.nan)
        for k,sample in enumerate(data):
            try:
                lr[k] = fast_lr(sample,sizes,limit,0.)
            except ERRORS:
                continue
        result.append(((*key,rate),lr,(latent<limit).sum((1,2))))
    return result


def tasks():
    for phase,count in enumerate([CAL,N]):
        for j in range(0,count,50):
            for g,u in DESIGNS:
                for i in ((0,) if phase==0 else TRUE):
                    yield g,u,i,phase,j,min(50,count-j)


def cutoff(null):
    valid = np.sort(null[np.isfinite(null)])
    rank = ceil(.95*(len(valid)+1))
    if len(valid)<.95*len(null) or rank>len(valid):
        raise ArithmeticError('Insufficient null replicates')
    return valid[rank-1]


def estimate(x,c,denominator):
    valid = np.isfinite(x)
    hits = int((valid & (x>c)).sum())
    ci = binomtest(hits,denominator).proportion_ci()
    return dict(reject=hits,rate=hits/denominator,low=ci.low,high=ci.high,
                nonreject=int((valid & (x<=c)).sum()),failed=int((~valid).sum()))


def summarize(data):
    cuts,rows,paired = [],[],[]
    for (g,u),rate in product(DESIGNS,RATES):
        base = dict(groups=g,design='5-35' if u else '20-20',readings=g*20,target=rate)
        null = data[g,u,0,0,rate][:,0]
        c = cutoff(null)
        cuts.append(dict(**base,draws=len(null),valid=int(np.isfinite(null).sum()),
                         critical=c,zero_count=int((null==0).sum())))
        for i in TRUE:
            sample = data[g,u,i,1,rate]
            x = sample[:,0]
            observed = estimate(x,c,N)
            rows.append(dict(**base,truth=i/100,metric='type1' if not i else 'power',
                             attempts=N,actual=sample[:,1].mean()/(20*g),critical=c,
                             **observed,standard_reject=int((x>CUTOFF).sum())))
            if rate==5:
                continue
            ref = data[g,u,i,1,5][:,0]
            ref_cut = cutoff(data[g,u,0,0,5][:,0])
            both = np.isfinite(ref)&np.isfinite(x)
            difference = (x[both]>c).astype(int)-(ref[both]>ref_cut).astype(int)
            paired.append(dict(**base,truth=i/100,paired=len(difference),
                               only_current=int((difference==1).sum()),
                               only_5=int((difference==-1).sum()),
                               delta=difference.mean(),
                               mcse=difference.std(ddof=1)/np.sqrt(len(difference))))
    return cuts,rows,paired


def collect(worker,work,workers=7):
    data = {}
    with ProcessPoolExecutor(max_workers=workers) as pool:
        for result in pool.map(worker,work):
            for key,lr,counts in result:
                data.setdefault(key,[]).append(np.column_stack([lr,counts]))
    return {k:np.vstack(parts) for k,parts in data.items()}


if __name__=='__main__':
    data = collect(batch,tasks())
    for name,rows in zip(('NULL','POWER','PAIRED'),summarize(data)):
        write('VM_PE09_'+name+'_v13.csv',rows)
