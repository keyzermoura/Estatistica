"""Exploratory, independent replication after observing unequal type I rates."""
from vm_pe09_v13 import cutoff, estimate, collect, SEED, settings, write, fast_lr, ERRORS
import numpy as np
from scipy.stats import norm

DRAW = 4999
TEST = 2000


def run(args):
    g,phase,i,j,n = args
    limit = norm.ppf(.30)
    sizes = np.full(g,160//g)
    rng = np.random.default_rng([SEED,4,phase,g,j])
    mu,ls,b = settings(i)
    y = (mu+rng.normal(size=(n,g,1))*np.sqrt(b)
         + rng.normal(size=(n,g,160//g))*np.exp(ls))
    y[y<limit] = np.nan
    result = np.full(n,np.nan)
    for k,sample in enumerate(y):
        try:
            result[k] = fast_lr(sample,sizes,limit,0.)
        except ERRORS:
            continue
    return [((g,phase,i),result,np.isnan(y).sum((1,2)))]


def summarize(data):
    for g in (4,8,16):
        null = data[g,0,0][:,0]
        c = cutoff(null)
        for i in (0,10):
            x = data[g,1,i][:,0]
            yield dict(groups=g,size=160//g,target=30,truth=i/100,
                       draws=DRAW,valid=int(np.isfinite(null).sum()),critical=c,
                       attempts=TEST,**estimate(x,c,TEST))


if __name__=='__main__':
    jobs = [(g,p,i,j,min(50,n-j)) for p,n in enumerate((DRAW,TEST))
            for j in range(0,n,50) for g in (4,8,16) for i in ((0,) if not p else (0,10))]
    write('VM_PE09_REPEAT_v13.csv',list(summarize(collect(run,jobs,5))))
