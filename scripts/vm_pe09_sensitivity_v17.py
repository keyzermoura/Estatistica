"""Independent fixed-look check of unresolved v17 trials. Never replaces primary decisions."""
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from vm_pe09_matrix_v14 import read, write
from vm_pe09_v16 import external
from vm_pe09_v15 import fit, generate, ERRORS, LIMIT
from vm_pe09_v12 import assess, LOOKS

def recheck(row):
    if row['state']!='inconclusive':
        raise ValueError('Only unresolved trials')
    m,i,j = int(row['m']),round(float(row['truth'])*100),int(row['study'])-1
    sizes = np.full(24,m)
    latent = external(24,m,i,j)
    observed,null = fit(np.where(latent<LIMIT,np.nan,latent),sizes,LIMIT)
    if not np.isclose(observed,float(row['observed']),atol=1e-7,rtol=0):
        raise ValueError('Original LR mismatch')
    rng = np.random.default_rng([172670,24,m,i,j])
    hits = valid = 0
    n = LOOKS[-1]
    for start in range(0,n,100):
        _,samples = generate(rng,sizes,LIMIT,null,min(100,n-start))
        for y in samples:
            try:
                value = fit(y,sizes,LIMIT)[0]
            except ERRORS:
                continue
            valid += 1
            hits += int(value>=observed)
    return dict(groups=24,m=m,truth=i/100,study=j+1,original=int(row['exceed']),
                **assess(n,valid,hits))

if __name__=='__main__':
    selected = [r for r in read('BOOT_v17') if r['state']=='inconclusive']
    with ProcessPoolExecutor(5) as pool:
        write('VM_PE09_RECHECK_v17.csv',list(pool.map(recheck,selected)))
