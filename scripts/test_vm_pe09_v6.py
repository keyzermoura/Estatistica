import unittest

import numpy as np
from scipy.integrate import quad
from scipy.stats import norm
from vm_pe09_v6 import likelihood, mixed, marginal


class MixedQualification(unittest.TestCase):
    def test_complete_balanced_ml(self):
        rng = np.random.default_rng(311)
        y = rng.normal(size=(12,1)) + rng.normal(size=(12,8))
        means = y.mean(1)
        residual = np.mean((y-means[:,None])**2)*8/7
        between = means.var()-residual/8
        np.testing.assert_allclose(mixed(y,-6),
            [y.mean(), means.std()/np.sqrt(12), np.sqrt(residual), np.sqrt(between)],
            atol=2e-5)

    def test_integral(self):
        # Independent integration over the prior, including a fully censored group.
        y = np.array([[np.nan]*4, [np.nan,0.,.5,1.], [.2,.8,1.,1.3]])
        mu, s, b = .3, .8, .7
        expected = 0
        for row in y:
            obs = row[np.isfinite(row)]
            def integrand(u):
                density = np.exp(-.5*((obs-mu-b*u)/s)**2)/s
                return norm.pdf(u)*density.prod()*norm.cdf((-mu-b*u)/s)**(4-obs.size)
            expected -= np.log(quad(integrand,-12,12,epsabs=1e-12)[0])
        self.assertAlmostEqual(likelihood(y,0)([mu,np.log(s),np.log(b)]),expected,places=7)

    def test_order_and_location(self):
        rng = np.random.default_rng(112)
        y = rng.normal(size=(8,1))*.7 + rng.normal(size=(8,20))*.7
        y[y < -.5] = np.nan
        fit = mixed(y,-.5)
        check = mixed(y+50,49.5,96)
        np.testing.assert_allclose(check, np.array(fit)+[50,0,0,0],atol=2e-5,rtol=0)
        self.assertGreater(fit[1], marginal(y,-.5)[1])

    def test_invalid(self):
        for y in [np.full((3,4),np.nan), [[1,2]], [[1,2],[3,np.inf]], [[-1,2],[3,4]]]:
            with self.assertRaises(ValueError):
                mixed(y,0)
