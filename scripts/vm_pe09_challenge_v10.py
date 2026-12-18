"""Selected near-threshold challenges, not a random agreement sample."""
import csv
from concurrent.futures import ProcessPoolExecutor

from vm_pe09_coverage_v10 import direct_check
from vm_pe09_v10 import DESIGNS, ROOT, TARGETS, table, write


def challenges():
    cuts = table()
    with (ROOT/'VM_PE09_LR_STUDIES_v10.csv').open(encoding='utf8') as stream:
        rows = list(csv.DictReader(stream))
    for g,u in DESIGNS:
        for i in TARGETS:
            cases = [r for r in rows if int(r['groups'])==g and (r['design']=='5-35')==u
                     and float(r['icc'])==i/100 and int(r['study'])>3 and r['lr_true']]
            nearest = min(cases,key=lambda r:abs(float(r['lr_true'])-float(r['cut_true'])))
            yield g,u,i,int(nearest['study'])-1,cuts[g,u]


if __name__ == '__main__':
    with ProcessPoolExecutor(max_workers=4) as pool:
        write('VM_PE09_LR_CHALLENGE_v10.csv',list(pool.map(direct_check,challenges())))
