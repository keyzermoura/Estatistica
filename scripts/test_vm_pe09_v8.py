import csv
import unittest

import numpy as np
from scipy.optimize import minimize_scalar
from scipy.stats import f
from vm_pe09_v5 import ROOT
from vm_pe09_v8 import Restricted, statistics, simulate, CUTOFF, GROUPS, ICC, REPS
from vm_pe09_censored_v8 import censored_profile
from vm_pe09_null_v8 import lr


class ProfileTests(unittest.TestCase):
    def test_balanced_reml_and_exact_zero(self):
        for gap in [0., .001, 1.]:
            model = Restricted(8,(20,20),[152.,0.,0.,gap])
            _,_,e,b = model.fit()
            between = 20*2*gap/7
            self.assertAlmostEqual(e,min(1.,(152+7*between)/159),places=6)
            self.assertAlmostEqual(b,max(0.,(between-1)/20),places=6)
            if gap == 0:
                self.assertEqual(model.profile()[2][2],0.)

    def test_direct_profile_endpoints(self):
        # Independent restricted Gaussian density from group means and residuals.
        rng = np.random.default_rng(811)
        for sizes in [(5,35),(20,20)]:
            n = np.tile(sizes,4)
            for sd in [0.,.3,1.]:
                rows = [rng.normal(size=k)+sd*rng.normal() for k in n]
                pair,stats = statistics(rows)
                e,b,ci = Restricted(8,pair,stats).profile()
                means = np.array([r.mean() for r in rows])
                w = sum(np.sum((r-r.mean())**2) for r in rows)
                def dev(v,u):
                    weights = 1/(u+v/n)
                    mu = np.average(means,weights=weights)
                    return ((n.sum()-len(n))*np.log(v)+w/v-np.log(weights).sum()
                            +np.log(weights.sum())+np.sum(weights*(means-mu)**2))
                self.assertTrue(ci[0]<=e<=ci[1] and ci[2]<=b<=ci[3])
                for i,limit in enumerate(ci):
                    def fixed(other):
                        return dev(limit,other) if i<2 else dev(other,limit)
                    optimum = minimize_scalar(fixed,bounds=(1e-10,50),method='bounded',
                                              options={'xatol':1e-11}).fun
                    delta = optimum-dev(e,b)
                    if limit==0:
                        self.assertLessEqual(delta,CUTOFF+1e-6)
                    else:
                        self.assertAlmostEqual(delta,CUTOFF,places=5)

    def test_scale_and_null_statistic(self):
        stats = simulate(np.random.default_rng(4),8,(5,35),.9,.1,100)
        scaled = [x*4 for x in stats]
        np.testing.assert_allclose(lr(8,(5,35),stats),lr(8,(5,35),scaled),atol=1e-9)
        limits = Restricted(8,(5,35),stats).profile()[2]
        other = Restricted(8,(5,35),scaled).profile()[2]
        np.testing.assert_allclose(4*limits,other,atol=1e-6)

    def test_balanced_null_lr_matches_f(self):
        stats = simulate(np.random.default_rng(20),8,(20,20),1.,0.,1000)
        w,u,v,gap = stats
        ratio = ((u+v+2*gap)*20/7)/(w/152)
        expected = 159*np.log((152+7*ratio)/159)-7*np.log(ratio)
        np.testing.assert_allclose(lr(8,(20,20),stats),np.where(ratio>1,expected,0),atol=1e-8)

    def test_censored_no_censoring_matches_ml(self):
        y = np.random.default_rng(10).normal(size=(8,20))
        y += np.arange(8)[:,None]*.4
        est,lo,hi = censored_profile(y,np.full(8,20),-10)
        exact = y.mean(1).var()-y.var(1,ddof=1).mean()/20
        self.assertAlmostEqual(est,exact,places=4)
        self.assertTrue(0<lo<est<hi)

    def test_invalid(self):
        with self.assertRaises(ValueError):
            statistics([[1.,np.nan]]*4)
        with self.assertRaises(ValueError):
            Restricted(4,(5,35),[0.,1.,1.,1.])
        with self.assertRaises(ValueError):
            statistics([[1.,2.]]*5)

    def test_campaign(self):
        def read(name):
            with (ROOT / ('VM_PE09_'+name+'_v8.csv')).open(encoding='utf8') as stream:
                return list(csv.DictReader(stream))
        rows = read('PROFILE')
        self.assertEqual(len(rows),len(GROUPS)*len(ICC)*8)
        key = lambda r:(r['groups'],r['icc'],r['design'])
        nulls = {key(r):r for r in read('NULL')}
        for row in rows:
            self.assertEqual(sum(int(row[k]) for k in ['below','above','hits']),REPS)
            self.assertAlmostEqual(float(row['coverage']),int(row['hits'])/REPS)
            if row['target']=='group' and row['method']=='profile':
                test = nulls[key(row)]
                self.assertEqual(REPS-int(row['includes_zero']),int(test['nominal_reject']))
                if row['design']=='20-20':
                    g = int(row['groups'])
                    q = f.ppf(.95,g-1,g*19)
                    exact = (20*g-1)*np.log((19*g+(g-1)*q)/(20*g-1))-(g-1)*np.log(q)
                    self.assertLess(abs(float(test['critical'])-exact),.2)
        for row in read('CENSORED'):
            self.assertLessEqual(int(row['valid']),int(row['attempts']))
            self.assertAlmostEqual(float(row['coverage']),int(row['hits'])/int(row['valid']))
