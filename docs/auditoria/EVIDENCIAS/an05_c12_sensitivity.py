#!/usr/bin/env python3
"""C12 sensitivity study for AN-05 crossed Scenario B.
External exploratory REML reference; not production code.
Python 3.13.5, NumPy 2.3.5, pandas 2.2.3, SciPy 1.17.0,
statsmodels 0.14.6.
"""
import argparse, json, warnings
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

DAYS=[f"D{i+1:02}" for i in range(5)]
PARTS=[f"P{i+1:02}" for i in range(8)]
ANALYSTS=[f"A{i+1:02}" for i in range(4)]
VC={"D":"0+C(day)","P":"0+C(part)","A":"0+C(analyst)",
    "DP":"0+C(day):C(part)","DA":"0+C(day):C(analyst)",
    "PA":"0+C(part):C(analyst)","DPA":"0+C(day):C(part):C(analyst)"}
BASE={"D":.30,"P":.40,"A":.20,"DP":.15,"DA":.10,"PA":.25,"DPA":.30,"E":.08}
CONFIGS={
 "C12A_analyst_zero":{**BASE,"A":0.0},
 "C12B_interactions_zero":{**BASE,"DP":0.0,"DA":0.0,"PA":0.0,"DPA":0.0},
 "C12C_small_components":{**BASE,"A":.005,"DA":.005,"DPA":.005},
 "C12D_unequal_magnitudes":{"D":1.20,"P":.02,"A":.01,"DP":.005,"DA":.005,"PA":.005,"DPA":.005,"E":.08}
}
PATTERNS=["C10B","C10C"]
COMPONENTS=list(BASE)

def simulate(pattern, seed, var):
    rng=np.random.default_rng(seed)
    d={x:rng.normal(0,np.sqrt(var["D"])) for x in DAYS}
    p={x:rng.normal(0,np.sqrt(var["P"])) for x in PARTS}
    a={x:rng.normal(0,np.sqrt(var["A"])) for x in ANALYSTS}
    dp={(x,y):rng.normal(0,np.sqrt(var["DP"])) for x in DAYS for y in PARTS}
    da={(x,z):rng.normal(0,np.sqrt(var["DA"])) for x in DAYS for z in ANALYSTS}
    pa={(y,z):rng.normal(0,np.sqrt(var["PA"])) for y in PARTS for z in ANALYSTS}
    dpa={(x,y,z):rng.normal(0,np.sqrt(var["DPA"])) for x in DAYS for y in PARTS for z in ANALYSTS}
    rows=[]
    for i,day in enumerate(DAYS):
      for j,part in enumerate(PARTS):
       for k,analyst in enumerate(ANALYSTS):
        if pattern=="C10C" and ((j<4 and k>=2) or (j>=4 and k<2)):
            continue
        nrep=1 if (i+j+k)%7==0 else (2 if (i+2*j+k)%5==0 else 3)
        for rep in range(1,nrep+1):
          y=(10+d[day]+p[part]+a[analyst]+dp[day,part]+da[day,analyst]
             +pa[part,analyst]+dpa[day,part,analyst]
             +rng.normal(0,np.sqrt(var["E"])))
          rows.append((day,part,analyst,rep,float(y)))
    return pd.DataFrame(rows,columns=["day","part","analyst","replicate","value_mm"])

def fit_reml(df):
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        model=smf.mixedlm("value_mm ~ 1",df,groups=np.ones(len(df)),
                          re_formula="0",vc_formula=VC)
        fit=model.fit(reml=True,method="lbfgs",maxiter=1500,disp=False)
    vals=dict(zip(fit.model.exog_vc.names,map(float,fit.vcomp)))
    vals["E"]=float(fit.scale)
    return bool(fit.converged),vals,[str(w.message) for w in caught]

def summarize(rows, truth):
    good=[x for x in rows if x.get("converged")]
    boundary=hessian=anywarn=0
    for x in rows:
        ws=x.get("warnings",[])
        boundary+=int(any("boundary" in str(w).lower() or "singular" in str(w).lower() for w in ws))
        hessian+=int(any("not positive definite" in str(w).lower() for w in ws))
        anywarn+=int(bool(ws))
    out={"attempts":len(rows),"converged":len(good),"failed":len(rows)-len(good),
         "boundary_or_singular_warnings":boundary,
         "hessian_not_positive_definite_warnings":hessian,
         "any_warning":anywarn,"components":{}}
    for c,t in truth.items():
        v=np.array([x[c] for x in good if c in x],float)
        if len(v):
            out["components"][c]={"true_mm2":t,"n_valid":len(v),
              "mean_mm2":float(v.mean()),"bias_mm2":float(v.mean()-t),
              "relative_bias_pct":None if t==0 else float((v.mean()-t)/t*100),
              "sd_mm2":float(v.std(ddof=1)) if len(v)>1 else None,
              "p05_mm2":float(np.quantile(v,.05)),"median_mm2":float(np.median(v)),
              "p95_mm2":float(np.quantile(v,.95)),
              "estimates_below_1e-6":int((v<1e-6).sum())}
    return out

def main(outdir):
    out=Path(outdir); out.mkdir(parents=True,exist_ok=True)
    summaries={}; raw=[]
    for ci,(name,truth) in enumerate(CONFIGS.items()):
      summaries[name]={}
      reps=20 if ci<2 else 5
      for pi,pattern in enumerate(PATTERNS):
        rows=[]
        for rep in range(reps):
          seed=20261220+ci*100000+pi*10000+rep
          df=simulate(pattern,seed,truth)
          try:
            conv,vals,ws=fit_reml(df)
            row={"configuration":name,"pattern":pattern,"replication":rep+1,
                 "seed":seed,"n":len(df),"converged":conv,"warnings":ws,**vals}
          except Exception as exc:
            row={"configuration":name,"pattern":pattern,"replication":rep+1,
                 "seed":seed,"n":len(df),"converged":False,"warnings":[],
                 "error":repr(exc)}
          rows.append(row); raw.append(row)
        summaries[name][pattern]=summarize(rows,truth)
    payload={"study":"C12 variance-component sensitivity for crossed Scenario B",
      "method":"statsmodels MixedLM REML; lbfgs; maxiter 1500",
      "environment":{"python":"3.13.5","numpy":"2.3.5","pandas":"2.2.3",
                     "scipy":"1.17.0","statsmodels":"0.14.6"},
      "unit":"variance components in mm²",
      "patterns":{"C10B":"all 160 Day×Part×Analyst cells; unequal 1/2/3 replicates",
                  "C10C":"two disconnected Part–Analyst blocks; unequal 1/2/3 replicates"},
      "generating_variances_mm2":CONFIGS,"results":summaries,
      "limitations":["20 replications for C12A/C12B; only 5 for pilot C12C/C12D.",
        "One design size per pattern and one optimizer; results are exploratory.",
        "No confidence-interval coverage, hypothesis tests, bootstrap, Satterthwaite/Kenward-Roger, optimizer sensitivity or production TypeScript validation.",
        "Disconnected C10C contrasts across blocks are not supported by the observed incidence."]}
    (out/"AN05_C12_SENSITIVITY_SUMMARY.json").write_text(
      json.dumps(payload,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    pd.DataFrame(raw).to_csv(out/"AN05_C12_REPLICATIONS.csv",index=False,
                             float_format="%.12g",lineterminator="\n")
    print(json.dumps(payload,indent=2,ensure_ascii=False))

if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--output-dir",default=".")
    args=ap.parse_args()
    main(args.output_dir)
