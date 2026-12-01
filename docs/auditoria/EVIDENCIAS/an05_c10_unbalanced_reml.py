#!/usr/bin/env python3
"""C10: incomplete/unbalanced crossed Day x Part x Analyst AN-05 fixtures.
Synthetic audit evidence only; not production code. Requires numpy, pandas, statsmodels.
"""
import json, warnings, argparse
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

VAR={"D":.30,"P":.40,"A":.20,"DP":.15,"DA":.10,"PA":.25,"DPA":.30,"E":.08}

def generate(kind, seed):
    np.random.seed(seed)
    days=[f"D{i+1:02}" for i in range(5)]
    parts=[f"P{i+1:02}" for i in range(8)]
    analysts=[f"A{i+1:02}" for i in range(4)]
    eD={x:np.random.normal(0,np.sqrt(VAR["D"])) for x in days}
    eP={x:np.random.normal(0,np.sqrt(VAR["P"])) for x in parts}
    eA={x:np.random.normal(0,np.sqrt(VAR["A"])) for x in analysts}
    eDP={(x,y):np.random.normal(0,np.sqrt(VAR["DP"])) for x in days for y in parts}
    eDA={(x,z):np.random.normal(0,np.sqrt(VAR["DA"])) for x in days for z in analysts}
    ePA={(y,z):np.random.normal(0,np.sqrt(VAR["PA"])) for y in parts for z in analysts}
    eDPA={(x,y,z):np.random.normal(0,np.sqrt(VAR["DPA"])) for x in days for y in parts for z in analysts}
    rows=[]
    for i,day in enumerate(days):
      for j,part in enumerate(parts):
       for k,analyst in enumerate(analysts):
        if kind=="C10A" and (day,part,analyst) in {
          ("D01","P01","A01"),("D02","P03","A02"),("D03","P05","A03"),("D04","P07","A04")}:
          continue
        reps=1 if kind=="C10B" and (i+j+k)%7==0 else (2 if kind=="C10B" and (i+2*j+k)%5==0 else 3)
        if kind=="C10C" and ((j<4 and k>=2) or (j>=4 and k<2)):
          continue
        for rep in range(1,reps+1):
          y=10+eD[day]+eP[part]+eA[analyst]+eDP[day,part]+eDA[day,analyst]+ePA[part,analyst]+eDPA[day,part,analyst]+np.random.normal(0,np.sqrt(VAR["E"]))
          rows.append({"day":day,"part":part,"analyst":analyst,"replicate":rep,"value_mm":float(y)})
    return pd.DataFrame(rows)

def graph_components(df):
    adj={}
    for p,a in df[["part","analyst"]].drop_duplicates().itertuples(index=False):
      x,y="P:"+p,"A:"+a
      adj.setdefault(x,set()).add(y); adj.setdefault(y,set()).add(x)
    seen=set(); result=[]
    for node in adj:
      if node in seen: continue
      stack=[node]; seen.add(node); comp=[]
      while stack:
        x=stack.pop(); comp.append(x)
        for y in adj[x]:
          if y not in seen: seen.add(y); stack.append(y)
      result.append(sorted(comp))
    return result

def fit_reml(df):
    vc={"D":"0+C(day)","P":"0+C(part)","A":"0+C(analyst)",
        "DP":"0+C(day):C(part)","DA":"0+C(day):C(analyst)",
        "PA":"0+C(part):C(analyst)","DPA":"0+C(day):C(part):C(analyst)"}
    with warnings.catch_warnings(record=True) as caught:
      warnings.simplefilter("always")
      model=smf.mixedlm("value_mm ~ 1",df,groups=np.ones(len(df)),re_formula="0",vc_formula=vc)
      result=model.fit(reml=True,method="lbfgs",maxiter=2000,disp=False)
    return result,[str(w.message) for w in caught]

def main(outdir):
    out=Path(outdir); out.mkdir(parents=True,exist_ok=True); cases={}
    for kind,seed in [("C10A",20261210),("C10B",20261211),("C10C",20261212)]:
      df=generate(kind,seed)
      df.to_csv(out/f"AN05_{kind}_CENARIO_B.csv",index=False,float_format="%.12f",lineterminator="\n")
      res,warns=fit_reml(df); counts=df.groupby(["day","part","analyst"]).size().value_counts().sort_index()
      graph=graph_components(df)
      cases[kind]={"seed":seed,"n":int(len(df)),
        "observed_cells":int(df[["day","part","analyst"]].drop_duplicates().shape[0]),
        "replicate_count_distribution":{str(k):int(v) for k,v in counts.items()},
        "part_analyst_graph_components":len(graph),"graph_components":graph,
        "reml":{"software":"statsmodels MixedLM","method":"REML","optimizer":"lbfgs",
          "converged":bool(res.converged),"warnings":warns,"residual_mm2":float(res.scale),
          "variance_components_mm2":dict(zip(res.model.exog_vc.names,map(float,res.vcomp))),
          "log_likelihood":float(res.llf)},"generating_variances_mm2":VAR}
    payload={"fixture_group":"C10","model":"random crossed Day x Part x Analyst with DP, DA, PA, DPA and residual",
      "unit":"mm","synthetic_only":True,"cases":cases,"limitations":[
      "One synthetic realization per structural pattern; no coverage or bias assessment.",
      "REML convergence does not prove identifiability or inferential validity.",
      "C10C has disconnected Part-Analyst incidence and a boundary warning; interpretation must be restricted.",
      "No confidence intervals, hypothesis tests, Satterthwaite/Kenward-Roger, bootstrap, or production TypeScript validation.",
      "Balanced ANOVA moment formulas are not applied to these incomplete/unbalanced cases."]}
    (out/"AN05_C10_REML_OUTPUT.json").write_text(json.dumps(payload,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(json.dumps(payload,indent=2,ensure_ascii=False))

if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("--output-dir",default=".")
    main(ap.parse_args().output_dir)
