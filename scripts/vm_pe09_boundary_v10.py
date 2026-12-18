"""Independent replication at the zero boundary with larger calibration samples."""
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from vm_pe09_v10 import (SEED, DESIGNS, LIMIT, CUTOFF, ERRORS, design, settings,
                         generate, lr, write, table)

CALIBRATION, VALIDATION = 1999, 1000


def block(args):
    g,u,phase,block_id,count = args
    sizes = design(g,u)
    rng = np.random.default_rng([SEED+3,g,int(u),phase,block_id])
    _,samples = generate(rng,sizes,LIMIT,settings(0),count)
    values = []
    for y in samples:
        try:
            values.append(lr(y,sizes,LIMIT,0.))
        except ERRORS:
            continue
    return (g,u,phase),values


def campaign():
    thresholds = table()
    values = {(g,u,k):[] for g,u in DESIGNS for k in (0,1)}
    tasks = [(g,u,k,j,min(100,n-100*j)) for k,n in enumerate([CALIBRATION,VALIDATION])
             for j in range((n+99)//100) for g,u in DESIGNS]
    with ProcessPoolExecutor(max_workers=6) as pool:
        for key,batch in pool.map(block,tasks):
            values[key].extend(batch)
    for g,u in DESIGNS:
        train = np.sort(values[g,u,0])
        test = np.array(values[g,u,1])
        if len(train)<.95*CALIBRATION or len(test)<.95*VALIDATION:
            raise ArithmeticError('Insufficient valid samples')
        critical = train[int(np.ceil(.95*(len(train)+1)))-1]
        for method,c in [('standard',CUTOFF),('original',thresholds[g,u][0]),('expanded',critical)]:
            reject = int((test>c).sum())
            rate = reject/len(test)
            yield dict(groups=g,design='5-35' if u else '20-20',method=method,critical=c,
                       expanded_valid=len(train),attempts=VALIDATION,valid=len(test),
                       reject=reject,rate=rate,mcse=np.sqrt(rate*(1-rate)/len(test)))


if __name__ == '__main__':
    write('VM_PE09_BOUNDARY_v10.csv',list(campaign()))
