"""PE-09 v6. Gaussian random intercept with a known lower reporting limit."""
from functools import lru_cache

import numpy as np
from scipy.optimize import minimize
from scipy.special import log_ndtr, logsumexp, roots_hermitenorm
from scipy.stats import norm, t
from vm_pe09_v5 import censored_fit, RATES, write

SEED, REPS = 172611, 500


@lru_cache(None)
def rule(order):
    x, w = roots_hermitenorm(order)
    return x, np.log(w / np.sqrt(2*np.pi))


def likelihood(y, limit, order=48, sizes=None):
    """Negative log likelihood up to a data constant. NaN means known censoring."""
    y = np.asarray(y, float)
    if (y.ndim != 2 or min(y.shape) < 2 or not np.isfinite(limit)
            or np.isinf(y).any() or (y < limit).any() or np.isfinite(y).sum() < 3):
        raise ValueError('Invalid groups or threshold')
    m = np.isfinite(y).sum(1)
    if sizes is None:
        sizes = np.full(len(y), y.shape[1])
    sizes = np.asarray(sizes)
    if (sizes.shape != m.shape or not np.issubdtype(sizes.dtype, np.integer)
            or (sizes < 1).any() or (sizes > y.shape[1]).any()
            or (np.isfinite(y) & (np.arange(y.shape[1]) >= sizes[:,None])).any()):
        raise ValueError('Invalid group sizes or nonempty padding')
    # NaN beyond each group's size is padding, never a censored measurement.
    k = sizes-m
    avg = np.nansum(y, axis=1)/np.maximum(m, 1)
    ss = np.nansum((y-avg[:, None])**2)
    nodes, weights = rule(order)

    def objective(theta):
        mu, ls, lb = theta
        s, b = np.exp([ls, lb])
        v = s*s + m*b*b
        # Integrate observed values analytically, then take the conditional
        # expectation of the censoring probabilities over the random intercept.
        base = m.sum()*ls + .5*(ss/s**2 + np.sum(np.log(v/s**2)+m*(avg-mu)**2/v))
        if not k.any():
            return base
        center = mu + m*b*b*(avg-mu)/v
        z = (limit-center[:, None])/s - (b/np.sqrt(v))[:, None]*nodes
        return base - logsumexp(weights + k[:, None]*log_ndtr(z), axis=1).sum()
    return objective


def covariance(fun, x):
    h = 1.e-4
    steps = np.eye(x.size)*h
    info = np.array([[(fun(x+a+b)-fun(x+a-b)-fun(x-a+b)+fun(x-a-b))/(4*h*h)
                      for b in steps] for a in steps])
    np.linalg.cholesky(info)
    return np.linalg.inv(info)


def mean_se(fun, x):
    return np.sqrt(covariance(fun, x)[0, 0])


def mixed(y, limit, order=48):
    fun = likelihood(y, limit, order)
    start = [np.nanmean(y), -.35, -.35]
    fit = minimize(fun, start, method='L-BFGS-B',
                   bounds=[(None,None),(-6,3),(-6,3)], options={'ftol':1e-11})
    if not fit.success or np.any(np.abs(fit.x[1:]+1.5) >= 4.499):
        raise ValueError('Boundary or convergence failure')
    return fit.x[0], mean_se(fun, fit.x), *np.exp(fit.x[1:])


def marginal(y, limit):
    mu, sd = censored_fit(y.reshape(1,-1), limit)
    obs = y[np.isfinite(y)]
    def fun(x):
        s = np.exp(x[1])
        return (obs.size*x[1] + .5*np.sum(((obs-x[0])/s)**2)
                - (y.size-obs.size)*log_ndtr((limit-x[0])/s))
    return mu[0], mean_se(fun, np.array([mu[0], np.log(sd[0])]))


def campaign():
    rng = np.random.default_rng(SEED)
    y = 50 + (rng.normal(size=(REPS,8,1))+rng.normal(size=(REPS,8,20)))/np.sqrt(2)
    for rate in RATES:
        limit = 50+norm.ppf(rate/100)
        data = np.where(y < limit, np.nan, y)
        for model in (marginal, mixed):
            fits = []
            for study in data:
                try:
                    fits.append(model(study, limit))
                except (ValueError, np.linalg.LinAlgError):
                    continue
            result = np.asarray(fits)
            errors = result[:,0]-50
            for interval, q in [('normal', norm.ppf(.975)), ('t7', t.ppf(.975,7))]:
                if model == marginal and interval == 't7':
                    continue
                width = q*result[:,1]
                hits = int((np.abs(errors) <= width).sum())
                p = hits/len(fits)
                yield dict(rate=rate, actual=np.isnan(data).mean(), model=model.__name__,
                           interval=interval, attempts=REPS, valid=len(fits), hits=hits,
                           coverage=p, mcse=np.sqrt(p*(1-p)/len(fits)), length=2*width.mean(),
                           bias=errors.mean(), rmse=np.sqrt(np.mean(errors**2)),
                           residual_sd=result[:,2].mean() if model == mixed else None,
                           group_sd=result[:,3].mean() if model == mixed else None)


if __name__ == '__main__':
    write('VM_PE09_MIXED_v6.csv', list(campaign()))
