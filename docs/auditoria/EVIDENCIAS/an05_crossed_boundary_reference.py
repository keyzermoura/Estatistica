#!/usr/bin/env python3
"""Balanced crossed Day x Part x Analyst AN-05 reference (scenario B).

Pure Python standard-library calculator and deterministic synthetic fixture generator.
Not production code; supports only complete balanced designs with equal replication.
"""
import argparse
import csv
import json
import math
from pathlib import Path

class XorShift32:
    def __init__(self, seed):
        self.state = seed & 0xFFFFFFFF
    def uniform(self):
        x = self.state
        x ^= (x << 13) & 0xFFFFFFFF
        x ^= x >> 17
        x ^= (x << 5) & 0xFFFFFFFF
        self.state = x & 0xFFFFFFFF
        return (self.state + 0.5) / 4294967296.0
    def normal(self):
        u1, u2 = self.uniform(), self.uniform()
        return math.sqrt(-2.0 * math.log(u1)) * math.cos(2.0 * math.pi * u2)

def generate(seed=20261209, d=5, p=8, a=4, r=3):
    # Variances in mm^2; fully crossed random-effects scenario B.
    v = {"day": .30, "part": .40, "analyst": .20,
         "day_part": .15, "day_analyst": .10, "part_analyst": .25,
         "day_part_analyst": 0.0, "repeatability": .08}
    rng = XorShift32(seed)
    days = [f"D{i+1:02d}" for i in range(d)]
    parts = [f"P{i+1:02d}" for i in range(p)]
    analysts = [f"A{i+1:02d}" for i in range(a)]
    eff_d = {i:rng.normal()*math.sqrt(v["day"]) for i in days}
    eff_p = {j:rng.normal()*math.sqrt(v["part"]) for j in parts}
    eff_a = {k:rng.normal()*math.sqrt(v["analyst"]) for k in analysts}
    eff_dp = {(i,j):rng.normal()*math.sqrt(v["day_part"]) for i in days for j in parts}
    eff_da = {(i,k):rng.normal()*math.sqrt(v["day_analyst"]) for i in days for k in analysts}
    eff_pa = {(j,k):rng.normal()*math.sqrt(v["part_analyst"]) for j in parts for k in analysts}
    eff_dpa = {(i,j,k):rng.normal()*math.sqrt(v["day_part_analyst"])
               for i in days for j in parts for k in analysts}
    rows=[]
    for i in days:
        for j in parts:
            for k in analysts:
                for rep in range(1,r+1):
                    y=(10.0+eff_d[i]+eff_p[j]+eff_a[k]+eff_dp[i,j]+eff_da[i,k]+
                       eff_pa[j,k]+eff_dpa[i,j,k]+rng.normal()*math.sqrt(v["repeatability"]))
                    rows.append({"dia":i,"peca":j,"analista":k,"replica":rep,"valor_mm":y})
    return rows, v

def calculate(rows):
    days=sorted({x["dia"] for x in rows})
    parts=sorted({x["peca"] for x in rows})
    analysts=sorted({x["analista"] for x in rows})
    cells={(i,j,k):[] for i in days for j in parts for k in analysts}
    for x in rows: cells[x["dia"],x["peca"],x["analista"]].append(float(x["valor_mm"]))
    d,p,a=len(days),len(parts),len(analysts)
    counts={len(v) for v in cells.values()}
    if len(counts)!=1 or not counts or next(iter(counts))<2:
        raise ValueError("Requires complete balanced cells with at least two replicates.")
    r=next(iter(counts))
    if len(rows)!=d*p*a*r: raise ValueError("Incomplete or duplicated design.")
    mean=lambda xs: (lambda values: sum(values)/len(values))(list(xs))
    grand=mean([y for vals in cells.values() for y in vals])
    md={i:mean([y for (ii,j,k),vs in cells.items() if ii==i for y in vs]) for i in days}
    mp={j:mean([y for (i,jj,k),vs in cells.items() if jj==j for y in vs]) for j in parts}
    ma={k:mean([y for (i,j,kk),vs in cells.items() if kk==k for y in vs]) for k in analysts}
    mdp={(i,j):mean(cells[i,j,k][q] for k in analysts for q in range(r)) for i in days for j in parts}
    mda={(i,k):mean(cells[i,j,k][q] for j in parts for q in range(r)) for i in days for k in analysts}
    mpa={(j,k):mean(cells[i,j,k][q] for i in days for q in range(r)) for j in parts for k in analysts}
    mdpa={key:mean(vals) for key,vals in cells.items()}
    ss={}
    ss["day"]=p*a*r*sum((md[i]-grand)**2 for i in days)
    ss["part"]=d*a*r*sum((mp[j]-grand)**2 for j in parts)
    ss["analyst"]=d*p*r*sum((ma[k]-grand)**2 for k in analysts)
    ss["day_part"]=a*r*sum((mdp[i,j]-md[i]-mp[j]+grand)**2 for i in days for j in parts)
    ss["day_analyst"]=p*r*sum((mda[i,k]-md[i]-ma[k]+grand)**2 for i in days for k in analysts)
    ss["part_analyst"]=d*r*sum((mpa[j,k]-mp[j]-ma[k]+grand)**2 for j in parts for k in analysts)
    ss["day_part_analyst"]=r*sum((mdpa[i,j,k]-mdp[i,j]-mda[i,k]-mpa[j,k]+md[i]+mp[j]+ma[k]-grand)**2
                                  for i in days for j in parts for k in analysts)
    ss["error"]=sum((y-mdpa[key])**2 for key,vals in cells.items() for y in vals)
    df={"day":d-1,"part":p-1,"analyst":a-1,
        "day_part":(d-1)*(p-1),"day_analyst":(d-1)*(a-1),
        "part_analyst":(p-1)*(a-1),"day_part_analyst":(d-1)*(p-1)*(a-1),
        "error":d*p*a*(r-1)}
    df["total"]=d*p*a*r-1
    ms={k:ss[k]/df[k] for k in ss}
    comp={
      "repeatability":ms["error"],
      "day_part_analyst":(ms["day_part_analyst"]-ms["error"])/r,
      "day_part":(ms["day_part"]-ms["day_part_analyst"])/(a*r),
      "day_analyst":(ms["day_analyst"]-ms["day_part_analyst"])/(p*r),
      "part_analyst":(ms["part_analyst"]-ms["day_part_analyst"])/(d*r),
      "day":(ms["day"]-ms["day_part"]-ms["day_analyst"]+ms["day_part_analyst"])/(a*p*r),
      "part":(ms["part"]-ms["day_part"]-ms["part_analyst"]+ms["day_part_analyst"])/(d*a*r),
      "analyst":(ms["analyst"]-ms["day_analyst"]-ms["part_analyst"]+ms["day_part_analyst"])/(d*p*r)
    }
    return {"n":len(rows),"design":{"days":d,"parts":p,"analysts":a,"replicates":r},
            "degrees_of_freedom":df,"sum_of_squares":ss,"mean_squares":ms,
            "raw_moment_variance_components_mm2":comp,
            "ss_identity_abs_error":abs(sum(ss.values())-sum((y-grand)**2 for vals in cells.values() for y in vals))}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--output-dir",default=".")
    args=ap.parse_args()
    out=Path(args.output_dir); out.mkdir(parents=True,exist_ok=True)
    rows,variances=generate()
    with (out/"AN05_C09_INTERACAO_TRIPLA_ZERO.csv").open("w",newline="",encoding="utf-8") as f:
        w=csv.DictWriter(f,fieldnames=["dia","peca","analista","replica","valor_mm"],lineterminator="\n")
        w.writeheader()
        for x in rows: w.writerow({**x,"valor_mm":f'{x["valor_mm"]:.12f}'})
    result=calculate(rows)
    result.update({"fixture":"C09","seed":20261209,"generating_variances_mm2":variances,
                   "scope":"Synthetic balanced scenario B control; no CI/production validation."})
    (out/"AN05_C09_REFERENCE_OUTPUT.json").write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(json.dumps(result,indent=2,ensure_ascii=False))
if __name__=="__main__": main()
