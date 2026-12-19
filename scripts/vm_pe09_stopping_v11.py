"""Exact finite-look operating probabilities for independent valid refits."""
import numpy as np
from scipy.stats import binom
from vm_pe09_v11 import LOOKS, MC_ERROR, ALPHA, write


def regions(n):
    hits = np.arange(n+1)
    # Invert two binomial tails independently of the Clopper-Pearson code.
    tail = MC_ERROR/(2*len(LOOKS))
    reject = binom.cdf(hits,n,ALPHA)<tail
    retain = binom.sf(hits-1,n,ALPHA)<tail
    return reject,retain


def operating(p):
    remaining = np.array([1.])
    previous = 0
    reject_prob = retain_prob = expected = 0.
    for n in LOOKS:
        delta = n-previous
        expected += delta*remaining.sum()
        mass = np.convolve(remaining,binom.pmf(np.arange(delta+1),delta,p))
        reject,retain = regions(n)
        reject_prob += mass[reject].sum()
        retain_prob += mass[retain].sum()
        remaining = np.where(reject|retain,0.,mass)
        previous = n
    wrong = ((reject_prob if p>=ALPHA else 0.)+
             (retain_prob if p<=ALPHA else 0.))
    return dict(tail_probability=p,reject=reject_prob,retain=retain_prob,
                inconclusive=remaining.sum(),wrong_side=wrong,expected_attempts=expected)


if __name__ == '__main__':
    grid = (0.,.01,.02,.03,.04,.045,.049,.05,.051,.055,.06,.07,.08,.1,.2,.5,1.)
    write('VM_PE09_STOPPING_v11.csv',[operating(p) for p in grid])
