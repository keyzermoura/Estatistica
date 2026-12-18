"""PE-09 v8 pilot. ML profile of the group variance under known left censoring."""
from concurrent.futures import ProcessPoolExecutor
from itertools import product

import numpy as np
from scipy.optimize import minimize, brentq
from scipy.stats import norm
from vm_pe09_v6 import likelihood, write
from vm_pe09_v8 import CUTOFF, SEED

N = 100


def censored_profile(y, sizes, limit):
    # The Gaussian quadrature formula at sd=0 integrates a constant exactly.
    fun = likelihood(y,limit,order=96,sizes=sizes)
    def objective(theta):
        mu,ls,b = theta
        return fun([mu,ls,.5*np.log(b) if b>0 else -np.inf])

    def optimize(f,x,bounds):
        fit = minimize(f,x,method='L-BFGS-B',bounds=bounds,options={'ftol':1e-11})
        if not fit.success or abs(fit.x[1]+1.5)>=4.499:
            raise ArithmeticError('Unresolved nuisance optimum')
        return fit

    bounds = [(None,None),(-6,3)]
    null = optimize(lambda x: objective([*x,0.]),[np.nanmean(y),0.],bounds)
    alt = optimize(objective,[*null.x,.02],bounds+[(0.,None)])
    if alt.fun < null.fun-1e-9:
        start,estimate,minimum = alt.x[:2],alt.x[2],alt.fun
    else:
        start,estimate,minimum = null.x,0.,null.fun

    def gap(b):
        value = null.fun if b==0 else optimize(lambda x: objective([*x,b]),start,bounds).fun
        if value < minimum-1e-5:
            raise ArithmeticError('Profile improved on joint optimum')
        return 2*(value-minimum)-CUTOFF

    lo = 0. if gap(0.)<=0 else brentq(gap,0.,estimate,xtol=1e-7)
    upper = max(2*estimate,.1)
    while gap(upper)<0:
        upper *= 2
        if upper>1e4:
            raise ArithmeticError('Unbracketed upper bound')
    hi = brentq(gap,estimate,upper,xtol=1e-7)
    return estimate,lo,hi


def pilot(args):
    rho,unequal = args
    rng = np.random.default_rng([SEED+1,round(1000*rho)])
    sizes = np.tile([5,35] if unequal else [20,20],4)
    limit = norm.ppf(.3)
    y = rng.normal(size=(N,8,1))*np.sqrt(rho)+rng.normal(size=(N,8,35))*np.sqrt(1-rho)
    y[(np.arange(35)>=sizes[:,None]) | (y<limit)] = np.nan
    results = []
    for study in y:
        try:
            results.append(censored_profile(study,sizes,limit))
        except (ArithmeticError,ValueError):
            continue
    est,lo,hi = np.asarray(results).T
    hits = int(((lo<=rho)&(rho<=hi)).sum())
    return dict(groups=8,design='5-35' if unequal else '20-20',icc=rho,
                actual=1-np.isfinite(y).sum()/(N*sizes.sum()),attempts=N,valid=len(est),
                fitted_zero=int((est==0).sum()),includes_zero=int((lo==0).sum()),
                hits=hits,coverage=hits/len(est),hits_per_attempt=hits/N,
                median_width=np.median(hi-lo))


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=6) as pool:
        rows = list(pool.map(pilot,product((0,.01,.1),(False,True))))
    write('VM_PE09_CENSORED_v8.csv',rows)
