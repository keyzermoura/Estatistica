#!/usr/bin/env python3
"""C11 repeated Monte Carlo assessment of C10 incomplete crossed designs.
Synthetic audit evidence only; not production code. Python 3.13.5,
NumPy 2.3.5, pandas 2.2.3, SciPy 1.17.0, statsmodels 0.14.6.
"""
import argparse, json, warnings
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

VAR={"D":.30,"P":.40,"A":.20,"DP":.15,"DA":.10,"PA":.25,"DPA":.30,"E":.08}
DAYS=[f"D{i+1:02}" for i in range(5)]
PARTS=[f"P{i+1:02}" for i in range(8)]
ANALYSTS=[f"A{i+1:02}" for i in range(4)]
VC={"D":"0+C(day)","P":"0+C(part)","A":"0+C(analyst)",
    "DP":"0+C(day):C(part)","DA":"0+C(day):C(analyst)",
    "PA":"0+C(part):C(analyst)","DPA":"0+C(day):C(part):C(analyst)"}
COMP=list(VAR)

def simulate(kind, seed):
    rng=np.random.default_rng(seed)
    d={x:rng.normal(0,np.sqrt(VAR["D"])) for x in DAYS}
    p={x:rng.normal(0,np.sqrt(VAR["P"])) for x in PARTS}
    a={x:rng.normal(0,np.sqrt(VAR["A"])) for x in ANALYSTS}
    dp={(x,y):rng.normal(0,np.sqrt(VAR["DP"])) for x in DAYS for y in PARTS}
    da={(x,z):rng.normal(0,np.sqrt(VAR["DA"])) for x in DAYS for z in ANALYSTS}
    pa={(y,z):rng.normal(0,np.sqrt(VAR["PA"])) for y in PARTS for z in ANALYSTS}
    dpa={(x,y,z):rng.normal(0,np.sqrt(VAR["DPA"])) for x in DAYS for y in PARTS for z in ANALYSTS}
    rows=[]
    for i,day in enumerate(DAYS):
      for j,part in enumerate(PARTS):
       for k,analyst in enumerate(ANALYSTS):
        if kind=="C10A" and (day,part,analyst) in {
          ("D01","P01","A01"),("D02","P03","A02"),("D03","P05","A03"),("D04","P07","A04")}:
          continue
        if kind=="C10B":
          nrep=1 if (i+j+k)%7==0 else (2 if (i+2*j+k)%5==0 else 3)
        elif kind=="C10C" and ((j<4 and k>=2) or (j>=4 and k<2)):
          continue
        else: nrep=3
        for rep in range(1,nrep+1):
          y=10+d[day]+p[part]+a[analyst]+dp[day,part]+da[day,analyst]+pa[part,analyst]+dpa[day,part,analyst]+rng.normal(0,np.sqrt(VAR["E"]))
          rows.append((day,part,analyst,rep,float(y)))
    return pd.DataFrame(rows,columns=["day","part","analyst","replicate","value_mm"])

def fit_reml(df):
    with warnings.catch_warnings(record=True) as caught:
      warnings.simplefilter("always")
      model=smf.mixedlm("value_mm ~ 1",df,groups=np.ones(len(df)),re_formula="0",vc_formula=VC)
      fit=model.fit(reml=True,method="lbfgs",maxiter=1000,disp=False)
    vals=dict(zip(fit.model.exog_vc.names,map(float,fit.vcomp)))
    vals["E"]=float(fit.scale)
    return bool(fit.converged),vals,[str(w.message) for w in caught]

def summarize(rows, reps):
    out={"replications":reps,"converged":sum(x["converged"] for x in rows),
         "failed":sum(not x["converged"] for x in rows),
         "any_warning":sum(bool(x["warnings"]) for x in rows),
         "boundary_or_singular_warning":sum(any("boundary" in w.lower() or "singular" in w.lower() for w in x["warnings"]) for x in rows),
         "hessian_not_pd_warning":sum(any("not positive definite" in w.lower() for w in x["warnings"]) for x in rows),
         "components":{}}
    for c,true in VAR.items():
      v=np.array([x[c] for x in rows if x["converged"] and c in x],float)
      out["components"][c]={"true":true,"n_valid":int(len(v)),
        "mean":float(v.mean()),"bias":float(v.mean()-true),
        "relative_bias_pct":float((v.mean()-true)/true*100),
        "sd":float(v.std(ddof=1)),"rmse":float(np.sqrt(np.mean((v-true)**2))),
        "median":float(np.median(v)),"p05":float(np.quantile(v,.05)),
        "p95":float(np.quantile(v,.95)),"boundary_lt_1e-6":int((v<1e-6).sum())}
    return out

def main(outdir,reps):
    out=Path(outdir); out.mkdir(parents=True,exist_ok=True)
    summaries={}; raw=[]
    for ki,kind in enumerate(["C10A","C10B","C10C"]):
      rows=[]
      for rep in range(reps):
        seed=20261300+ki*10000+rep
        df=simulate(kind,seed)
        try:
          conv,vals,warns=fit_reml(df)
          row={"scenario":kind,"replication":rep+1,"seed":seed,"n":len(df),
               "converged":conv,"warnings":" | ".join(warns),**vals}
        except Exception as exc:
          row={"scenario":kind,"replication":rep+1,"seed":seed,"n":len(df),
               "converged":False,"warnings":"","error":repr(exc)}
        rows.append(row); raw.append(row)
      summaries[kind]=summarize(rows,reps)
    payload={"study":"C11 repeated simulation of C10 Scenario B patterns",
      "model":"random crossed Day, Part, Analyst, Day×Part, Day×Analyst, Part×Analyst, Day×Part×Analyst and residual",
      "unit":"mm² for variance components","replications_per_pattern":reps,
      "seeds":"20261300 + scenario_index*10000 + replication_index (zero-based)",
      "generating_variances_mm2":VAR,"environment":{"python":"3.13.5","numpy":"2.3.5",
      "pandas":"2.2.3","scipy":"1.17.0","statsmodels":"0.14.6",
      "optimizer":"lbfgs","method":"REML","maxiter":1000},
      "scenarios":summaries,"limitations":[
      "Only 50 replications per pattern in the registered run; Monte Carlo uncertainty remains material.",
      "One generating variance configuration; no sensitivity grid over variance ratios or sample sizes.",
      "Convergence and warning rates are conditional on statsmodels MixedLM and this optimizer.",
      "No confidence-interval coverage, hypothesis-test size/power, Satterthwaite/Kenward-Roger, bootstrap or production TypeScript validation.",
      "Disconnected C10C contrasts across blocks are not supported by the observed incidence; variance component estimates are exploratory only."]}
    (out/"AN05_C11_MONTE_CARLO_SUMMARY.json").write_text(json.dumps(payload,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    pd.DataFrame(raw).to_csv(out/"AN05_C11_REPLICATIONS.csv",index=False,float_format="%.12g",lineterminator="\n")
    print(json.dumps(payload,indent=2,ensure_ascii=False))

if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("--output-dir",default="."); ap.add_argument("--replications",type=int,default=50)
    args=ap.parse_args()
    if args.replications<1: ap.error("--replications must be >=1")
    main(args.output_dir,args.replications)
