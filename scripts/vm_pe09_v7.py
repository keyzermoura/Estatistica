"""PE-09 v7: paired designs, variance intervals and mean coverage."""
from concurrent.futures import ProcessPoolExecutor
from itertools import product

import numpy as np
from scipy.optimize import minimize
from scipy.stats import norm, t
from vm_pe09_v6 import likelihood, covariance, write

SEED, REPS = 172612, 500
GROUPS, ICC, RATES = (4, 8, 16), (10, 50, 80), (0, 30)
Z = norm.ppf(.975)


def simulate(groups, icc, unequal):
    rng = np.random.default_rng([SEED, groups, icc])
    sizes = np.tile([5,35] if unequal else [20,20], groups//2)
    rho = icc/100
    effects = rng.normal(size=(REPS,groups,1))*np.sqrt(rho)
    noise = rng.normal(size=(REPS,groups,35))*np.sqrt(1-rho)
    return sizes, np.where(np.arange(35)<sizes[:,None], 50+effects+noise, np.nan)


def fit(y, sizes, limit, order=96):
    fun = likelihood(y, limit, order=order, sizes=sizes)
    opt = minimize(fun, [np.nanmean(y),-.35,-.35], method='L-BFGS-B',
                   bounds=[(None,None),(-6,3),(-6,3)], options={'ftol':1e-11})
    if not opt.success:
        return 'optimizer'
    if np.any(np.abs(opt.x[1:]+1.5) >= 4.499):
        return 'boundary'
    try:
        se = np.sqrt(np.diag(covariance(fun, opt.x)))
    except np.linalg.LinAlgError:
        return 'information'
    if not np.isfinite(se).all() or (se <= 0).any():
        return 'information'
    return np.r_[opt.x,se]


def intervals(values, groups, rho):
    mu, ls, lb, sm, ss, sb = values.T
    radius = t.ppf(.975,groups-1)*sm
    yield 'mean','t',50,mu,mu-radius,mu+radius
    for name, log_sd, se, truth in [('residual',ls,ss,1-rho), ('group',lb,sb,rho)]:
        variance = np.exp(2*log_sd)
        delta = Z*2*se
        yield name,'wald',truth,variance,np.maximum(0,variance*(1-delta)),variance*(1+delta)
        with np.errstate(over='ignore'):
            yield name,'log',truth,variance,np.exp(2*log_sd-delta),np.exp(2*log_sd+delta)


def scenario(args):
    groups, icc, unequal, rate, order = args
    sizes, data = simulate(groups,icc,unequal)
    limit = 50+norm.ppf(rate/100) if rate else -1.e6
    below = data < limit
    data[below] = np.nan
    failures = dict(optimizer=0,boundary=0,information=0,insufficient=0)
    results = []
    for y in data:
        result = fit(y,sizes,limit,order) if np.isfinite(y).sum() >= 3 else 'insufficient'
        if isinstance(result,str):
            failures[result] += 1
        else:
            results.append(result)
    rows = []
    for target,method,true,estimate,lo,hi in intervals(np.asarray(results),groups,icc/100):
        valid = np.isfinite(lo) & np.isfinite(hi)
        length = hi[valid]-lo[valid]
        hits = int(((lo<=true) & (true<=hi) & valid).sum())
        n = int(valid.sum())
        p = hits/n
        rows.append(dict(groups=groups,icc=icc/100,design='5-35' if unequal else '20-20',
                         censor=rate,order=order,actual=below.sum()/(REPS*sizes.sum()),target=target,
                         method=method,truth=true,attempts=REPS,**failures,
                         nonfinite=len(results)-n,valid=n,hits=hits,coverage=p,
                         mcse=np.sqrt(p*(1-p)/n),hits_per_attempt=hits/REPS,
                         bias=estimate[valid].mean()-true,median_width=np.median(length),
                         p95_width=np.quantile(length,.95)))
    return rows


if __name__ == '__main__':
    grid = product(GROUPS,ICC,(False,True),RATES,(96,))
    with ProcessPoolExecutor(max_workers=6) as pool:
        rows = [row for batch in pool.map(scenario,grid) for row in batch]
        sensitivity = product(GROUPS,(80,),(False,True),(30,),(192,))
        check = [row for batch in pool.map(scenario,sensitivity) for row in batch]
    write('VM_PE09_VARIANCE_v7.csv',rows)
    write('VM_PE09_SENSITIVITY_v7.csv',check)
