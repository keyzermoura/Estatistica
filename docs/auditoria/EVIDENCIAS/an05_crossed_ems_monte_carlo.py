#!/usr/bin/env python3
"""Monte Carlo check of crossed Day x Part x Analyst EMS (AN-05 scenario B).

Requires NumPy. This is an independent audit script, not production code.
"""
import json
import numpy as np

def main():
    simulations, seed = 20000, 20261201
    d, p, a, r = 3, 4, 3, 2
    v = {"D": .30, "P": .40, "A": .20, "DP": .15,
         "DA": .10, "PA": .25, "DPA": .30, "E": .08}
    rng = np.random.default_rng(seed)
    y = (
        rng.normal(0, np.sqrt(v["D"]), (simulations,d,1,1,1))
        + rng.normal(0, np.sqrt(v["P"]), (simulations,1,p,1,1))
        + rng.normal(0, np.sqrt(v["A"]), (simulations,1,1,a,1))
        + rng.normal(0, np.sqrt(v["DP"]), (simulations,d,p,1,1))
        + rng.normal(0, np.sqrt(v["DA"]), (simulations,d,1,a,1))
        + rng.normal(0, np.sqrt(v["PA"]), (simulations,1,p,a,1))
        + rng.normal(0, np.sqrt(v["DPA"]), (simulations,d,p,a,1))
        + rng.normal(0, np.sqrt(v["E"]), (simulations,d,p,a,r))
    )
    grand = y.mean(axis=(1,2,3,4))
    md = y.mean(axis=(2,3,4))
    mp = y.mean(axis=(1,3,4))
    ma = y.mean(axis=(1,2,4))
    mdp = y.mean(axis=(3,4))
    mda = y.mean(axis=(2,4))
    mpa = y.mean(axis=(1,4))
    mdpa = y.mean(axis=4)
    ss = {
        "D": p*a*r*np.sum((md-grand[:,None])**2,axis=1),
        "P": d*a*r*np.sum((mp-grand[:,None])**2,axis=1),
        "A": d*p*r*np.sum((ma-grand[:,None])**2,axis=1),
        "DP": a*r*np.sum((mdp-md[:,:,None]-mp[:,None,:]+grand[:,None,None])**2,axis=(1,2)),
        "DA": p*r*np.sum((mda-md[:,:,None]-ma[:,None,:]+grand[:,None,None])**2,axis=(1,2)),
        "PA": d*r*np.sum((mpa-mp[:,:,None]-ma[:,None,:]+grand[:,None,None])**2,axis=(1,2)),
        "DPA": r*np.sum((mdpa-mdp[:,:,:,None]-mda[:,:,None,:]-mpa[:,None,:,:]
                         +md[:,:,None,None]+mp[:,None,:,None]+ma[:,None,None,:]
                         -grand[:,None,None,None])**2,axis=(1,2,3)),
        "E": np.sum((y-mdpa[:,:,:,:,None])**2,axis=(1,2,3,4))
    }
    dfs = {"D":d-1,"P":p-1,"A":a-1,"DP":(d-1)*(p-1),
           "DA":(d-1)*(a-1),"PA":(p-1)*(a-1),
           "DPA":(d-1)*(p-1)*(a-1),"E":d*p*a*(r-1)}
    observed = {k:float(np.mean(ss[k]/dfs[k])) for k in ss}
    theoretical = {
        "E":v["E"],
        "DPA":v["E"]+r*v["DPA"],
        "DP":v["E"]+r*v["DPA"]+a*r*v["DP"],
        "DA":v["E"]+r*v["DPA"]+p*r*v["DA"],
        "PA":v["E"]+r*v["DPA"]+d*r*v["PA"],
        "D":v["E"]+r*v["DPA"]+a*r*v["DP"]+p*r*v["DA"]+a*p*r*v["D"],
        "P":v["E"]+r*v["DPA"]+a*r*v["DP"]+d*r*v["PA"]+a*d*r*v["P"],
        "A":v["E"]+r*v["DPA"]+p*r*v["DA"]+d*r*v["PA"]+d*p*r*v["A"]
    }
    print(json.dumps({
        "simulations":simulations,"seed":seed,
        "design":{"days":d,"parts":p,"analysts":a,"replicates":r},
        "generating_variances_mm2":v,
        "observed_mean_ms_mm2":observed,
        "theoretical_ems_mm2":theoretical,
        "absolute_differences_mm2":{k:abs(observed[k]-theoretical[k]) for k in observed},
        "scope":"Preliminary EMS check only; not CI or production validation."
    },indent=2))
if __name__=="__main__":
    main()
