"""PE09 v16. Paired censoring thresholds with separate fitted-null bootstrap streams."""
from concurrent.futures import ProcessPoolExecutor, as_completed
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from scipy.stats import norm
from vm_pe09_boot_v15 import adaptive, write

PRIMARY = ((24,120),(24,165))
BOUNDARY = ((32,95),(32,130))
RATES = (5,10,20,30)

def scenarios():
    for g,m in PRIMARY:
        yield g,m,30,100
    for g,m in BOUNDARY:
        for rate in RATES:
            yield g,m,rate,40

def tasks():
    return [(g,m,r,i,j) for j in range(100) for g,m,r,n in scenarios()
            if j<n for i in (0,1)]

def external(g,m,i,j):
    rng = np.random.default_rng([172660,g,m,i,j])
    b = i/100
    return rng.normal(size=(g,m))*np.sqrt(1-b)+rng.normal(size=(g,1))*np.sqrt(b)

def trial(task):
    g,m,r,i,j = task
    limit = norm.ppf(r/100)
    latent = external(g,m,i,j)
    mask = latent<limit
    y = np.where(mask,np.nan,latent)
    rng = np.random.default_rng([172661,*task])
    result = adaptive(y,np.full(g,m),rng,limit)
    return dict(groups=g,m=m,target=r,truth=i/100,study=j+1,censored=int(mask.sum()),**result)

def run(folder):
    jobs = tasks()
    folder.mkdir(exist_ok=True,parents=True)
    with ProcessPoolExecutor(10) as pool:
        futures = {pool.submit(trial,t):k for k,t in enumerate(jobs) if not (folder/str(k)).exists()}
        for f in as_completed(futures):
            tmp = folder/'next'
            tmp.write_text(json.dumps(f.result(),allow_nan=False))
            tmp.replace(folder/str(futures[f]))
    rows = [json.loads((folder/str(k)).read_text()) for k in range(len(jobs))]
    write('VM_PE09_BOOT_v16.csv',rows)

if __name__=='__main__':
    with TemporaryDirectory() as folder:
        run(Path(folder))
