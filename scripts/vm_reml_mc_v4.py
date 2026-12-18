"""PE-09 v4. Repeated-measures sensitivity experiment, synthetic data only."""
import csv
from pathlib import Path

import numpy as np
from scipy.stats import norm, t
from vm_reml_mc_v2 import closed, spectrum, verify
from vm_reml_mc_v3 import se

ROOT = Path(__file__).resolve().parents[1] / 'docs/auditoria'
SEED, REPS = 20261218, 5000
RATES = (5, 10, 20, 30)
DESIGNS = [('crossed', 0), ('nested', 0), ('nested', 1)]


def samples(y, rng):
    # Independent order and a common cell-level coin across all four rates.
    shuffled = np.take_along_axis(y, rng.random(y.shape).argsort(axis=-1), -1)
    ordered = np.sort(y, axis=-1)
    selective = rng.random(y.shape[:-1]+(1,)) < .5
    for rate in RATES:
        k = rate // 5
        random = shuffled[..., k:]
        yield rate, dict(random=random, lose_high=ordered[..., :-k],
                         lose_low=ordered[..., k:],
                         mixed_high=np.where(selective, ordered[..., :-k], random))


def fit(values, design, extra, check):
    reps, _, count = values.shape
    analyst, origin, replica = np.indices((2, 4, count)).reshape(3, -1)
    group = origin if design == 'crossed' else 4*analyst+origin
    flat = values.reshape(reps, -1)
    eig, transform = spectrum(analyst, group)
    result = closed(eig, flat @ transform.T, 1., 1.+extra)
    stats, vg, ve = result
    # Independent check via balanced sums of squares.
    means = values.mean(2).reshape(reps, 2, 4)
    blocks = means.mean(1, keepdims=True) if design == 'crossed' else means
    ss = np.sum((blocks-blocks.mean(2, keepdims=True))**2, axis=(1, 2))
    p, q = stats['group_df'], stats['error_df']
    k = flat.shape[1] // (blocks.shape[1]*4)
    within = flat - np.repeat(means.reshape(reps, 8), count, axis=1)
    err = np.sum(within**2, axis=1)
    if design == 'crossed':
        interaction = means - means.mean(2, keepdims=True) - blocks + blocks.mean(2, keepdims=True)
        err += count*np.sum(interaction**2, axis=(1, 2))
    np.testing.assert_allclose(vg, np.maximum(0, ss/p-err/q/k), atol=1e-8, rtol=1e-9)
    np.testing.assert_allclose(ve, np.where(vg > 0, err/q, (ss*k+err)/(p+q)), atol=1e-8, rtol=1e-9)
    if check:
        rows = [dict(analyst=str(a), day='D1', lot='L1', **(
            dict(partId=str(o)) if design == 'crossed' else
            dict(sample=str(o), specimen=f'{a}-{o}-{r}')))
            for a, o, r in zip(analyst, origin, replica)]
        stats['ts_error'] = verify(design, rows, flat, result)
    bias = flat.mean(1)-50
    margin = t.ppf(.975, p)*np.sqrt(ss/p/(4*blocks.shape[1]))
    cover = (np.abs(bias) <= margin).astype(float)
    stats.update(mean_bias=bias.mean(), mean_mcse=se(bias), mean_coverage=cover.mean(),
                 mean_median_width=2*np.median(margin))
    return stats, dict(mean=bias, group=vg, residual=ve, coverage=cover)


def campaign(design, extra, reps=REPS, check=True):
    rng = np.random.default_rng([SEED, int(design == 'nested')])
    b = rng.normal(size=(reps, 4 if design == 'crossed' else 8, 1))
    y = 50 + np.tile(b, (1, 8//b.shape[1], 1)) + rng.normal(size=(reps, 8, 20))
    y += np.sqrt(extra)*rng.normal(size=y.shape)
    fixed, limits = [], []
    for rate, scenarios in [(0, dict(full=y)), *samples(y, rng)]:
        for name, values in scenarios.items():
            stats, vectors = fit(values, design, extra, check)
            if name in ('random', 'full'):
                control = vectors
            row = dict(design=design, extra=extra, rate=rate, mechanism=name,
                       reps=reps, retained=values.shape[2]*8, **stats)
            for key, vector in vectors.items():
                diff = vector-control[key]
                row['delta_'+key] = diff.mean() if name not in ('random', 'full') else None
                row['se_delta_'+key] = se(diff) if name not in ('random', 'full') else None
            fixed.append(row)
        if rate:
            # Absolute lower detection limit fixed before generating any observations.
            limit = 50 + np.sqrt(2+extra)*norm.ppf(rate/100)
            keep = y >= limit
            loss = 1-keep.mean((1, 2))
            n = keep.sum((1, 2))
            valid = n > 0
            bias = (y*keep).sum((1, 2))[valid]/n[valid]-50
            limits.append(dict(design=design, extra=extra, target=rate, reps=reps,
                               lower_limit=limit, mean_loss=loss.mean(), loss_mcse=se(loss),
                               p05=np.quantile(loss,.05), p95=np.quantile(loss,.95),
                               empty_studies=int((~valid).sum()),
                               any_empty_cell=(~keep.any(2)).any(1).mean(),
                               mean_bias=bias.mean(), mean_mcse=se(bias)))
    return fixed, limits


def write(name, records):
    with (ROOT/name).open('w', encoding='utf-8', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=records[0], lineterminator='\n')
        writer.writeheader()
        for row in records:
            writer.writerow({k: round(float(v), 10) if isinstance(v, (np.floating, float))
                             else v for k,v in row.items()})


if __name__ == '__main__':
    results = [campaign(*case) for case in DESIGNS]
    write('VM_REML_MC_v4.csv', [row for fixed, _ in results for row in fixed])
    write('VM_REML_LIMITS_v4.csv', [row for _, limits in results for row in limits])
