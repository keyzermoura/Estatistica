"""Independent finite-difference refits and exact sequential operating probabilities."""
import numpy as np
from scipy.stats import binom
from vm_pe09_v10 import (LIMIT, ERRORS, lr, generate, design, settings, write)
from vm_pe09_v12 import SEED, LOOKS, fast_lr
from vm_pe09_stopping_v11 import operating as prior


def regions(n):
    x = np.arange(n+1)
    tail = .05/(2*len(LOOKS))
    return binom.cdf(x,n,.05)<tail, binom.sf(x-1,n,.05)<tail


def operating(p):
    remaining = np.ones(1)
    reject = retain = cost = 0.
    previous = 0
    for n in LOOKS:
        delta = n-previous
        cost += delta*remaining.sum()
        mass = np.convolve(remaining,binom.pmf(np.arange(delta+1),delta,p))
        left,right = regions(n)
        reject += mass[left].sum()
        retain += mass[right].sum()
        remaining = np.where(left|right,0.,mass)
        previous = n
    old = prior(p)
    return dict(tail=p,old_inconclusive=old['inconclusive'],inconclusive=remaining.sum(),
                reject=reject,retain=retain,wrong_side=(reject if p>=.05 else 0.)+
                (retain if p<=.05 else 0.),old_expected=old['expected_attempts'],expected=cost)


def audit():
    for g in (4,8,16):
        for u in (False,True):
            sizes = design(g,u)
            for i in (0,1,10,50):
                rng = np.random.default_rng([SEED+2,g,int(u),i])
                _,samples = generate(rng,sizes,LIMIT,settings(i),10)
                errors = []
                for y in samples:
                    try:
                        errors.append(abs(lr(y,sizes,LIMIT,i/100)-fast_lr(y,sizes,LIMIT,i/100)))
                    except ERRORS:
                        continue
                yield dict(groups=g,design='5-35' if u else '20-20',icc=i/100,
                           attempts=len(samples),valid=len(errors),max_error=max(errors),
                           median_error=np.median(errors))


def paired():
    import csv
    from vm_pe09_v5 import ROOT
    def finals(file):
        with (ROOT/file).open(encoding='utf8') as stream:
            return {(r['groups'],r['design'],r['icc'],r['study']):r
                    for r in csv.DictReader(stream)
                    if r['panel']=='challenge' and r['state']!='continue'}
    old = finals('VM_PE09_ADAPTIVE_v11.csv')
    new = finals('VM_PE09_PATHS_v12.csv')
    if len(old)!=24 or old.keys()!=new.keys():
        raise ValueError('Unmatched challenge studies')
    for key,a in old.items():
        b = new[key]
        yield dict(groups=key[0],design=key[1],icc=key[2],study=key[3],
                   old_state=a['state'],new_state=b['state'],
                   old_attempts=a['attempts'],new_attempts=b['attempts'],
                   old_width=float(a['upper'])-float(a['lower']),
                   new_width=float(b['upper'])-float(b['lower']))


if __name__=='__main__':
    write('VM_PE09_PAIRED_v12.csv',list(paired()))
    grid = (0.,.01,.02,.03,.04,.045,.049,.05,.051,.055,.06,.07,.08,.1,.2,.5,1.)
    write('VM_PE09_STOPPING_v12.csv',[operating(p) for p in grid])
    write('VM_PE09_SCORE_v12.csv',list(audit()))
