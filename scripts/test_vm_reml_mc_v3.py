import csv
import math
import unittest

import numpy as np

from vm_reml_mc_v3 import paired, simulate, TARGET


class PairedLoss(unittest.TestCase):
    def test_pairs_do_not_cross_cells(self):
        x = np.array([[3., -1., 7., 7., 8., 10.]])
        samples = paired(x, np.random.default_rng(22))
        np.testing.assert_array_equal(samples['lose_high'], [[-1, 7, 8]])
        np.testing.assert_array_equal(samples['lose_low'], [[3, 7, 10]])
        self.assertTrue(((samples['random'] == x[:, ::2]) |
                         (samples['random'] == x[:, 1::2])).all())
        with self.assertRaises(ValueError):
            paired(x[:, :-1], np.random.default_rng(22))

    def test_published_sample_and_analytical_targets(self):
        with TARGET.open(encoding='utf-8') as stream:
            records = list(csv.DictReader(stream))
        self.assertEqual(len(records), 12)
        for design, extra in [('crossed', 0), ('nested', 0), ('nested', 1)]:
            rows = list(simulate(design, extra, check=False))
            for row in rows:
                sample = next(r for r in records if r['design'] == design and
                              int(r['extra']) == extra and r['mechanism'] == row['mechanism'])
                for key, value in row.items():
                    if isinstance(value, (int, float)):
                        self.assertAlmostEqual(float(sample[key]), value, places=7, msg=key)
                self.assertLess(float(sample['max_abs_error_ts']), 1e-5)
                self.assertEqual(row['group_df'] + row['error_df'],
                                 row['n'] - (12 if design == 'crossed' else 18))
                sign = {'lose_high': -1, 'lose_low': 1}.get(row['mechanism'], 0)
                if sign:
                    self.assertEqual(row['n'], 72)
                    scale = math.sqrt((1 + extra) / math.pi)
                    for key, truth in [('mean', sign*scale), ('residual', -scale**2)]:
                        self.assertLess(abs(row['delta_'+key] - truth),
                                        5*row['se_delta_'+key])
                    self.assertLess(row['delta_mean_coverage'], 0)
                    self.assertLess(row['delta_residual_coverage'], 0)
                else:
                    for key in ['mean_coverage', 'residual_coverage']:
                        self.assertLess(abs(row[key]-.95), 5*math.sqrt(.95*.05/row['reps']))


if __name__ == '__main__':
    unittest.main()
