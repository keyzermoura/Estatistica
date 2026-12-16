import csv
from pathlib import Path
import unittest

import numpy as np
from vm_reml_mc import intervals, spectrum
from vm_reml_mc_v2 import closed, layout, scenarios


class Campaign(unittest.TestCase):
    def test_identifiability(self):
        for design in ('crossed', 'nested'):
            for size in (72, 144):
                results = {r['pattern']: r for r in scenarios(design, size, 0, reps=12, check=False)}
                self.assertEqual(len(results), 9)
                self.assertEqual(results['full']['observed'], size)
                self.assertEqual(results['day_removed']['days'], results['full']['days'] - 1)
                self.assertEqual(results['analyst_removed']['analysts'], 2)
                self.assertEqual(results['lot_removed']['lots'], 1)
                self.assertEqual(results['confounded']['analyst_day_connected'], 0)
                self.assertEqual(results['one_origin']['estimable'], 0)
                for key in ('one_replica', 'half_origins', 'high_origins_removed'):
                    self.assertEqual(results[key]['observed'], size // 2)
                    self.assertEqual(bool(results[key]['estimable']),
                                     key == 'one_replica' or size == 144 or design == 'crossed')

    def test_intervals_against_numerical_inversion(self):
        rng = np.random.default_rng(81)
        for design in ('crossed', 'nested'):
            *_, group, cell, masks = layout(design, 144)
            for mask in masks.values():
                eig, k = spectrum(cell[mask], group[mask])
                u = rng.normal(size=(30, mask.sum())) @ k.T
                fit = closed(eig, u, 1., 1.)
                if fit is None:
                    continue
                direct = [intervals(eig, v) for v in u]
                for j, label in enumerate(('group', 'residual', 'ratio')):
                    widths = [b[j][1]-b[j][0] for b in direct if b[j] is not None]
                    self.assertEqual(fit[0][label+'_empty'], len(u)-len(widths))
                    self.assertAlmostEqual(fit[0][label+'_median_width'], np.median(widths))
                    self.assertAlmostEqual(fit[0][label+'_p90_width'], np.quantile(widths, .9))
                    hits = sum(b[j] is not None and b[j][0] <= 1 <= b[j][1] for b in direct)
                    self.assertAlmostEqual(fit[0][label+'_coverage'], hits / len(u))

    def test_published_table(self):
        file = Path(__file__).resolve().parents[1] / 'docs/auditoria/VM_REML_MC_v2.csv'
        with file.open(encoding='utf8') as stream:
            data = list(csv.DictReader(stream))
        self.assertEqual(len(data), 54)
        self.assertEqual(len(set((r['design'], r['planned'], r['body_variance'], r['pattern'])
                                 for r in data)), 54)
        self.assertEqual(sum(int(r['estimable']) for r in data), 44)
        for r in data:
            self.assertEqual(int(r['trials']), 1000)
            self.assertEqual(int(r['ts_checks']), 5)
            self.assertEqual(bool(r['group_bias']), bool(int(r['estimable'])))
            if int(r['estimable']):
                self.assertEqual(int(r['observed']) - int(r['group_df']) - int(r['error_df']),
                                 int(r['analysts']) * int(r['lots']) *
                                 (1 if r['pattern'] == 'confounded' else int(r['days'])))
                for label in ['group', 'residual', 'ratio']:
                    self.assertGreaterEqual(float(r[label+'_p90_width']), float(r[label+'_median_width']))
                    self.assertLessEqual(float(r[label+'_coverage']) + int(r[label+'_empty'])/1000, 1.0000001)


if __name__ == '__main__':
    unittest.main()
