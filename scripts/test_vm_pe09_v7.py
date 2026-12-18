import csv
import unittest
from itertools import product

import numpy as np
from scipy.stats import chi2
from vm_pe09_v5 import ROOT
from vm_pe09_v7 import GROUPS, ICC, RATES, REPS, simulate, fit, intervals, likelihood
from vm_pe09_reference_v7 import reference, invert


class VarianceTests(unittest.TestCase):
    def test_paired_sizes(self):
        for g in GROUPS:
            sizes, a = simulate(g,50,False)
            uneven,b = simulate(g,50,True)
            np.testing.assert_array_equal(a[:,:,:5],b[:,:,:5])
            self.assertEqual(sizes.sum(),uneven.sum())
            np.testing.assert_array_equal(np.isfinite(b[0]).sum(1),uneven)

    def test_padding_is_not_censoring(self):
        y = np.array([[1.,np.nan,np.nan],[2.,3.,4.]])
        theta = [1.,-.3,-.4]
        for n in [1,2]:
            value = likelihood(y,0,sizes=[n,3])(theta)
            padded = np.pad(y,((0,0),(0,4)),constant_values=np.nan)
            self.assertAlmostEqual(value, likelihood(padded,0,sizes=[n,3])(theta))
        self.assertGreater(likelihood(y,0,sizes=[2,3])(theta),
                           likelihood(y,0,sizes=[1,3])(theta))
        for sizes in ([0,3],[1,4],[1,2],[1.5,3],[2]):
            with self.assertRaises(ValueError):
                likelihood(y,0,sizes=sizes)

    def test_unbalanced_complete_density(self):
        sizes, data = simulate(4,10,True)
        y = data[0]
        mu,s,b = 50.,.8,.4
        expected = 0
        for row,n in zip(y,sizes):
            v = np.eye(n)*s*s+b*b
            d = row[:n]-mu
            expected += .5*(np.linalg.slogdet(v)[1]+d@np.linalg.solve(v,d))
        fun = likelihood(y,-100,sizes=sizes)
        self.assertAlmostEqual(fun([mu,np.log(s),np.log(b)]),expected,places=8)

    def test_information_balanced(self):
        sizes,data = simulate(8,50,False)
        y = data[0,:,:20]
        mu,ls,lb,sm,ss,sb = fit(y,sizes,-100)
        e,b = np.exp([2*ls,2*lb])
        # Independent within-group and group-mean sums of squares.
        ve = 2*e**2/(8*19)
        vb = 2*(b+e/20)**2/8 + ve/400
        np.testing.assert_allclose([sm,2*e*ss,2*b*sb],
            np.sqrt([(b+e/20)/8,ve,vb]),rtol=1e-4)

    def test_reference_closed_form(self):
        sizes,data = simulate(8,50,False)
        means = np.nanmean(data,axis=2)
        ss = means.var(axis=1)*8
        q = chi2.ppf(.975,7)
        expected = np.maximum(0,ss/q-.5/20)
        np.testing.assert_allclose(invert(means,sizes,np.full(REPS,.5),q),expected,atol=1e-12)
        data[0,0,0] = np.nan
        with self.assertRaises(ValueError):
            list(reference(data,sizes))

    def test_variance_scale(self):
        values = np.array([[50.,np.log(.5),np.log(.7),.1,.2,.4]])
        for name,method,truth,v,lo,hi in intervals(values,8,.5):
            if name == 'mean':
                continue
            self.assertAlmostEqual(v[0],.25 if name=='residual' else .49)
            self.assertTrue(0<=lo[0]<=v[0]<=hi[0])
            if method == 'log':
                self.assertAlmostEqual(lo[0]*hi[0],v[0]**2)

    def test_published_grid_and_denominators(self):
        methods = [('mean','t'),('residual','wald'),('residual','log'),
                   ('group','wald'),('group','log')]
        for file,iccs,rates,order in [('VARIANCE',ICC,RATES,96),('SENSITIVITY',[80],[30],192)]:
            with (ROOT / f'VM_PE09_{file}_v7.csv').open(encoding='utf8') as stream:
                rows = list(csv.DictReader(stream))
            expected = set(product(GROUPS,iccs,['20-20','5-35'],rates,methods))
            for row in rows:
                expected.remove((int(row['groups']),round(100*float(row['icc'])),row['design'],
                                 int(row['censor']),(row['target'],row['method'])))
                self.assertEqual(int(row['order']),order)
                failures = sum(int(row[key]) for key in
                               ['optimizer','boundary','information','insufficient','nonfinite'])
                hits,valid = int(row['hits']),int(row['valid'])
                self.assertEqual(valid+failures,REPS)
                self.assertTrue(0<=hits<=valid)
                self.assertAlmostEqual(hits/valid,float(row['coverage']))
                self.assertAlmostEqual(hits/REPS,float(row['hits_per_attempt']))
                self.assertLessEqual(float(row['median_width']),float(row['p95_width']))
            self.assertFalse(expected)

    def test_complete_reference_reproduces_table(self):
        from vm_pe09_reference_v7 import campaign
        with (ROOT / 'VM_PE09_REFERENCE_v7.csv').open(encoding='utf8') as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(len(rows),len(GROUPS)*len(ICC)*4)
        for actual,stored in zip(campaign(),rows):
            for key,value in actual.items():
                if isinstance(value,str):
                    self.assertEqual(value,stored[key])
                else:
                    self.assertAlmostEqual(value,float(stored[key]))
