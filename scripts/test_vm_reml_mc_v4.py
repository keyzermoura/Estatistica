import csv
import math
import unittest
from functools import lru_cache

import numpy as np
from scipy.integrate import quad
from scipy.stats import norm, binom

from vm_reml_mc_v4 import DESIGNS, RATES, ROOT, samples


@lru_cache(None)
def lower_mean(k):
    # Probability that an observation of value z ranks among the lowest 20-k.
    def integrand(z):
        return z*norm.pdf(z)*binom.cdf(19-k, 19, norm.cdf(z))
    return 20/(20-k)*quad(integrand, -10, 10, epsabs=1e-11)[0]


def read(name):
    with (ROOT/name).open(encoding='utf8') as f:
        return list(csv.DictReader(f))


class CampaignV4(unittest.TestCase):
    def test_counts_and_extremes(self):
        y = np.arange(160).reshape(1, 8, 20)
        for rate, cases in samples(y, np.random.default_rng(9)):
            k = rate//5
            np.testing.assert_array_equal(cases['lose_high'], y[..., :-k])
            np.testing.assert_array_equal(cases['lose_low'], y[..., k:])
            for values in cases.values():
                self.assertEqual(values.shape, (1, 8, 20-k))
                for i, cell in enumerate(values[0]):
                    self.assertEqual(len(set(cell)), 20-k)
                    self.assertTrue(set(cell) <= set(y[0,i]))

    def test_rank_selection_and_controls(self):
        rows = read('VM_REML_MC_v4.csv')
        self.assertEqual(len(rows), 51)
        for design, extra in DESIGNS:
            subset = [r for r in rows if r['design']==design and int(r['extra'])==extra]
            expected = {(rate,m) for rate in RATES for m in
                        ['random','lose_high','lose_low','mixed_high']} | {(0,'full')}
            self.assertEqual({(int(r['rate']),r['mechanism']) for r in subset},expected)
            for r in subset:
                rate, name = int(r['rate']), r['mechanism']
                self.assertEqual(int(r['retained']), 160-8*(rate//5))
                self.assertLess(float(r['ts_error']), 1e-5)
                if name in ('random','full'):
                    for key in ['mean_coverage','residual_coverage']:
                        self.assertLess(abs(float(r[key])-.95), 5*math.sqrt(.95*.05/5000))
                else:
                    multiplier = {'lose_high':1,'lose_low':-1,'mixed_high':.5}[name]
                    truth = multiplier*lower_mean(rate//5)*math.sqrt(1+extra)
                    self.assertLess(abs(float(r['delta_mean'])-truth),5*float(r['se_delta_mean']))
                    self.assertLess(float(r['delta_residual']),0)

    def test_fixed_limit_rate(self):
        rows = read('VM_REML_LIMITS_v4.csv')
        self.assertEqual(len(rows),12)
        for r in rows:
            self.assertLess(abs(float(r['mean_loss'])-int(r['target'])/100),
                            5*float(r['loss_mcse']))
            self.assertGreater(float(r['mean_bias']),0)


if __name__ == '__main__':
    unittest.main()
