"""Independent coverage and inversion of censored group-variance LR tests."""
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache

import numpy as np
from scipy.optimize import brentq

from vm_pe09_v10 import (SEED, LIMIT, CUTOFF, DESIGNS, ANCHORS, TARGETS, ERRORS,
                         constrained, unrestricted, statistic, objective, generate,
                         settings, design, fitted_bootstrap, table, write)

STUDIES, ENDPOINTS = 200, 25


class Profile:
    def __init__(self,y,sizes,limit):
        self.fun = objective(y,sizes,limit)
        self.theta,self.minimum = unrestricted(self.fun,[np.nanmean(y),-.2,.05])
        self.at = lru_cache(maxsize=256)(self._at)

    def _at(self,b):
        fixed,value = constrained(self.fun,b,self.theta)
        fraction = b/(b+np.exp(2*fixed[1]))
        return statistic(value,self.minimum),fraction

    def gap(self,b,cuts=None):
        dev,rho = self.at(b)
        critical = CUTOFF if cuts is None else np.interp(100*rho,ANCHORS,cuts)
        return dev-critical

    def interval(self,cuts=None):
        # Connected acceptance component containing the fitted maximum.
        center = self.theta[2]
        def gap(b):
            return self.gap(b,cuts)
        if gap(center)>0:
            raise ArithmeticError('Fitted value rejected')
        lo = 0. if gap(0.)<=0 else brentq(gap,0.,center,xtol=1e-7)
        hi = max(.10,2*center)
        while gap(hi)<=0:
            hi *= 2
            if hi>1e4:
                raise ArithmeticError('No upper bracket')
        return lo,brentq(gap,center,hi,xtol=1e-7)


def studies(g,u,icc):
    sizes = design(g,u)
    rng = np.random.default_rng([SEED+1,g,int(u),icc])
    return sizes,generate(rng,sizes,LIMIT,settings(icc),STUDIES)[1]


def evaluate(args):
    g,u,icc,cuts,first = args
    sizes,data = studies(g,u,icc)
    truth = icc/100
    rows = []
    for i in range(first,first+25):
        y = data[i]
        row = dict(groups=g,design='5-35' if u else '20-20',icc=truth,study=i+1,
                   censored=int(sizes.sum()-np.isfinite(y).sum()),estimate=None,
                   lr_zero=None,lr_true=None,cut_true=None,standard=None,calibrated=None,
                   standard_lo=None,standard_hi=None,calibrated_lo=None,calibrated_hi=None)
        rows.append(row)
        try:
            p = Profile(y,sizes,LIMIT)
            zero = p.at(0.)[0]
            dev,fraction = p.at(truth)
            critical = np.interp(100*fraction,ANCHORS,cuts)
            row.update(estimate=p.theta[2],lr_zero=zero,lr_true=dev,cut_true=critical,
                       standard=int(dev<=CUTOFF),calibrated=int(dev<=critical))
        except ERRORS:
            continue
        if i<ENDPOINTS:
            for name,threshold in [('standard',None),('calibrated',cuts)]:
                try:
                    lo,hi = p.interval(threshold)
                except ERRORS:
                    continue
                row[name+'_lo'],row[name+'_hi'] = lo,hi
    return rows


def summarize(rows,thresholds):
    for g,u in DESIGNS:
        for icc in TARGETS:
            design_name = '5-35' if u else '20-20'
            subset = [r for r in rows if (r['groups'],r['design'],r['icc'])==(g,design_name,icc/100)]
            valid = [r for r in subset if r['standard'] is not None]
            for method in ('standard','calibrated'):
                critical = CUTOFF if method=='standard' else thresholds[g,u][0]
                hits = sum(r[method] for r in valid)
                pairs = [r for r in valid if r[method+'_lo'] is not None]
                widths = [r[method+'_hi']-r[method+'_lo'] for r in pairs]
                mismatch = sum((r[method+'_lo']<=r['icc']<=r[method+'_hi'])!=r[method] for r in pairs)
                p = hits/len(valid)
                yield dict(groups=g,design=design_name,icc=icc/100,method=method,
                           attempts=len(subset),valid=len(valid),hits=hits,coverage=p,
                           hits_per_attempt=hits/len(subset),mcse=np.sqrt(p*(1-p)/len(valid)),
                           fitted_zero=sum(r['estimate']==0 for r in valid),
                           reject_zero=sum(r['lr_zero']>critical for r in valid),
                           intervals=len(pairs),median_width=np.median(widths),
                           mismatch=mismatch)


def direct_check(args):
    g,u,icc,idx,cuts = args
    sizes,y = studies(g,u,icc)
    rng = np.random.default_rng([SEED+2,g,int(u),icc,idx])
    row = fitted_bootstrap(y[idx],sizes,LIMIT,icc/100,rng,199)
    p = Profile(y[idx],sizes,LIMIT)
    critical = np.interp(100*p.at(icc/100)[1],ANCHORS,cuts)
    return dict(groups=g,design='5-35' if u else '20-20',icc=icc/100,study=idx+1,
                interpolated=critical,agree=int((row['observed']<=critical)==
                                               (row['observed']<=row['critical'])),**row)


if __name__ == '__main__':
    thresholds = table()
    with ProcessPoolExecutor(max_workers=6) as pool:
        tasks = [(g,u,i,thresholds[g,u],first) for first in range(0,STUDIES,25)
                 for g,u in DESIGNS for i in TARGETS]
        rows = [r for batch in pool.map(evaluate,tasks) for r in batch]
        write('VM_PE09_LR_STUDIES_v10.csv',rows)
        write('VM_PE09_LR_COVERAGE_v10.csv',list(summarize(rows,thresholds)))
        checks = [(g,u,i,j,thresholds[g,u]) for g,u in DESIGNS
                  for i in (0,10) for j in range(3)]
        write('VM_PE09_LR_DIRECT_v10.csv',list(pool.map(direct_check,checks)))
