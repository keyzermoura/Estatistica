"""Control total readings and compare with exact balanced uncensored power."""
import csv
import numpy as np
from scipy.stats import f
from vm_pe09_v5 import ROOT
from vm_pe09_v13 import (SEED, TRUE, RATES, CAL, N, settings, cutoff, evaluate,
                         collect, estimate, write)


def exact_power(g,m,rho):
    # For normal balanced data, MS_between/MS_within is scaled central F.
    if not 0<=rho<1 or min(g,m)<2:
        raise ValueError('Invalid design')
    dist = f(g-1,g*(m-1))
    return dist.sf(dist.isf(.05)/(1+m*rho/(1-rho)))


def fixed_batch(args):
    g,i,phase,start,n = args
    sizes = np.full(g,160//g)
    rng = np.random.default_rng([SEED,3,phase,g,start])
    mu,ls,b = settings(i)
    y = mu+rng.normal(size=(n,g,1))*np.sqrt(b)+rng.normal(size=(n,g,160//g))*np.exp(ls)
    return evaluate(sizes,y,(g,i,phase))


def summarize_fixed(data):
    # Reuse the existing 8 x 20 row so it is not counted as new data.
    with (ROOT/'VM_PE09_POWER_v13.csv').open(encoding='utf8') as stream:
        prior = {(int(r['target']),float(r['truth'])):r for r in csv.DictReader(stream)
                 if r['groups']=='8' and r['design']=='20-20'}
    for g in (4,8,16):
        m = 160//g
        for rate in RATES:
            for i in TRUE:
                if g==8:
                    r = prior[rate,i/100]
                    fields = {k:r[k] for k in ('critical','reject','rate','low','high','nonreject','failed')}
                else:
                    c = cutoff(data[g,0,0,rate][:,0])
                    fields = dict(critical=c,**estimate(data[g,i,1,rate][:,0],c,N))
                yield dict(groups=g,size=m,readings=g*m,target=rate,truth=i/100,
                           attempts=N,uncensored_exact=exact_power(g,m,i/100),**fields)


if __name__=='__main__':
    jobs = [(g,i,p,j,min(50,n-j)) for p,n in enumerate((CAL,N)) for j in range(0,n,50)
            for g in (4,16) for i in ((0,) if p==0 else TRUE)]
    write('VM_PE09_FIXED_v13.csv',list(summarize_fixed(collect(fixed_batch,jobs,5))))
