"""Independent adaptive fitted-null validation with absolute recensoring."""
from vm_pe09_v15 import PLANS, fit, sample, generate, LIMIT, ERRORS, write, np, ProcessPoolExecutor
from vm_pe09_v12 import assess, LOOKS
from vm_pe09_v13 import simulate

COUNT = 20

def adaptive(y,sizes,rng,limit=LIMIT):
    try:
        observed,null = fit(y,sizes,limit)
    except ERRORS:
        return dict(observed=None,attempts=0,valid=0,exceed=0,lower=0.,upper=1.,
                    state='numerical',fits=0)
    previous = valid = hits = 0
    for n in LOOKS:
        _,draws = generate(rng,sizes,limit,null,n-previous)
        for draw in draws:
            try:
                value = fit(draw,sizes,limit)[0]
            except ERRORS:
                continue
            valid += 1
            hits += int(value>=observed)
        stats = assess(n,valid,hits)
        if stats['state']!='continue':
            return dict(observed=observed,**stats,fits=n)
        previous = n

def trial(task):
    g,m,i,j = task
    if m==0:
        sizes,latent = simulate(16,True,0,1,0,50)
        y = np.where(latent[j]<LIMIT,np.nan,latent[j])
    else:
        sizes = np.full(g,m)
        y = sample(g,m,i+1,np.random.default_rng([172651,*task]))
    stats = adaptive(y,sizes,np.random.default_rng([172652,*task]))
    return dict(groups=g,m=m,truth=i/100,study=j+1,**stats)

def tasks():
    return [(16,0,0,j) for j in (19,34)]+[(g,m,i,j) for j in range(COUNT)
            for g,m in PLANS for i in (0,1)]

if __name__=='__main__':
    with ProcessPoolExecutor(6) as pool:
        rows = list(pool.map(trial,tasks()))
    write('VM_PE09_BOOT_v15.csv',rows)
