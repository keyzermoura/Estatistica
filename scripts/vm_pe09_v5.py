"""PE-09 v5: synthetic factor losses and lower-censored Gaussian likelihood."""
import csv
from pathlib import Path

import numpy as np
from scipy.special import log_ndtr
from scipy.stats import norm
from scipy.optimize import minimize

ROOT = Path(__file__).resolve().parents[1] / 'docs/auditoria'
SEED, REPS = 172609, 5000
RATES = (5, 10, 20, 25, 30)
FACTORS = ('analyst', 'day', 'lot')


def summary(errors):
    return dict(bias=errors.mean(), mcse=errors.std(ddof=1)/np.sqrt(errors.size),
                rmse=np.sqrt(np.mean(errors**2)))


def concentration():
    # 4 analysts x 4 days x 4 lots x 2 samples per lot x 5 readings.
    a, d, l, s, _ = np.indices((4,4,4,2,5)).reshape(5,-1)
    x = np.stack((a,d,l))
    n = a.size
    means = 50 + (a-1.5) + .5*(d-1.5) + .25*(l-1.5)
    rng = np.random.default_rng(SEED)
    y = means + rng.normal(size=(REPS,8))[:,2*l+s] + rng.normal(size=(REPS,n))
    priority = rng.random(y.shape)
    for j, name in enumerate(('dispersed',)+FACTORS):
        # Higher coded levels first, shared random order within ties.
        order = np.argsort(priority if j==0 else priority-x[j-1], axis=1)
        ranks = np.argsort(order,axis=1)
        for rate in RATES:
            lost = n*rate//100
            keep = ranks >= lost
            errors = (y*keep).sum(1)/(n-lost)-50
            if j == 0:
                peak = np.full(REPS, np.nan)
                absent = np.zeros(REPS,dtype=bool)
                for axis in x:
                    for level in range(4):
                        absent |= ~keep[:,axis==level].any(1)
                reference = 0.
            else:
                peak = 1-keep[:,x[j-1]==3].mean(1)
                absent = peak == 1
                effects = np.repeat(np.arange(4)-1.5,n//4)
                reference = effects[:-lost].mean()*[1,.5,.25][j-1]
            yield dict(factor=name, rate=rate, retained=n-lost, reps=REPS,
                       target_loss=peak.mean() if j else None, level_absent=absent.mean(),
                       expected_bias=reference, **summary(errors))


def censored_fit(visible, limit):
    """NaN denotes a known left-censored observation, never an unexplained loss."""
    y = np.asarray(visible,dtype=float)
    if y.ndim != 2 or not np.isfinite(limit) or np.isinf(y).any() or (y<limit).any():
        raise ValueError('Invalid observations or threshold')
    m = np.isfinite(y).sum(1)
    k = y.shape[1]-m
    delta = np.where(np.isnan(y),0.,y-limit)
    s1, s2 = delta.sum(1), (delta**2).sum(1)
    if (m<2).any() or (m*s2 <= s1**2 + 1e-12*s2).any():
        raise ValueError('Insufficient distinct uncensored observations')

    def profile(z):
        inv = (np.sqrt((z*s1)**2+4*m*s2)-z*s1)/(2*s2)
        score = k*np.exp(norm.logpdf(z)-log_ndtr(z))-m*z-inv*s1
        return inv, score

    lo, hi = np.full(m.shape,-12.), np.full(m.shape,12.)
    if (profile(lo)[1]<=0).any() or (profile(hi)[1]>=0).any():
        raise ValueError('Profile root outside validated bracket')
    for _ in range(55):
        mid = (lo+hi)/2
        positive = profile(mid)[1]>0
        lo,hi = np.where(positive,mid,lo), np.where(positive,hi,mid)
    z = (lo+hi)/2
    sigma = 1/profile(z)[0]
    return limit-z*sigma, sigma


def direct(row, limit):
    values = row[np.isfinite(row)]
    def objective(theta):
        mu, log_sd = theta
        sd = np.exp(log_sd)
        return -norm.logpdf(values,mu,sd).sum()-(row.size-values.size)*norm.logcdf(limit,mu,sd)
    fit = minimize(objective,[values.mean(),np.log(values.std())],method='Nelder-Mead',
                   options=dict(xatol=1e-9,fatol=1e-9))
    if not fit.success:
        raise RuntimeError(fit.message)
    return fit.x[0], np.exp(fit.x[1])


def censoring():
    rng = np.random.default_rng(SEED+1)
    independent = rng.normal(size=(REPS,160))
    shared = rng.normal(size=(REPS,8)).repeat(20,axis=1)
    for rho in (0.,.5):
        y = 50 + np.sqrt(1-rho)*independent + np.sqrt(rho)*shared
        for rate in RATES:
            limit = 50+norm.ppf(rate/100)
            visible = np.where(y>=limit,y,np.nan)
            mu,sd = censored_fit(visible,limit)
            error = max(np.max(np.abs(np.array(direct(row,limit))-[mu[i],sd[i]]))
                        for i,row in enumerate(visible[:5]))
            if error > 1e-5:
                raise ArithmeticError('Optimizer disagreement')
            for method, location, scale in [('visible',np.nanmean(visible,1),np.nanstd(visible,1)),
                                             ('censored',mu,sd)]:
                yield dict(rho=rho,target=rate,reps=REPS,limit=limit,
                           actual=np.isnan(visible).mean(),method=method,
                           **summary(location-50),sd_bias=scale.mean()-1,
                           sd_rmse=np.sqrt(np.mean((scale-1)**2)),
                           optimizer_error=error if method=='censored' else None)


def write(name, rows):
    with (ROOT/name).open('w',encoding='utf8',newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=rows[0],lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k: round(float(v),10) if isinstance(v,(float,np.floating)) else v
                             for k,v in row.items()})


if __name__ == '__main__':
    write('VM_PE09_CONCENTRATION_v5.csv',list(concentration()))
    write('VM_PE09_CENSORING_v5.csv',list(censoring()))
