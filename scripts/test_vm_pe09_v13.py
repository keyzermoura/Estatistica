import csv
import unittest
from unittest.mock import patch

import numpy as np
from scipy.stats import binomtest
from vm_pe09_v5 import ROOT
from vm_pe09_v12 import trial as old_trial, LOOKS
from vm_pe09_v13 import (simulate, batch, cutoff, estimate, N, CAL, TRUE, RATES,
                         DESIGNS, fast_lr)
from vm_pe09_fixed_v13 import exact_power
from vm_pe09_direct_v13 import CASES, COUNT, trial


def read(name):
    with (ROOT/('VM_PE09_'+name+'.csv')).open(encoding='utf8') as stream:
        return list(csv.DictReader(stream))


class PowerTests(unittest.TestCase):
    def test_design_and_separation(self):
        for g,u in DESIGNS:
            n,y = simulate(g,u,10,1,0,50)
            self.assertEqual(n.sum(),20*g)
            np.testing.assert_array_equal(np.isfinite(y[0]).sum(1),n)
            self.assertFalse(np.array_equal(y,simulate(g,u,10,0,0,50)[1],equal_nan=True))
            np.testing.assert_array_equal(y,simulate(g,u,10,1,0,50)[1])
            if u:
                balanced = simulate(g,False,10,1,0,50)[1]
                np.testing.assert_array_equal(y[:,:,:5],balanced[:,:,:5])

    def test_false_candidate_and_censoring(self):
        with patch('vm_pe09_v13.fast_lr',return_value=1.) as mock:
            results = batch((4,True,50,1,0,3))
            self.assertEqual(mock.call_count,3*len(RATES))
            for call in mock.call_args_list:
                y,n,limit,b = call.args
                self.assertEqual(b,0.)
                self.assertGreaterEqual(np.nanmin(y),limit)
            censored = np.stack([row[2] for row in results])
            self.assertTrue((np.diff(censored,axis=0)>=0).all())
            self.assertTrue((censored<80).all())

    def test_rank_strict_and_failed(self):
        self.assertEqual(cutoff(np.arange(CAL)),1899)
        with self.assertRaises(ArithmeticError):
            cutoff(np.full(CAL,np.nan))
        row = estimate(np.array([0.,3.,4.,np.nan]),3.,4)
        self.assertEqual((row['reject'],row['nonreject'],row['failed']),(1,2,1))
        self.assertEqual(row['rate'],.25)

    def test_analytic_reference_and_lr(self):
        for g,m in [(4,40),(8,20),(16,10)]:
            self.assertAlmostEqual(exact_power(g,m,0),.05)
            self.assertGreater(exact_power(g,m,.5),exact_power(g,m,.1))
            for rho in (0.,.1,.5):
                y = np.random.default_rng(g).normal(size=(g,m))*np.sqrt(1-rho)
                y += np.random.default_rng(m+1).normal(size=(g,1))*np.sqrt(rho)
                within = y.var(1).mean()
                between = y.mean(1).var()
                e = within*m/(m-1)
                b = max(0.,between-e/m)
                expected = (g*m*np.log(y.var())-g*(m-1)*np.log(e)
                            -g*np.log(e+m*b)) if b>0 else 0.
                self.assertAlmostEqual(fast_lr(y,np.full(g,m),-100.,0.),expected,places=5)

    def test_v12_replay(self):
        ref = next(r for r in read('PATHS_v12') if r['panel']=='null')
        row = old_trial(('null',8,False,0,0))[0]
        for k in ['attempts','valid','exceed','state']:
            self.assertEqual(str(row[k]),ref[k])

    def test_grid(self):
        cuts = read('NULL_v13')
        power = read('POWER_v13')
        fixed = read('FIXED_v13')
        self.assertEqual(len(cuts),len(DESIGNS)*len(RATES))
        self.assertEqual(len(power),len(cuts)*len(TRUE))
        self.assertEqual(len(fixed),3*len(RATES)*len(TRUE))
        def key(r):
            return (int(r['groups']),r['design'],int(r['target']))
        thresholds = {key(r):float(r['critical']) for r in cuts}
        self.assertEqual(len(thresholds),len(cuts))
        for r in cuts:
            self.assertTrue(.95*CAL<=int(r['valid'])<=CAL)
        for r in power+fixed:
            self.assertEqual(int(r['attempts']),N)
            self.assertEqual(sum(int(r[k]) for k in ('reject','nonreject','failed')),N)
            self.assertAlmostEqual(float(r['rate']),int(r['reject'])/N)
            ci = binomtest(int(r['reject']),N).proportion_ci()
            self.assertAlmostEqual(float(r['low']),ci.low)
            self.assertAlmostEqual(float(r['high']),ci.high)
            if 'size' in r:
                self.assertEqual(int(r['groups'])*int(r['size']),160)
            else:
                self.assertEqual(float(r['critical']),thresholds[key(r)])
                self.assertEqual(r['metric'],'type1' if float(r['truth'])==0 else 'power')
        for r in read('PAIRED_v13'):
            self.assertAlmostEqual(float(r['delta']),(int(r['only_current'])-int(r['only_5']))/int(r['paired']))

    def test_adaptive_validation(self):
        checks = read('CHECK_v13')
        rows = read('DIRECT_v13')
        self.assertEqual(len(checks),2*len(CASES))
        self.assertEqual(len(rows),COUNT*len(checks))
        for s in checks:
            sample = [r for r in rows if all(s[k]==r[k] for k in ('groups','design','target','truth'))]
            self.assertEqual(len(sample),COUNT)
            for state in ('reject','retain','numerical','inconclusive'):
                self.assertEqual(sum(r['state']==state for r in sample),int(s[state]))
            self.assertAlmostEqual(int(s['reject'])/COUNT,float(s['rate']))
            self.assertEqual(sum(int(r['attempts']) for r in sample),int(s['attempts']))
            self.assertTrue(all(int(r['attempts']) in (0,*LOOKS) for r in sample))
            self.assertLessEqual(int(s['agree']),int(s['decisive']))

    def test_independent_repeat(self):
        rows = read('REPEAT_v13')
        self.assertEqual({(int(r['groups']),float(r['truth'])) for r in rows},
                         {(g,h) for g in (4,8,16) for h in (0,.1)})
        for r in rows:
            self.assertEqual(int(r['groups'])*int(r['size']),160)
            self.assertTrue(.95*4999<=int(r['valid'])<=4999)
            self.assertEqual(int(r['attempts']),2000)
            self.assertEqual(sum(int(r[k]) for k in ('reject','nonreject','failed')),2000)
            self.assertAlmostEqual(float(r['rate']),int(r['reject'])/2000)

    def test_explorer_and_fixed_reference(self):
        from vm_pe09_report_v13 import render
        with (ROOT/'VM_PE09_EXPLORER_v13.html').open(encoding='utf8') as stream:
            self.assertEqual(stream.read(),render())
        primary = {(r['target'],r['truth']):r for r in read('POWER_v13')
                   if r['groups']=='8' and r['design']=='20-20'}
        for r in read('FIXED_v13'):
            if r['groups']=='8':
                original = primary[r['target'],r['truth']]
                for k in ('critical','rate','low','high','failed','reject','nonreject'):
                    self.assertEqual(r[k],original[k])
            self.assertAlmostEqual(float(r['uncensored_exact']),exact_power(
                int(r['groups']),int(r['size']),float(r['truth'])))

    def test_direct_hypothesis_and_pairing(self):
        for g,u,rate in CASES:
            with patch('vm_pe09_direct_v13.adaptive_trial',return_value=[{}]) as run:
                trial((g,u,rate,10,52))
            y,sizes,limit,candidate,_,meta = run.call_args.args
            self.assertEqual(candidate,0.)
            self.assertEqual(meta['truth'],.1)
            ref_sizes,data = simulate(g,u,10,1,50,50)
            np.testing.assert_array_equal(sizes,ref_sizes)
            np.testing.assert_array_equal(y,np.where(data[2]<limit,np.nan,data[2]))
