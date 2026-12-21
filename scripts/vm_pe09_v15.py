"""Stable boundary LR for a zero random-intercept variance."""
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.optimize import minimize
from vm_pe09_score_v12 import score
from vm_pe09_v10 import statistic, ERRORS, generate, write
from vm_pe09_size_v14 import LIMIT, COUNTS, cutoff, estimate

PLANS = ((24,135),(24,165),(24,190),(32,150),(32,110),(32,130),(24,120),(32,95))

def fit(y,sizes,limit=LIMIT):
    if np.isfinite(y).sum()<3 or np.any(np.isfinite(y).sum(1)>sizes):
        raise ValueError('Invalid observations')
    try:
        return primary(y,sizes,limit)
    except ERRORS:
        # Independent optimizer on the same data and likelihood, including b=0.
        from vm_pe09_v9 import objective
        fun = objective(y,sizes,limit)
        bounds = [(None,None),(-6,3)]
        null = minimize(lambda x:fun([*x,0.]),[np.nanmean(y),-.1],
                        method='Powell',bounds=bounds,options=dict(xtol=1e-10,ftol=1e-13))
        theta = np.r_[null.x,0.]
        free = minimize(fun,theta,method='Powell',bounds=bounds+[(0.,None)],
                        options=dict(xtol=1e-10,ftol=1e-13))
        if not null.success or abs(null.x[1]+1.5)>=4.499:
            raise ArithmeticError('Unresolved null fit')
        if not free.success or abs(free.x[1]+1.5)>=4.499 or free.fun>null.fun+1.e-5:
            # Powell can run to the scale bound. Retry with the reference LR.
            from vm_pe09_v10 import lr
            return lr(y,sizes,limit,0.),theta
        return statistic(null.fun,free.fun),theta


def primary(y,sizes,limit=LIMIT):
    fun = score(y,sizes,limit,stable=True)
    scale = sizes.mean()
    def restricted(x):
        v,d = fun([*x,0.])
        return v,d[:2]
    def full(x):
        v,d = fun([*x[:2],x[2]/scale])
        d[2] /= scale
        return v,d
    def solve(fn,x,bounds):
        res = minimize(fn,x,jac=True,method='L-BFGS-B',bounds=bounds,
                       options=dict(ftol=1e-13,maxls=60))
        if (not res.success or abs(res.x[1]+1.5)>=4.499 or
                not np.isfinite(res.jac).all() or not np.isfinite(res.fun)):
            raise ArithmeticError('Unresolved fit')
        return res
    bounds = [(None,None),(-6,3)]
    with np.errstate(over='raise',invalid='raise',divide='raise'):
        null = solve(restricted,[np.nanmean(y),-.1],bounds)
        theta = np.r_[null.x,0.]
        free = solve(full,theta,bounds+[(0.,None)])
        return statistic(null.fun,free.fun),theta

def sample(g,m,phase,rng,limit=LIMIT):
    b = .01 if phase==2 else 0.
    y = rng.normal(size=(g,m))*np.sqrt(1-b)+rng.normal(size=(g,1))*np.sqrt(b)
    return np.where(y<limit,np.nan,y)

def batch(key):
    g,m,rep,p,j,limit = (*key,LIMIT) if len(key)==5 else key
    rng = np.random.default_rng([172650,g,m,rep,p,j])
    sizes = np.full(g,m)
    out = []
    for _ in range(min(25,COUNTS[p]-j)):
        y = sample(g,m,p,rng,limit)
        try:
            out.append(fit(y,sizes,limit)[0])
        except ERRORS:
            out.append(np.nan)
    return out

def campaign(pool,g,m,rep,limit=LIMIT):
    parts = []
    for p,n in enumerate(COUNTS):
        parts.append(np.concatenate(list(pool.map(batch,[(g,m,rep,p,j,limit) for j in range(0,n,25)]))))
    cut = cutoff(parts[0])
    for p,x in enumerate(parts[1:]):
        yield dict(groups=g,m=m,total=g*m,rep=rep,truth=p/100,critical=cut,
                   calibration=len(parts[0]),valid=int(np.isfinite(parts[0]).sum()),
                   studies=len(x),**estimate(x,cut,len(x)))

if __name__=='__main__':
    rows = []
    with ProcessPoolExecutor(7) as pool:
        for g,m in PLANS:
            for rep in (1,2):
                rows.extend(campaign(pool,g,m,rep))
                print(g,m,rep,rows[-1]['rate'],flush=True)
    write('VM_PE09_SIZE_v15.csv',rows)
