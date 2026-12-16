"""Monte Carlo v2. REML espectral sob suporte verificado e auditoria no motor TS."""
import csv
import json
import subprocess
import sys

import numpy as np
from scipy.stats import chi2, f
from vm_reml_mc import RUNNER, spectrum

SEED = 20261216
REPS = 1000
CHECKS = 5


def layout(design, size):
    days = 2 if design == 'crossed' else 3
    count = size // (2 * 3 * days * 2)
    lot, a, day, origin, rep = np.indices((2, 3, days, count, 2)).reshape(5, -1)
    stratum = lot if design == 'crossed' else lot * 3 + a
    group = stratum * count + origin
    cell = (lot * 3 + a) * days + day
    half = origin < (count + lot) // 2
    masks = dict(full=lot >= 0, day_removed=day > 0, analyst_removed=a > 0,
                 lot_removed=lot > 0, one_replica=rep == 0, half_origins=half,
                 high_origins_removed=half, confounded=day == a % days, one_origin=origin == 0)
    return lot, a, day, origin, group, cell, masks


def component_stats(label, truth, estimate, lo, hi):
    err = estimate - truth
    valid = hi >= lo
    covered = (lo <= truth) & (truth <= hi)
    width = (hi - lo)[valid]
    out = dict(bias=err.mean(), mcse=err.std(ddof=1) / np.sqrt(len(err)),
               rmse=np.sqrt(np.mean(err**2)), coverage=covered.mean(),
               empty=int((~valid).sum()), median_width=np.median(width) if width.size else None,
               p90_width=np.quantile(width, .9) if width.size else None)
    return {label + '_' + k: v for k, v in out.items()}


def closed(eig, u, vg, ve):
    pos = eig > 1e-9
    p, q = int(pos.sum()), int((~pos).sum())
    if not p or not q:
        return None
    # Apenas desenhos com um autovalor positivo distinto.
    k = eig[pos].mean()
    if not np.allclose(eig[pos], k, rtol=1e-10, atol=1e-10):
        raise ValueError("Espectro não admite a solução fechada")
    sg = np.sum(u[:, pos]**2, axis=1)
    se = np.sum(u[:, ~pos]**2, axis=1)
    mg, me = sg/p, se/q
    group = np.maximum(0, (mg-me)/k)
    error = np.where(mg > me, me, (sg+se)/(p+q))
    # Projeção do retângulo simultâneo de Bonferroni. Superior negativo indica vazio.
    al, ah = chi2.ppf([.0125, .9875], p)
    bl, bh = chi2.ppf([.0125, .9875], q)
    gl = np.maximum(0, (sg/ah - se/bl)/k)
    gh = (sg/al - se/bh)/k
    el, eh = chi2.ppf([.025, .975], q)
    fl, fh = f.ppf([.025, .975], p, q)
    low = np.maximum(0, (mg/me/fh-1)/k)
    high = (mg/me/fl-1)/k
    stats = dict(group_df=p, error_df=q, multiplier=k, group_zero=int((group == 0).sum()))
    stats.update(component_stats('group', vg, group, gl, gh))
    stats.update(component_stats('residual', ve, error, se/eh, se/el))
    stats.update(component_stats('ratio', vg/ve, group/error, low, high))
    return stats, group, error


def verify(design, rows, values, fit):
    lines = []
    for y in values[:CHECKS]:
        obs = [dict(row, value=float(v)) for row, v in zip(rows, y)]
        lines.append(json.dumps(dict(design=design, rows=obs)))
    output = subprocess.run(['node', str(RUNNER)], input='\n'.join(lines)+'\n',
                            capture_output=True, text=True, check=True)
    results = [json.loads(s) for s in output.stdout.splitlines()]
    assert len(results) == CHECKS
    diff = []
    for i, result in enumerate(results):
        if fit is None:
            assert result == dict(ok=False, reason='not_identifiable'), result
            continue
        stats, g, e = fit
        assert result['ok'] and result['df'] == stats['group_df'] + stats['error_df'], result
        assert result['boundary'] == ('group' if g[i] == 0 else None)
        for key, truth in [('groupVariance', g[i]), ('residualVariance', e[i])]:
            delta = abs(result[key]-truth)
            assert delta <= 1e-6 + 1e-5 * abs(truth), (result, truth)
            diff.append(delta)
    return max(diff, default=None)


def scenarios(design, size, extra, reps=REPS, check=True):
    lot, a, day, origin, group, cell, masks = layout(design, size)
    rng = np.random.default_rng([SEED, size, int(design == 'nested')])
    b = rng.normal(size=(reps, group.max()+1))
    per = origin.max()+1
    order = np.argsort(b.reshape(reps, -1, per), axis=2).reshape(b.shape)
    # Mesmas realizações de erro instrumental para as duas condições destrutivas.
    noise = rng.normal(size=(reps, size)) + np.sqrt(extra)*rng.normal(size=(reps, size))
    fixed = 50 + 2*a - day + 3*lot
    full = fixed + b[:, group] + noise
    # Ordenar as origens por efeito latente preservando todas as suas medições.
    permutation = np.arange(size) + 2 * (order[:, group] - origin)
    ordered = np.take_along_axis(full, permutation, axis=1)
    for name, keep in masks.items():
        y = (ordered if name == 'high_origins_removed' else full)[:, keep]
        eig, transform = spectrum(cell[keep], group[keep])
        result = closed(eig, y @ transform.T, 1., 1.+extra)
        levels = [len(np.unique(v[keep])) for v in (a, day, lot)]
        incidence = np.column_stack([(v[keep, None] == np.unique(v[keep])) for v in (a, day)])
        connected = np.linalg.matrix_rank(incidence) == sum(levels[:2])-1
        out = dict(design=design, planned=size, body_variance=extra, pattern=name,
                   observed=int(keep.sum()), analysts=levels[0], days=levels[1], lots=levels[2],
                   origins=len(np.unique(group[keep])), analyst_day_connected=int(connected),
                   trials=reps, estimable=int(result is not None), ts_checks=CHECKS if check else 0)
        if result is not None:
            out.update(result[0])
        if check:
            rows = [dict(analyst=str(a[i]), day=str(day[i]), lot=str(lot[i]), **(
                dict(partId=str(group[i])) if design == 'crossed' else
                dict(sample=str(origin[i]), specimen='CP'+str(i)))) for i in np.flatnonzero(keep)]
            out['max_abs_error_ts'] = verify(design, rows, y, result)
        yield {k: round(float(v), 10) if isinstance(v, (float, np.floating)) else v for k, v in out.items()}


if __name__ == '__main__':
    writer = None
    for design, extra in [('crossed', 0), ('nested', 0), ('nested', 1)]:
        for size in (72, 144):
            for row in scenarios(design, size, extra):
                if writer is None:
                    writer = csv.DictWriter(sys.stdout, fieldnames=row.keys(), lineterminator='\n')
                    writer.writeheader()
                writer.writerow(row)
                sys.stdout.flush()
