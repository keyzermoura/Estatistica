"""Sensitivity to quadrature order at the highest censoring target."""
import numpy as np
from scipy.stats import norm
from vm_pe09_v6 import SEED, REPS, mixed, write


def sensitivity():
    rng = np.random.default_rng(SEED)
    y = 50 + (rng.normal(size=(REPS,8,1))+rng.normal(size=(REPS,8,20)))/np.sqrt(2)
    limit = 50+norm.ppf(.3)
    # Hardest groups first, ties broken by study order.
    worst = (y < limit).sum(2).max(1)
    for i in np.argsort(-worst, kind='stable')[:25]:
        data = np.where(y[i]<limit,np.nan,y[i])
        for order in (48,96,192):
            try:
                mu, se, s, b = mixed(data,limit,order)
                yield dict(study=i+1,max_censored=worst[i],order=order,mu=mu,se=se,
                           residual_sd=s,group_sd=b,status='ok')
            except (ValueError, np.linalg.LinAlgError) as error:
                yield dict(study=i+1,max_censored=worst[i],order=order,mu=None,se=None,
                           residual_sd=None,group_sd=None,status=str(error))


if __name__ == '__main__':
    write('VM_PE09_QUADRATURE_v6.csv', list(sensitivity()))
