"""Monte Carlo v1. Chama o REML TypeScript e mede separadamente a cobertura de pivôs."""
import argparse
import csv
import json
from collections import Counter
from functools import lru_cache
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.optimize import brentq
from scipy.stats import chi2, f

SEED = 20261215
RUNNER = Path(__file__).with_name("vm_reml_batch.mjs")
VARIANCES = [(0., 1.), (.01, 1.), (1., 1.), (1., .01)]


@lru_cache(None)
def quantiles(p, q):
    return (chi2.ppf([.025, .975], q), chi2.ppf([.0125, .9875], q),
            chi2.ppf([.0125, .9875], p), f.ppf([.025, .975], p, q))


def spectrum(a, g):
    # Base ortonormal no complemento das médias fixas dos dois analistas.
    X = np.column_stack([a == i for i in np.unique(a)]).astype(float)
    Z = (g[:, None] == np.unique(g)).astype(float)
    K = np.linalg.qr(X, mode="complete")[0][:, X.shape[1]:]
    eig, U = np.linalg.eigh(K.T @ Z @ Z.T @ K)
    return eig, U.T @ K.T


def intervals(eig, projected):
    pos = eig > 1e-9
    p, q = int(pos.sum()), int((~pos).sum())
    if not p or not q:
        return None
    A, B, C, F = quantiles(p, q)
    sq, lam = projected[pos] ** 2, eig[pos]
    ss = float(projected[~pos] @ projected[~pos])
    if ss <= 0:
        return None
    residual = (ss / A[1], ss / A[0])

    # Inverter soma u_i²/(r + lambda_i * t). Limite inferior físico zero.
    def solve(r, target):
        def eq(t):
            return np.sum(sq / (r + lam * t)) - target
        if eq(0.) <= 0:
            return 0.
        return brentq(eq, 0., 2 * np.sum(sq) / (target * lam.min()), xtol=1e-12)

    # Projeção do conjunto simultâneo conservador. Se vazio, preservar conjunto vazio.
    hi_r, lo_r = ss / B[0], ss / B[1]
    group = (solve(hi_r, C[1]), solve(lo_r, C[0])) if sq.sum() >= lo_r * C[0] else None
    # F para a razão t/r, incluindo a possibilidade de conjunto vazio.
    ratio = (solve(1., F[1] * p * ss / q), solve(1., F[0] * p * ss / q)) if sq.sum() >= F[0] * p * ss / q else None
    return group, residual, ratio


def trial(design, vg, ve, loss, seed):
    rng = np.random.default_rng(seed)
    a = np.repeat([0, 1], 10)
    origin = np.tile(np.repeat(np.arange(5), 2), 2)
    g = origin if design == "crossed" else origin + 5 * a
    y = 50 + 2 * a + np.sqrt(vg) * rng.normal(size=10)[g] + np.sqrt(ve) * rng.normal(size=20)
    keep = np.sort(rng.permutation(20)[loss:])
    rows = [dict(analyst=str(a[i]), day="D1", lot="L1", value=float(y[i]),
                 **({"partId": str(g[i])} if design == "crossed" else
                    {"sample": str(origin[i]), "specimen": "CP" + str(i)})) for i in keep]
    eig, transform = spectrum(a[keep], g[keep])
    return json.dumps(dict(design=design, rows=rows)), intervals(eig, transform @ y[keep])


def summarize(design, vg, ve, loss, reps, index):
    requests, bounds = zip(*(trial(design, vg, ve, loss, [SEED, index, i]) for i in range(reps)))
    proc = subprocess.run(["node", str(RUNNER)], input="\n".join(requests) + "\n",
                          text=True, capture_output=True)
    if proc.returncode:
        raise RuntimeError(proc.stderr)
    fits = [json.loads(line) for line in proc.stdout.splitlines()]
    assert len(fits) == reps
    valid = [s for s in fits if s["ok"]]
    failures = Counter(s["reason"] for s in fits if not s["ok"])
    result = dict(design=design, group=vg, residual=ve, loss_pct=loss*5, n=20-loss,
                  trials=reps, converged=len(valid), failures=json.dumps(failures, sort_keys=True),
                  group_zero=sum(s["boundary"] == "group" for s in valid),
                  residual_zero=sum(s["boundary"] == "residual" for s in valid))
    for name, truth in (("group", vg), ("residual", ve)):
        err = np.array([s[name + "Variance"] - truth for s in valid])
        result[name + "_bias"] = err.mean() if len(err) else None
        result[name + "_mcse"] = err.std(ddof=1) / np.sqrt(len(err)) if len(err) > 1 else None
        result[name + "_rmse"] = np.sqrt(np.mean(err**2)) if len(err) else None
    usable = [b for b in bounds if b is not None]
    result["interval_trials"] = len(usable)
    for j, (label, truth) in enumerate([("group", vg), ("residual", ve), ("ratio", vg / ve)]):
        hits = sum(int(b[j] is not None and b[j][0] <= truth <= b[j][1]) for b in usable)
        result[label + "_empty"] = sum(b[j] is None for b in usable)
        result[label + "_hits"] = hits
        result[label + "_coverage"] = hits / len(usable) if usable else None
    return {k: round(float(v), 9) if isinstance(v, (float, np.floating)) else v for k, v in result.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reps", type=int, default=1000)
    args = parser.parse_args()
    if args.reps < 2:
        parser.error("mínimo de duas repetições")
    writer = None
    for d, design in enumerate(["crossed", "nested"]):
        for v, (vg, ve) in enumerate(VARIANCES):
            for loss in (0, 1, 2, 4):
                row = summarize(design, vg, ve, loss, args.reps, d * 4 + v)
                if writer is None:
                    writer = csv.DictWriter(sys.stdout, fieldnames=row.keys(), lineterminator="\n")
                    writer.writeheader()
                writer.writerow(row)
                sys.stdout.flush()
