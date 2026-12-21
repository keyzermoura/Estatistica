"""Extend both v15 calibration streams to the other censoring thresholds."""
from vm_pe09_v15 import campaign
from vm_pe09_v16 import BOUNDARY, RATES, norm, ProcessPoolExecutor, write

if __name__=='__main__':
    rows = []
    with ProcessPoolExecutor(4) as pool:
        for g,m in BOUNDARY:
            for rate in RATES[:-1]:
                for rep in (1,2):
                    rows.extend(dict(target=rate,**r) for r in
                                campaign(pool,g,m,rep,norm.ppf(rate/100)))
                print(g,m,rate,flush=True)
    write('VM_PE09_SIZE_v16.csv',rows)
