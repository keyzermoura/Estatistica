"""Expand fitted-null bootstrap to severely unequal group sizes."""
from concurrent.futures import ProcessPoolExecutor
from vm_pe09_direct_v13 import trial, summary, write

CASES = ((8,True,30),(16,True,30),(8,True,5),(16,True,5))
COUNT = 60

def tasks():
    return [(g,u,r,i,j) for j in range(COUNT) for g,u,r in CASES for i in (0,1)]

if __name__=='__main__':
    with ProcessPoolExecutor(max_workers=9) as pool:
        rows = list(pool.map(trial,tasks()))
    write('VM_PE09_DIRECT_v14.csv',rows)
    write('VM_PE09_CHECK_v14.csv',list(summary(rows,CASES,(0,1))))
