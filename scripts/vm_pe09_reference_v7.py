"""Independent complete-data reference using Gaussian quadratic forms."""
import numpy as np
from scipy.stats import chi2
from vm_pe09_v7 import simulate, GROUPS, ICC, REPS, write


def residual_bounds(ss, df, alpha):
    return ss/chi2.ppf(1-alpha/2,df), ss/chi2.ppf(alpha/2,df)


def invert(means, sizes, residual, critical):
    # Q decreases in both variance components. Zero is the physical boundary.
    def q(between):
        weights = 1/(between[:,None]+residual[:,None]/sizes)
        center = (means*weights).sum(1)/weights.sum(1)
        return (weights*(means-center[:,None])**2).sum(1)

    lo = np.zeros(len(means))
    hi = ((means-means.mean(1)[:,None])**2).sum(1)/critical
    for _ in range(55):
        mid = (lo+hi)/2
        above = q(mid)>critical
        lo,hi = np.where(above,mid,lo),np.where(above,hi,mid)
    return lo


def reference(data, sizes):
    if not np.array_equal(np.isfinite(data), np.broadcast_to(
            np.arange(data.shape[2])<sizes[:,None],data.shape)):
        raise ValueError('Requires complete groups and empty padding')
    means = np.nanmean(data,axis=2)
    ss = np.nansum((data-means[:,:,None])**2,axis=(1,2))
    df = sizes.sum()-len(sizes)
    yield 'residual', *residual_bounds(ss,df,.05)
    low,high = residual_bounds(ss,df,.025)
    qlow,qhigh = chi2.ppf([.0125,.9875],len(sizes)-1)
    yield 'group', invert(means,sizes,high,qhigh), invert(means,sizes,low,qlow)


def campaign():
    for groups in GROUPS:
        for icc in ICC:
            for unequal in (False, True):
                sizes,data = simulate(groups,icc,unequal)
                for target,lo,hi in reference(data,sizes):
                    truth = icc/100 if target=='group' else 1-icc/100
                    hits = int(((lo<=truth)&(truth<=hi)).sum())
                    yield dict(groups=groups,icc=icc/100,design='5-35' if unequal else '20-20',
                               target=target,truth=truth,attempts=REPS,hits=hits,
                               coverage=hits/REPS,median_width=np.median(hi-lo),
                               p95_width=np.quantile(hi-lo,.95))


if __name__ == '__main__':
    write('VM_PE09_REFERENCE_v7.csv',list(campaign()))
