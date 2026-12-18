"""PE-09 v9. Censored ML, residual likelihood profile and parametric bootstrap."""
from concurrent.futures import ProcessPoolExecutor
from itertools import product

import numpy as np
from scipy.optimize import brentq, minimize
from scipy.stats import norm
from vm_pe09_v6 import likelihood, write
from vm_pe09_v8 import CUTOFF

SEED, N, SUBSET, BOOT = 172616, 200, 60, 199
GRID = list(product((0,10,50), (10,30), (False,True)))
BOUNDS = [(None,None),(-6,3),(0.,None)]


def generate(rng, sizes, limit, theta, count):
    """Return latent draws and reported data. Padding is outside the sampling frame."""
    mu,ls,b = theta
    group = rng.normal(size=(count,len(sizes),1))*np.sqrt(b)
    error = rng.normal(size=(count,len(sizes),max(sizes)))*np.exp(ls)
    latent = mu+group+error
    latent[:,np.arange(max(sizes))>=sizes[:,None]] = np.nan
    return latent, np.where(latent<limit,np.nan,latent)


def objective(y,sizes,limit):
    fun = likelihood(y,limit,order=96,sizes=sizes)

    def nll(x):
        mu,ls,b = x
        return fun([mu,ls,.5*np.log(b) if b>0 else -np.inf])
    return nll


def optimize(fun,start,bounds):
    result = minimize(fun,start,method='L-BFGS-B',bounds=bounds,
                      options={'ftol':1e-11,'maxls':40})
    if not result.success or not np.isfinite(result.fun):
        raise ArithmeticError('Optimization failure')
    return result


def fit(fun,start):
    result = optimize(fun,start,BOUNDS)
    if abs(result.x[1]+1.5)>=4.499:
        raise ArithmeticError('Residual scale at numerical bound')
    return result.x,result.fun


def residual_profile(fun,theta,minimum):
    """95% LR interval for residual variance. Optimize location and group variance."""
    def gap(ls):
        opt = optimize(lambda x:fun([x[0],ls,x[1]]),theta[[0,2]],[BOUNDS[0],BOUNDS[2]])
        if opt.fun < minimum-1e-5:
            raise ArithmeticError('Joint fit not optimal')
        return 2*(opt.fun-minimum)-CUTOFF

    center = theta[1]
    ends = []
    for direction,bound in zip((-1,1),BOUNDS[1]):
        step = .15
        while True:
            edge = np.clip(center+direction*step,*BOUNDS[1])
            if gap(edge)>0:
                break
            if edge==bound:
                raise ArithmeticError('Unbracketed profile')
            step *= 2
        root = brentq(gap,*sorted((center,edge)),xtol=1e-7)
        ends.append(np.exp(2*root))
    return ends


def bootstrap(rng,theta,sizes,limit,count=BOOT):
    # Never recalculate the instrumental limit from a bootstrap sample.
    latent,reports = generate(rng,sizes,limit,theta,count)
    estimates = []
    for sample in reports:
        try:
            x,_ = fit(objective(sample,sizes,limit),theta)
            estimates.append([np.exp(2*x[1]),x[2]])
        except (ValueError,ArithmeticError):
            continue
    rates = (latent<limit).sum((1,2))/sizes.sum()
    if len(estimates) < .95*count:
        return len(estimates),rates,None
    return len(estimates),rates,np.quantile(estimates,[.025,.975],axis=0)


def batch(args):
    (icc,rate,unequal),first,last = args
    sizes = np.tile([5,35] if unequal else [20,20],4)
    limit = norm.ppf(rate/100)
    rho = icc/100
    truth = (0.,.5*np.log(1-rho),rho)
    # Share latent studies between thresholds, not the bootstrap random streams.
    rng = np.random.default_rng([SEED,icc,int(unequal)])
    latent,reports = generate(rng,sizes,limit,truth,N)
    rows = []
    for i in range(first,last):
        y = reports[i]
        row = dict(icc=rho,target=rate,design='5-35' if unequal else '20-20',study=i+1,
                   limit=limit,actual=(latent[i]<limit).sum()/sizes.sum(),residual=None,
                   group=None,profile_lo=None,profile_hi=None,draws=0,refits=0,
                   rate_mean=None,rate_sd=None,residual_lo=None,residual_hi=None,
                   group_lo=None,group_hi=None)
        rows.append(row)
        try:
            fun = objective(y,sizes,limit)
            theta,value = fit(fun,[np.nanmean(y),-.2,.05])
        except (ArithmeticError,ValueError):
            continue
        row.update(residual=np.exp(2*theta[1]),group=theta[2])
        try:
            row['profile_lo'],row['profile_hi'] = residual_profile(fun,theta,value)
        except (ArithmeticError,ValueError):
            pass
        if i<SUBSET:
            boot_rng = np.random.default_rng([SEED+1,icc,rate,int(unequal),i])
            valid,rates,limits = bootstrap(boot_rng,theta,sizes,limit)
            row.update(draws=BOOT,refits=valid,rate_mean=rates.mean(),rate_sd=rates.std(ddof=1))
            if limits is not None:
                row['residual_lo'],row['group_lo'] = limits[0]
                row['residual_hi'],row['group_hi'] = limits[1]
    return rows


def summarize(rows):
    for icc,rate,unequal in GRID:
        design = '5-35' if unequal else '20-20'
        scenario = [r for r in rows if (r['icc'],r['target'],r['design'])==(icc/100,rate,design)]
        for method,key,count in [('profile','profile',N),('profile_subset','profile',SUBSET),
                                 ('percentile','residual',SUBSET),('percentile','group',SUBSET)]:
            studies = scenario[:count]
            truth = icc/100 if key=='group' else 1-icc/100
            pairs = [(r[key+'_lo'],r[key+'_hi']) for r in studies if r[key+'_lo'] is not None]
            lo,hi = np.asarray(pairs).T
            hits = int(((lo<=truth)&(truth<=hi)).sum())
            p = hits/len(lo)
            boot = method=='percentile'
            yield dict(icc=icc/100,target=rate,design=design,actual=np.mean([r['actual'] for r in studies]),
                       component='group' if key=='group' else 'residual',method=method,
                       attempts=count,valid=len(lo),hits=hits,coverage=p,hits_per_attempt=hits/count,
                       mcse=np.sqrt(p*(1-p)/len(lo)),median_width=np.median(hi-lo),
                       includes_zero=int((lo==0).sum()),
                       draws=sum(r['draws'] for r in studies) if boot else 0,
                       refits=sum(r['refits'] for r in studies) if boot else 0)


if __name__ == '__main__':
    tasks = [(case,i,i+10) for i in range(0,N,10) for case in GRID]
    with ProcessPoolExecutor(max_workers=6) as pool:
        rows = [row for part in pool.map(batch,tasks) for row in part]
    write('VM_PE09_STUDIES_v9.csv',rows)
    write('VM_PE09_COVERAGE_v9.csv',list(summarize(rows)))
