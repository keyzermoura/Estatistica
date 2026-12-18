import unittest

import numpy as np
from scipy.stats import norm
from vm_pe09_v5 import censored_fit, concentration, censoring, RATES


class Qualification(unittest.TestCase):
    def test_complete(self):
        y = np.array([[0., 1., 4., 5.]])
        np.testing.assert_allclose(censored_fit(y, 0), (y.mean(1), y.std(1)))

    def test_invalid(self):
        for y in [[np.nan]*3, [1,1,np.nan], [-1,2,3], [1,2,np.inf]]:
            with self.assertRaises(ValueError):
                censored_fit([y], 0)

    def test_factor_bias(self):
        rows = list(concentration())
        self.assertEqual(len(rows), 4*len(RATES))
        for r in rows:
            self.assertLess(abs(r['bias']-r['expected_bias']), 5*r['mcse'])
            if r['factor'] != 'dispersed':
                self.assertAlmostEqual(r['target_loss'], min(1, r['rate']/25))
                self.assertEqual(r['level_absent'], float(r['rate'] >= 25))

    def test_censoring(self):
        rows = list(censoring())
        self.assertEqual(len(rows), 4*len(RATES))
        for raw, fit in zip(rows[::2], rows[1::2]):
            p = raw['target']/100
            if not raw['rho']:
                theory = norm.pdf(norm.ppf(p))/(1-p)
                self.assertLess(abs(raw['bias']-theory), 5*raw['mcse'])
            self.assertLess(abs(fit['bias']), abs(raw['bias']))
            self.assertLess(fit['optimizer_error'], 1e-5)
