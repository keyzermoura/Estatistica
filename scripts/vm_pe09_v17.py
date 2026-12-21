"""Prospective external precision under v16 pilot rates, independent confirmation."""
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
from concurrent.futures import ProcessPoolExecutor, as_completed
import json
import numpy as np
from scipy.stats import beta, binom
from vm_pe09_v16 import trial, write, PRIMARY

PILOT = {120:.85,165:.92}
BLOCK = 25

@lru_cache(None)
def widths(n):
    k = np.arange(n+1)
    lo,hi = np.zeros(n+1),np.ones(n+1)
    lo[1:] = beta.ppf(.025,k[1:],n-k[1:]+1)
    hi[:-1] = beta.isf(.025,k[:-1]+1,n-k[:-1])
    return (hi-lo)/2

def expected(n,p):
    return float(widths(n) @ binom.pmf(np.arange(n+1),n,p))

def size(p,tolerance):
    for n in range(BLOCK,5001,BLOCK):
        if expected(n,p)<=tolerance:
            return n
    raise ValueError('Precision outside search grid')

def plan():
    for g,m in PRIMARY:
        for i in (0,1):
            p,tol = (PILOT[m],.04) if i else (.05,.03)
            n = size(p,tol)
            yield dict(groups=g,m=m,truth=i/100,reference=p,tolerance=tol,studies=n,
                       expected=expected(n,p),previous=expected(n-BLOCK,p))

def tasks():
    design = list(plan())
    # Keep the first 100 draws exclusively for the previous pilot.
    return [(24,r['m'],30,int(r['truth']*100),100+j)
            for j in range(max(r['studies'] for r in design)) for r in design if j<r['studies']]

def run(folder):
    jobs = tasks()
    write('VM_PE09_PLAN_v17.csv',list(plan()))
    folder.mkdir(exist_ok=True,parents=True)
    with ProcessPoolExecutor(10) as pool:
        futures = {pool.submit(trial,t):k for k,t in enumerate(jobs) if not (folder/str(k)).exists()}
        for f in as_completed(futures):
            tmp = folder/'next'
            tmp.write_text(json.dumps(f.result(),allow_nan=False))
            tmp.replace(folder/str(futures[f]))
    rows = [json.loads((folder/str(k)).read_text()) for k in range(len(jobs))]
    write('VM_PE09_BOOT_v17.csv',rows)

if __name__=='__main__':
    with TemporaryDirectory() as folder:
        run(Path(folder))
