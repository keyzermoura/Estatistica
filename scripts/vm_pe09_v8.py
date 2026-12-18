"""PE-09 v8. Restricted likelihood for two equal-count strata of group sizes."""
from concurrent.futures import ProcessPoolExecutor
from itertools import product

import numpy as np
from scipy.special import lambertw
from scipy.stats import chi2
from vm_pe09_v5 import write

SEED, REPS, BOOT = 172613, 500, 499
GROUPS, ICC = (4, 8, 16), (0, .001, .01, .1, .5)
CUTOFF = chi2.ppf(.95, 1)
MAX_X = 12.


def statistics(rows):
    """Complete groups in alternating strata. Return W, two mean SS and squared gap."""
    if len(rows) < 4 or len(rows) % 2:
        raise ValueError('Expected an even group count >= 4')
    w, ss, centers, sizes = 0., [], [], []
    for stratum in (rows[::2], rows[1::2]):
        data = np.asarray(stratum, float)
        if data.ndim != 2 or data.shape[1] < 2 or not np.isfinite(data).all():
            raise ValueError('Incomplete or inconsistent stratum')
        means = data.mean(1)
        sizes.append(data.shape[1])
        w += np.sum((data-means[:, None])**2)
        ss.append(np.sum((means-means.mean())**2))
        centers.append(means.mean())
    return tuple(sizes), np.array([w,*ss,(centers[0]-centers[1])**2])


def simulate(rng, g, sizes, e, b, shape):
    # Independent Gaussian sufficient statistics, including the between-stratum gap.
    m = g//2
    a,c = sizes
    va,vc = b+e/a,b+e/c
    return (rng.chisquare(m*(a+c-2),shape)*e,
            rng.chisquare(m-1,shape)*va, rng.chisquare(m-1,shape)*vc,
            rng.chisquare(1,shape)*(va+vc)/m)


def golden(fun, lo, hi, steps=32):
    # Array-valued batch of independent scalar minimizations.
    p = (np.sqrt(5)-1)/2
    for _ in range(steps):
        left,right = hi-p*(hi-lo),lo+p*(hi-lo)
        take_left = fun(left) < fun(right)
        lo,hi = np.where(take_left,lo,left),np.where(take_left,right,hi)
    return (lo+hi)/2


class Restricted:
    def __init__(self, groups, sizes, stats):
        self.m = groups//2
        self.a,self.c = sizes
        self.df = self.m*sum(sizes)-1
        self.w,self.u,self.v,self.gap = map(np.asarray,stats)
        if (groups < 4 or groups%2 or min(sizes)<2 or np.any(self.w<=0)
                or any(np.any(~np.isfinite(x)) or np.any(x<0) for x in stats)):
            raise ValueError('Invalid design or insufficient within-group variation')

    def evaluate(self,x):
        # r = group variance / residual variance. Profile the common scale.
        r = np.expm1(x)/20
        a,c = r+1/self.a,r+1/self.c
        scale = (self.w+self.u/a+self.v/c+self.m*self.gap/(a+c))/self.df
        dev = self.df*np.log(scale)+(self.m-1)*np.log(a*c)+np.log(a+c)
        return dev,scale,r

    def fit(self):
        # Locate the best grid basin, refine and compare with the exact null.
        null = self.evaluate(0.)[0]
        best,x = null,np.zeros_like(null)
        step = .25
        for pos in np.arange(step,MAX_X+step,step):
            dev = self.evaluate(pos)[0]
            x,best = np.where(dev<best,pos,x),np.minimum(dev,best)
        x = golden(lambda z:self.evaluate(z)[0],np.maximum(0,x-step),x+step)
        x = np.where(self.evaluate(x)[0] >= null-1e-10,0.,x)
        if np.any(x>=MAX_X-step):
            raise ArithmeticError('Extend ratio grid')
        dev,e,r = self.evaluate(x)
        return x,dev,e,r*e

    def profile(self, cutoff=CUTOFF):
        # Project the likelihood region onto each component. For fixed ratio,
        # solve log(scale/MLE)+MLE/scale-1 = remaining deviance / df.
        x,minimum,e,b = self.fit()
        threshold = minimum+cutoff
        def outside(z):
            return self.evaluate(z)[0] > threshold
        if np.any(~outside(MAX_X)):
            raise ArithmeticError('Unbracketed profile')
        edges = []
        for end in (0., MAX_X):
            inside,other = x,np.full_like(x,end)
            for _ in range(45):
                mid = (inside+other)/2
                out = outside(mid)
                inside,other = np.where(out,inside,mid),np.where(out,mid,other)
            edges.append(np.where(outside(end),inside,end))
        def bound(z,group,upper):
            dev,scale,r = self.evaluate(z)
            slack = np.maximum(0,(threshold-dev)/self.df)
            arg = -np.exp(-1-np.maximum(slack,1e-12))
            factor = -1/lambertw(arg,0 if upper else -1).real
            # Avoid precision loss of W near its branch point.
            sign = 1 if upper else -1
            factor = np.where(slack<1e-7,1+sign*np.sqrt(2*slack)+4*slack/3,factor)
            return scale*factor*(r if group else 1)
        result = []
        for group in (False,True):
            for upper in (False,True):
                sign = -1 if upper else 1
                def objective(z):
                    return sign*bound(z,group,upper)
                z = golden(objective,*edges)
                best = np.minimum.reduce([objective(z),objective(edges[0]),objective(edges[1])])
                result.append(sign*best)
        return e,b,np.asarray(result)


def scenario(args):
    g,rho,unequal = args
    sizes = (5,35) if unequal else (20,20)
    rng = np.random.default_rng([SEED,g,round(1000*rho)])
    model = Restricted(g,sizes,simulate(rng,g,sizes,1-rho,rho,REPS))
    e,b,profile = model.profile()
    percentiles = []
    for start in range(0,REPS,50):
        idx = slice(start,start+50)
        draws = simulate(rng,g,sizes,e[idx,None],b[idx,None],(len(e[idx]),BOOT))
        _,_,er,br = Restricted(g,sizes,draws).fit()
        percentiles.append(np.vstack([np.quantile(v,[.025,.975],axis=1) for v in (er,br)]))
    bootstrap = np.hstack(percentiles)
    rows = []
    for method,limits in [('profile',profile),('percentile',bootstrap)]:
        for i,(target,truth,est) in enumerate([('residual',1-rho,e),('group',rho,b)]):
            lo,hi = limits[2*i:2*i+2]
            if not (np.isfinite(limits).all() and np.all((lo>=0)&(lo<=hi))):
                raise ArithmeticError('Invalid interval')
            hits = int(np.sum((lo<=truth)&(truth<=hi)))
            p = hits/REPS
            rows.append(dict(groups=g,icc=rho,design='%d-%d'%sizes,target=target,method=method,
                             truth=truth,attempts=REPS,boot=BOOT if method=='percentile' else 0,
                             fitted_zero=int(np.sum(est==0)),includes_zero=int(np.sum(lo==0)),
                             below=int(np.sum(hi<truth)),above=int(np.sum(lo>truth)),
                             hits=hits,coverage=p,mcse=np.sqrt(p*(1-p)/REPS),
                             bias=est.mean()-truth,median_width=np.median(hi-lo),
                             p95_width=np.quantile(hi-lo,.95)))
    return rows


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=6) as pool:
        grid = product(GROUPS,ICC,(False,True))
        rows = [row for batch in pool.map(scenario,grid) for row in batch]
    write('VM_PE09_PROFILE_v8.csv',rows)
