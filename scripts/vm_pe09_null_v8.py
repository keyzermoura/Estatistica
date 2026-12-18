"""Parametric bootstrap for the zero-component test only, not an interval cutoff."""
import numpy as np
from vm_pe09_v8 import GROUPS, ICC, SEED, REPS, CUTOFF, Restricted, simulate, write

DRAWS = 19999


def lr(g,sizes,stats):
    model = Restricted(g,sizes,stats)
    return np.maximum(0,model.evaluate(0.)[0]-model.fit()[1])


def null_campaign():
    for g in GROUPS:
        for sizes in [(20,20),(5,35)]:
            # Under H0 the restricted LR is invariant to the residual scale.
            rng = np.random.default_rng([SEED+2,g,sizes[0]])
            null = np.sort(lr(g,sizes,simulate(rng,g,sizes,1.,0.,DRAWS)))
            critical = null[int(.95*(DRAWS+1))-1]
            for rho in ICC:
                rng = np.random.default_rng([SEED,g,round(1000*rho)])
                observed = lr(g,sizes,simulate(rng,g,sizes,1-rho,rho,REPS))
                yield dict(groups=g,design='%d-%d'%sizes,icc=rho,draws=DRAWS,
                           null_mass=np.mean(null==0),critical=critical,attempts=REPS,
                           nominal_reject=int((observed>CUTOFF).sum()),
                           calibrated_reject=int((observed>critical).sum()),
                           calibrated_rate=np.mean(observed>critical))


if __name__ == '__main__':
    write('VM_PE09_NULL_v8.csv',list(null_campaign()))
