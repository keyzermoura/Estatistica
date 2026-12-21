"""Analytic score of the censored Gaussian likelihood in PE-09 v6."""
import numpy as np
from scipy.optimize import minimize
from scipy.special import log_ndtr, erfcx
from vm_pe09_v6 import rule
from vm_pe09_v10 import lr, statistic, ERRORS


def mills(z,cdf):
    # Avoid subtracting two large log tails when the optimizer explores tiny scales.
    left = z < -8
    out = np.empty_like(z)
    out[left] = np.sqrt(2/np.pi)/erfcx(-z[left]/np.sqrt(2))
    out[~left] = np.exp(-.5*z[~left]**2-cdf[~left])/np.sqrt(2*np.pi)
    return out


def score(y,sizes,limit,stable=False):
    # Inputs are generated internally. Outside sizes, NaN is padding.
    m = np.isfinite(y).sum(1)
    n = m.sum()
    if n<3 or (m>sizes).any():
        raise ValueError('Invalid observations')
    k = sizes-m
    avg = np.nansum(y,axis=1)/np.maximum(1,m)
    ss = np.nansum((y-avg[:,None])**2)
    nodes,weights = rule(96)
    def evaluate(theta):
        mu,ls,b = theta
        s = np.exp(ls)
        e = s*s
        v = e+m*b
        d = avg-mu
        t = e/v
        r = m*d/v
        term = m/v-r*r
        val = n*ls+.5*(ss/e+np.sum(np.log(v/e)+d*r))
        grad = np.array([-r.sum(),n-ss/e+np.sum(t-1-t*d*r),.5*term.sum()])
        # Conditional CDF argument after analytically integrating observed values.
        center = (limit-mu-(1-t)*d)/s
        if stable and b==0:
            c = log_ndtr(center)
            a = k*mills(center,c)
            val -= np.dot(k,c)
            grad[0] += a.sum()/s
            grad[1] += np.dot(a,center)
            grad[2] += np.sum(a*r/s-.5*(a*a-a*mills(center,c)-a*center)/e)
            return val,grad
        noise = np.sqrt(b/v)[:,None]*nodes
        z = center[:,None]-noise
        cdf = log_ndtr(z)
        mass = weights+k[:,None]*cdf
        peak = mass.max(1)
        prob = np.exp(mass-peak[:,None])
        total = prob.sum(1)
        val -= np.sum(peak+np.log(total))
        if stable:
            derivative = k[:,None]*(prob/total[:,None])*mills(z,cdf)
        else:
            derivative = k[:,None]*(prob/total[:,None])*np.exp(-.5*z*z-cdf)/np.sqrt(2*np.pi)
        a = derivative.sum(1)
        h = (derivative*noise).sum(1)
        grad[0] += np.sum(a*t/s)
        grad[1] -= np.sum(a*(2*(1-t)*t*d/s-center)+t*h)
        # At b=0 the expectation derivative uses half the second derivative.
        if b==0:
            grad[2] += np.sum(a*m*d/(e*s)-.5*(a*a-k*(np.exp(-.5*center**2-log_ndtr(center))**2/(2*np.pi))-a*center)/e)
        else:
            grad[2] += np.sum(a*r*t/s+.5*t*h/b)
        return val,grad
    return evaluate


def fast_lr(y,sizes,limit,b):
    fun = score(y,sizes,limit)
    def fixed(x):
        f,g = fun([*x,b])
        return f,g[:2]
    def solve(fn,x,bounds):
        result = minimize(fn,x,jac=True,method='L-BFGS-B',bounds=bounds,
                          options={'ftol':1e-11,'maxls':30})
        if not result.success or abs(result.x[1]+1.5)>=4.499:
            raise ArithmeticError('Unresolved fit')
        return result
    try:
        bounds = [(None,None),(-6,3)]
        free = solve(fun,[np.nanmean(y),-.2,.05],bounds+[(0.,None)])
        restricted = solve(fixed,free.x[:2],bounds)
        value = statistic(restricted.fun,free.fun)
        return 0. if b==0 and free.x[2]==0 else value
    except ERRORS:
        return lr(y,sizes,limit,b)
