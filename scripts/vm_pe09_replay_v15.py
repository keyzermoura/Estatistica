"""Locate v14 nonfinite studies by exact regeneration before retrying them."""
from vm_pe09_size_v14 import PLANS, COUNTS, batch, ProcessPoolExecutor, write
import numpy as np

def recover(row):
    from vm_pe09_v15 import fit, sample
    g,m,p,j,k = [int(row[key]) for key in ('groups','m','phase','start','index')]
    rng = np.random.default_rng([172640,g,m,p,j])
    for _ in range(k+1):
        y = sample(g,m,p,rng)
    return dict(**row,lr=fit(y,np.full(g,m))[0])


if __name__=='__main__':
    keys = [(g,m,p,j) for g,m in PLANS for p,n in enumerate(COUNTS) for j in range(0,n,25)]
    rows = []
    with ProcessPoolExecutor(6) as pool:
        for (g,m,p,j),part in zip(keys,pool.map(batch,keys)):
            for k,(lr,_) in enumerate(part):
                if not np.isfinite(lr):
                    rows.append(dict(groups=g,m=m,phase=p,start=j,index=k))
    write('VM_PE09_REPLAY_v15.csv',[recover(r) for r in rows])
    print(len(rows))
