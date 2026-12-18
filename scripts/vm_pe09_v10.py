"""PE-09 v10: censored profile LR, standardized calibration and fitted bootstrap."""
import csv
from concurrent.futures import ProcessPoolExecutor
from itertools import product
from math import ceil

import numpy as np
from scipy.stats import norm, binomtest
from vm_pe09_v5 import ROOT, write
from vm_pe09_v9 import objective, fit, optimize, generate, BOUNDS, CUTOFF

SEED, B = 172618, 499
LIMIT = norm.ppf(.30)
DESIGNS = list(product((4,8,16),(False,True)))
ANCHORS = (0,1,4,10,30,60,90)
TARGETS = (0,1,10,50)
ERRORS = (ArithmeticError, ValueError)


def design(g,unequal):
    return np.tile([5,35] if unequal else [20,20],g//2)


def settings(icc):
    rho = icc/100
    return [0.,.5*np.log(1-rho),rho]


def constrained(fun,b,start):
    if b<0 or not np.isfinite(b):
        raise ValueError('Variance must be nonnegative')
    opt = optimize(lambda v:fun([*v,b]),start[:2],BOUNDS[:2])
    if abs(opt.x[1]+1.5)>=4.499:
        raise ArithmeticError('Unresolved residual scale')
    return np.r_[opt.x,b],opt.fun


def unrestricted(fun,start):
    theta,value = fit(fun,start)
    if theta[2]<1e-8:
        return constrained(fun,0.,theta)
    return theta,value


def statistic(fixed,free):
    if not np.isfinite([fixed,free]).all() or fixed<free-1.e-5:
        raise ArithmeticError('Invalid likelihood ordering')
    return max(0.,2*(fixed-free))


def lr(y,sizes,limit,b):
    fun = objective(y,sizes,limit)
    theta,free = unrestricted(fun,[np.nanmean(y),-.2,.05])
    _,fixed = constrained(fun,b,theta)
    if fixed<free-1.e-5:
        _,free = unrestricted(fun,[theta[0],theta[1],b])
    return statistic(fixed,free)


def calibrate(rng,sizes,limit,theta,count,observed=None):
    # Simulate under the candidate, not under the unrestricted optimum.
    latent,samples = generate(rng,sizes,limit,theta,count)
    values = []
    for y in samples:
        try:
            values.append(lr(y,sizes,limit,theta[2]))
        except ERRORS:
            continue
    rank = ceil(.95*(len(values)+1))
    if len(values)<.95*count or rank>len(values):
        raise ArithmeticError('Insufficient valid bootstrap replicates')
    result = dict(attempts=count,valid=len(values),critical=float(np.sort(values)[rank-1]),
                  mass_zero=np.mean(np.asarray(values)<1e-8),
                  realized=(latent<limit).sum()/(count*sizes.sum()))
    if observed is not None:
        # Conditional Monte Carlo uncertainty for the direct test, not a CI for b.
        exceed = int(np.sum(np.asarray(values)>=observed))
        band = binomtest(exceed,len(values)).proportion_ci(.95,method='exact')
        result.update(exceed=exceed,p_mc=(1+exceed)/(1+len(values)),
                      tail_low=band.low,tail_high=band.high,
                      unresolved=int(band.low<=.05<=band.high))
    return result


def fitted_bootstrap(y,sizes,limit,b,rng,count=B):
    fun = objective(y,sizes,limit)
    theta,free = unrestricted(fun,[np.nanmean(y),-.2,.05])
    null,fixed = constrained(fun,b,theta)
    observed = statistic(fixed,free)
    return dict(observed=observed,**calibrate(rng,sizes,limit,null,count,observed=observed))


def anchor(args):
    g,unequal,icc = args
    sizes = design(g,unequal)
    rng = np.random.default_rng([SEED,g,int(unequal),icc])
    return dict(groups=g,design='5-35' if unequal else '20-20',icc=icc/100,
                **calibrate(rng,sizes,LIMIT,settings(icc),B))


def table():
    with (ROOT/'VM_PE09_CUTOFF_v10.csv').open(encoding='utf8') as stream:
        rows = list(csv.DictReader(stream))
    thresholds = {}
    for g,u in DESIGNS:
        key = '5-35' if u else '20-20'
        points = sorted((float(r['icc']),float(r['critical'])) for r in rows
                        if int(r['groups'])==g and r['design']==key)
        if ([x for x,_ in points] != [i/100 for i in ANCHORS]
                or not all(np.isfinite(c) and c>0 for _,c in points)):
            raise ValueError('Incomplete or invalid calibration grid')
        thresholds[g,u] = np.array([c for _,c in points])
    return thresholds


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=6) as pool:
        rows = list(pool.map(anchor,[(*d,i) for i in ANCHORS for d in DESIGNS]))
    write('VM_PE09_CUTOFF_v10.csv',rows)
