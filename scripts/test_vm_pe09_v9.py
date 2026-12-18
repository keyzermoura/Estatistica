import unittest
from unittest.mock import patch

import numpy as np
from scipy.stats import norm
import vm_pe09_v9 as v


class CensoredTests(unittest.TestCase):
    def test_instrument_and_padding(self):
        sizes = np.array([2,5,2,5])
        theta = (.4,-.3,.7)
        latent,y = v.generate(np.random.default_rng(9),sizes,-.2,theta,100)
        again,higher = v.generate(np.random.default_rng(9),sizes,.4,theta,100)
        np.testing.assert_array_equal(again,latent)
        self.assertEqual(np.isfinite(latent).sum(),100*sizes.sum())
        np.testing.assert_array_equal(np.isfinite(y),latent>=-.2)
        np.testing.assert_array_equal(np.isfinite(higher),latent>=.4)
        self.assertGreater(np.isfinite(y).sum(),np.isfinite(higher).sum())

    def test_uncensored_profile_exact_ml(self):
        # For balanced groups the profiled variance of a group mean is
        # max(sample variance of means, residual variance / n).
        for delta in [0.,2.]:
            y = np.tile(np.linspace(-1,1,10),(8,1))+np.arange(8)[:,None]*delta
            sizes = np.full(8,10)
            fun = v.objective(y,sizes,-100.)
            x,minimum = v.fit(fun,[y.mean(),-.5,delta**2*5])
            w = np.sum((y-y.mean(1)[:,None])**2)
            var_means = y.mean(1).var()
            e = w/(8*9) if delta else w/80
            self.assertAlmostEqual(np.exp(2*x[1]),e,places=5)
            self.assertAlmostEqual(x[2],max(0,var_means-e/10),places=3)
            def direct(scale):
                vm = max(var_means,scale/10)
                return 72*np.log(scale)+w/scale+8*(np.log(vm)+var_means/vm)
            lo,hi = v.residual_profile(fun,x,minimum)
            self.assertTrue(0<lo<e<hi)
            for bound in (lo,hi):
                self.assertAlmostEqual(direct(bound)-direct(e),v.CUTOFF,places=4)

    def test_censored_translation_and_units(self):
        sizes = np.tile([5,35],4)
        limit = -.45
        _,data = v.generate(np.random.default_rng(70),sizes,limit,(0.,-.2,.2),1)
        def endpoints(y,threshold,start):
            fun = v.objective(y,sizes,threshold)
            x,minimum = v.fit(fun,start)
            return np.array(v.residual_profile(fun,x,minimum))
        first = endpoints(data[0],limit,[0.,-.2,.2])
        other = endpoints(3*data[0]+50,3*limit+50,[50.,-.2+np.log(3),1.8])
        np.testing.assert_allclose(other,9*first,rtol=2e-5)

    def test_bootstrap_reapplies_fixed_limit(self):
        sizes = np.tile([5,35],4)
        theta = np.array([1.,np.log(2.),0.])
        limit = 1.+2*norm.ppf(.3)
        seen = []
        def inspect(y,n,lod):
            self.assertEqual(lod,limit)
            np.testing.assert_array_equal(n,sizes)
            self.assertGreaterEqual(np.nanmin(y),limit)
            seen.append(1-np.isfinite(y).sum()/n.sum())
        with patch.object(v,'objective',side_effect=inspect), patch.object(
                v,'fit',return_value=(theta,0.)):
            n,rates,bounds = v.bootstrap(np.random.default_rng(99),theta,sizes,limit,500)
        self.assertEqual(n,500)
        np.testing.assert_allclose(rates,seen)
        self.assertAlmostEqual(rates.mean(),.3,delta=.01)
        self.assertGreater(rates.std(),.02)
        np.testing.assert_allclose(bounds,[[4.,0.],[4.,0.]])

    def test_no_replacement_of_failed_draws(self):
        sizes = np.array([5,5,5,5])
        x = np.array([0.,0.,.1])
        for failures in [1,2]:
            runs = [ArithmeticError()]*failures+[(x,0.)]*(20-failures)
            with patch.object(v,'fit',side_effect=runs):
                valid,rates,ci = v.bootstrap(np.random.default_rng(8),x,sizes,-1.,20)
            self.assertEqual(valid,20-failures)
            self.assertEqual(len(rates),20)
            self.assertEqual(ci is None,failures==2)

    def test_unidentified_data(self):
        with self.assertRaises(ValueError):
            v.objective(np.full((4,8),np.nan),np.full(4,8),0.)

    def test_published_audit(self):
        from vm_pe09_v5 import ROOT
        import csv
        with (ROOT/'VM_PE09_AUDIT_v9.csv').open(encoding='utf8') as file:
            checks = list(csv.DictReader(file))
        self.assertEqual(len(checks),2*len(v.GRID))
        for row in checks:
            for key in ('lower_lr_error','upper_lr_error','minimum_difference'):
                self.assertLess(abs(float(row[key])),1e-4)

    def test_published_campaign(self):
        from vm_pe09_v5 import ROOT
        import csv
        def read(name):
            with (ROOT/('VM_PE09_'+name+'_v9.csv')).open(encoding='utf8') as file:
                return list(csv.DictReader(file))
        studies = read('STUDIES')
        coverage = read('COVERAGE')
        self.assertEqual(len(studies),len(v.GRID)*v.N)
        self.assertEqual(len(coverage),len(v.GRID)*4)
        def key(r):
            return (round(float(r['icc'])*100),int(r['target']),r['design']=='5-35')
        for case in v.GRID:
            rows = [r for r in studies if key(r)==case]
            self.assertEqual(sorted(int(r['study']) for r in rows),list(range(1,v.N+1)))
            for r in rows:
                self.assertAlmostEqual(float(r['limit']),norm.ppf(case[1]/100))
                attempted = int(r['study'])<=v.SUBSET and bool(r['residual'])
                self.assertEqual(int(r['draws']),v.BOOT if attempted else 0)
                self.assertLessEqual(int(r['refits']),int(r['draws']))
                if attempted:
                    self.assertGreater(float(r['rate_sd']),0)
                    self.assertEqual(bool(r['residual_lo']),int(r['refits'])>=.95*v.BOOT)
                if r['profile_lo']:
                    self.assertTrue(0<float(r['profile_lo'])<=float(r['residual'])<=float(r['profile_hi']))
            summaries = [r for r in coverage if key(r)==case]
            self.assertEqual(len(summaries),4)
            for s in summaries:
                count = v.N if s['method']=='profile' else v.SUBSET
                prefix = s['component'] if s['method']=='percentile' else 'profile'
                truth = case[0]/100 if prefix=='group' else 1-case[0]/100
                valid = [r for r in rows if int(r['study'])<=count and r[prefix+'_lo']]
                hits = sum(float(r[prefix+'_lo'])<=truth<=float(r[prefix+'_hi']) for r in valid)
                self.assertEqual(int(s['attempts']),count)
                self.assertEqual(int(s['valid']),len(valid))
                self.assertEqual(int(s['hits']),hits)
                self.assertAlmostEqual(float(s['coverage']),hits/len(valid))
                self.assertAlmostEqual(float(s['hits_per_attempt']),hits/count)
