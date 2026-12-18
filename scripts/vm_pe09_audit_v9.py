"""Independent checks of the residual profile, plus paired coverage summaries."""
import csv
from math import exp, log, pi, sqrt

import numpy as np
from scipy.integrate import quad
from scipy.optimize import minimize
from scipy.special import log_ndtr
from scipy.stats import norm
from vm_pe09_v5 import ROOT, write
from vm_pe09_v6 import likelihood
from vm_pe09_v9 import GRID, N, SEED, SUBSET, CUTOFF, generate, objective, fit, residual_profile


def integrated(y,sizes,limit,x):
    # Integrate over a standard normal intercept, independently of conditional
    # Gauss-Hermite weights. Omit the same constant as the production likelihood.
    mu,ls,b = x
    sd = exp(ls)
    total = 0.
    for row,n in zip(y,sizes):
        obs = row[:n]
        obs = obs[np.isfinite(obs)]
        m = len(obs)
        center = obs.mean() if m else 0.
        ss = np.sum((obs-center)**2)
        def density(z):
            location = mu+sqrt(b)*z
            lp = -.5*(z*z+m*((center-location)/sd)**2)
            return exp(lp+(n-m)*log_ndtr((limit-location)/sd))/sqrt(2*pi)
        area,error = quad(density,-14,14,epsabs=1e-30,epsrel=1e-10)
        if not area>0 or error>1e-7*area:
            raise ArithmeticError('Integral unresolved')
        total += m*ls+.5*ss/sd**2-log(area)
    return total


def check(y,sizes,limit):
    fun = objective(y,sizes,limit)
    x,f = fit(fun,[np.nanmean(y),-.2,.05])
    lo,hi = residual_profile(fun,x,f)
    # Separate optimizer, doubled order. A signed SD permits the exact null.
    ref = likelihood(y,limit,192,sizes)
    def evaluate(z):
        return ref([z[0],z[1],log(abs(z[2])) if z[2] else -np.inf])
    def solve(fn,start):
        # A simplex seeded at a nearly zero SD can stick on the boundary.
        # Independently restart in the interior for each nuisance optimization.
        interior = np.array(start, dtype=float)
        interior[-1] = .25
        trials = [minimize(fn,x,method='Nelder-Mead',
                           options={'xatol':1e-8,'fatol':1e-10,'maxiter':1000})
                  for x in (start,interior)]
        if not all(t.success for t in trials):
            raise ArithmeticError('Independent optimizer failed')
        return min(trials,key=lambda t:t.fun).x
    z = solve(evaluate,[x[0],x[1],sqrt(x[2])])
    base = integrated(y,sizes,limit,[z[0],z[1],z[2]**2])
    gaps = []
    for bound in (lo,hi):
        ls = .5*log(bound)
        mu,sd = solve(lambda u:evaluate([u[0],ls,u[1]]),z[[0,2]])
        fixed = integrated(y,sizes,limit,[mu,ls,sd**2])
        gaps.append(2*(fixed-base)-CUTOFF)
    return dict(group=x[2],lo=lo,hi=hi,minimum_difference=f-base,
                lower_lr_error=gaps[0],upper_lr_error=gaps[1])


def audit():
    for icc,rate,unequal in GRID:
        rho = icc/100
        sizes = np.tile([5,35] if unequal else [20,20],4)
        limit = norm.ppf(rate/100)
        rng = np.random.default_rng([SEED,icc,int(unequal)])
        _,data = generate(rng,sizes,limit,(0.,.5*log(1-rho),rho),N)
        # First study and the first occurrence of maximum group censoring.
        missing = sizes-np.isfinite(data).sum(2)
        hardest = 1+np.argmax(missing[1:].max(1))
        for i in (0,hardest):
            yield dict(icc=rho,target=rate,design='5-35' if unequal else '20-20',
                       study=i+1,worst_count=missing[i].max(),**check(data[i],sizes,limit))


def paired():
    with (ROOT/'VM_PE09_STUDIES_v9.csv').open(encoding='utf8') as file:
        rows = list(csv.DictReader(file))
    for icc,rate,unequal in GRID:
        design = '5-35' if unequal else '20-20'
        sample = [r for r in rows if float(r['icc'])==icc/100 and int(r['target'])==rate
                  and r['design']==design and int(r['study'])<=SUBSET]
        if len(sample)!=SUBSET:
            raise ValueError('Unexpected paired study count')
        truth = 1-icc/100
        def hit(r,key):
            return int(float(r[key+'_lo'])<=truth<=float(r[key+'_hi']))
        ok = [r for r in sample if r['profile_lo'] and r['residual_lo']]
        diff = np.array([hit(r,'profile')-hit(r,'residual') for r in ok])
        yield dict(icc=icc/100,target=rate,design=design,paired=len(ok),
                   profile_only=int((diff>0).sum()),percentile_only=int((diff<0).sum()),
                   delta=diff.mean(),mcse=diff.std(ddof=1)/sqrt(len(diff)),
                   mean_rate=np.mean([float(r['rate_mean']) for r in ok]),
                   mean_rate_sd=np.mean([float(r['rate_sd']) for r in ok]))


if __name__ == '__main__':
    write('VM_PE09_AUDIT_v9.csv',list(audit()))
    write('VM_PE09_PAIRED_v9.csv',list(paired()))
