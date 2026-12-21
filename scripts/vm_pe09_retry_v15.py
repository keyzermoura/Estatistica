"""Recover exactly the failed v14 bootstrap refits without changing the draws."""
from vm_pe09_v15 import fit, np, ProcessPoolExecutor, generate, ERRORS, write
from vm_pe09_v12 import constrained, unrestricted, objective, fast_lr, LOOKS
from vm_pe09_v13 import simulate, SEED, norm
from vm_pe09_matrix_v14 import read

def retry(r):
    g,rate,j = int(r['groups']),int(r['target']),int(r['study'])-1
    i = round(100*float(r['truth']))
    start = 50*(j//50)
    sizes,latent = simulate(g,True,i,1,start,50)
    limit = norm.ppf(rate/100)
    y = np.where(latent[j-start]<limit,np.nan,latent[j-start])
    fun = objective(y,sizes,limit)
    theta,_ = unrestricted(fun,[np.nanmean(y),-.2,.05])
    null,_ = constrained(fun,0.,theta)
    rng = np.random.default_rng([SEED,2,g,1,rate,i,j])
    rows = []
    previous = 0
    for n in LOOKS:
        _,draws = generate(rng,sizes,limit,null,n-previous)
        for k,draw in enumerate(draws):
            try:
                fast_lr(draw,sizes,limit,0.)
            except ERRORS:
                value = fit(draw,sizes,limit)[0]
                rows.append(dict(groups=g,target=rate,truth=i/100,study=j+1,
                                 attempt=previous+k+1,lr=value))
        if n==int(r['attempts']):
            break
        previous = n
    if len(rows)!=int(r['attempts'])-int(r['valid']):
        raise ValueError('Legacy replay mismatch')
    return rows

if __name__=='__main__':
    tasks = [r for r in read('DIRECT_v14') if r['attempts']!=r['valid']]
    with ProcessPoolExecutor(4) as pool:
        write('VM_PE09_RETRY_v15.csv',[r for part in pool.map(retry,tasks) for r in part])
