"""PE-09 v14. Independent LR calibration, size check and small-effect power."""
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.stats import norm
from vm_pe09_v13 import fast_lr, ERRORS, cutoff, estimate, write

PLANS = ((16,190),(16,270),(32,110),(32,150),(24,135),(24,190))
COUNTS = (1999,1500,2000)
LIMIT = norm.ppf(.30)

def batch(key):
    g,m,phase,start = key
    rng = np.random.default_rng([172640,g,m,phase,start])
    sizes = np.full(g,m)
    b = .01 if phase==2 else 0.
    results = []
    for _ in range(min(25,COUNTS[phase]-start)):
        y = rng.normal(size=(g,m))*np.sqrt(1-b)+rng.normal(size=(g,1))*np.sqrt(b)
        masked = y<LIMIT
        y[masked] = np.nan
        try:
            with np.errstate(over='raise',invalid='raise',divide='raise'):
                lr = fast_lr(y,sizes,LIMIT,0.)
        except ERRORS:
            lr = np.nan
        results.append((lr,masked.mean()))
    return results

def run(pool,g,m):
    parts = []
    for phase,n in enumerate(COUNTS):
        keys = [(g,m,phase,j) for j in range(0,n,25)]
        parts.append(np.vstack(list(pool.map(batch,keys))))
    null = parts[0][:,0]
    critical = cutoff(null)
    for i,sample in enumerate(parts[1:]):
        yield dict(groups=g,per_group=m,total=g*m,target=30,truth=i/100,
                   calibration=len(null),valid=int(np.isfinite(null).sum()),
                   critical=critical,actual=sample[:,1].mean(),attempts=len(sample),
                   **estimate(sample[:,0],critical,len(sample)))

if __name__=='__main__':
    rows = []
    with ProcessPoolExecutor(max_workers=6) as pool:
        for g,m in PLANS:
            rows.extend(run(pool,g,m))
            print(g,m,rows[-1],flush=True)
    write('VM_PE09_SIZE_v14.csv',rows)
