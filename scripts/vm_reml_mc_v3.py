"""PE-09 v3. Matched losses within replicate pairs, synthetic data only."""
import csv
from pathlib import Path

import numpy as np
from scipy.stats import chi2, t
from vm_reml_mc_v2 import layout, spectrum, closed, verify

SEED = 20261217
REPS = 5000
TARGET = Path(__file__).resolve().parents[1] / 'docs/auditoria/VM_REML_MC_v3.csv'


def paired(y, rng):
    left, right = y[:, ::2], y[:, 1::2]
    if left.shape != right.shape:
        raise ValueError("Expected complete pairs")
    return dict(random=np.where(rng.integers(2, size=left.shape), left, right),
                lose_high=np.minimum(left, right), lose_low=np.maximum(left, right))


def se(x):
    return np.std(x, ddof=1) / np.sqrt(len(x))


def simulate(design, extra, reps=REPS, check=True):
    lot, analyst, day, origin, group, cell, _ = layout(design, 144)
    for factor in (group, cell):
        np.testing.assert_array_equal(factor[::2], factor[1::2])
    rng = np.random.default_rng([SEED, int(design == 'nested')])
    effects = rng.normal(size=(reps, group.max()+1))
    fixed = 50 + 2*analyst - day + 3*lot
    y = fixed + effects[:, group] + rng.normal(size=(reps, 144))
    y += np.sqrt(extra)*rng.normal(size=y.shape)
    selected = paired(y, rng)
    np.testing.assert_allclose(selected['lose_high'] + selected['lose_low'], y[:,::2]+y[:,1::2])
    for name, values in dict(full=y, **selected).items():
        idx = np.arange(144, step=1 if name == 'full' else 2)
        g, c = group[idx], cell[idx]
        eig, matrix = spectrum(c, g)
        projected = values @ matrix.T
        fit = closed(eig, projected, 1., 1.+extra)
        if fit is None:
            raise ValueError("Insufficient residual or group contrasts")
        stats, vg, ve = fit
        p, q = stats['group_df'], stats['error_df']
        # Independent grand-mean interval from equal-sized group averages.
        # Center within lot (crossed) or lot x analyst (nested).
        means = np.stack([values[:, g == j].mean(1) for j in np.unique(g)], axis=1)
        strata = 2 if design == 'crossed' else 6
        blocks = means.reshape(reps, strata, -1)
        between = ((blocks - blocks.mean(2, keepdims=True))**2).sum((1, 2))
        if means.shape[1]-strata != p:
            raise ValueError("Unexpected group degrees of freedom")
        np.testing.assert_allclose(between*stats['multiplier'],
                                   (projected[:, eig > 1e-9]**2).sum(1), atol=1e-8)
        margin = t.ppf(.975, p)*np.sqrt(between/p/means.shape[1])
        bias = values.mean(1)-fixed.mean()
        covers = (np.abs(bias) <= margin).astype(float)
        ss = (projected[:, eig <= 1e-9]**2).sum(1)
        lo, hi = chi2.ppf([.025,.975], q)*(1+extra)
        residual_covers = ((ss >= lo) & (ss <= hi)).astype(float)
        if name == 'random':
            control = dict(mean=bias, group=vg, residual=ve, mean_coverage=covers,
                           residual_coverage=residual_covers)
        row = dict(design=design, extra=extra, mechanism=name, n=len(idx), reps=reps,
                   mean_bias=bias.mean(), mean_mcse=se(bias), mean_coverage=covers.mean(),
                   mean_width_median=np.median(2*margin), **stats)
        delta = {}
        for key, vector in dict(mean=bias, group=vg, residual=ve, mean_coverage=covers,
                                residual_coverage=residual_covers).items():
            if name in ('lose_high','lose_low'):
                diff = vector-control[key]
                delta['delta_'+key], delta['se_delta_'+key] = diff.mean(), se(diff)
            else:
                delta['delta_'+key], delta['se_delta_'+key] = None, None
        row.update(delta)
        if check:
            rows = [dict(analyst=str(analyst[i]), day=str(day[i]), lot=str(lot[i]),
                         **(dict(partId=str(group[i])) if design == 'crossed' else
                            dict(sample=str(origin[i]), specimen='CP'+str(i)))) for i in idx]
            row['max_abs_error_ts'] = verify(design, rows, values, fit)
        yield {k: round(float(v), 10) if isinstance(v, (float, np.floating)) else v
               for k,v in row.items()}


if __name__ == '__main__':
    records = [row for design, extra in [('crossed',0), ('nested',0), ('nested',1)]
               for row in simulate(design, extra)]
    with TARGET.open('w', encoding='utf-8', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=records[0], lineterminator='\n')
        writer.writeheader()
        writer.writerows(records)
