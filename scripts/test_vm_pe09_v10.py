import csv
import unittest
from unittest.mock import patch

import numpy as np
from scipy.optimize import minimize_scalar
from vm_pe09_v5 import ROOT
import vm_pe09_v10 as v
from vm_pe09_coverage_v10 import Profile, STUDIES, ENDPOINTS, studies


def read(name):
    with (ROOT/('VM_PE09_'+name+'_v10.csv')).open(encoding='utf8') as stream:
        return list(csv.DictReader(stream))


class LikelihoodRatioTests(unittest.TestCase):
    def test_analytic_balanced(self):
        # Direct complete-data ML from group means and within-group SS.
        for shift in (0.,.35):
            y = np.tile(np.linspace(-1,1,10),(8,1))+np.arange(8)[:,None]*shift
            p = Profile(y,np.full(8,10),-100)
            between = y.mean(1).var()
            w = y.var(1).sum()*10
            residual = w/(72 if shift else 80)
            b = max(0.,between-residual/10)
            def dev(e,b):
                m = b+e/10
                return 72*np.log(e)+w/e+8*(np.log(m)+between/m)
            self.assertAlmostEqual(p.theta[2],b,places=4)
            if not shift:
                self.assertEqual(p.theta[2],0.)
            for cuts in (None,np.full(len(v.ANCHORS),2.)):
                lo,hi = p.interval(cuts)
                self.assertTrue(0<=lo<=b<=hi)
                for candidate in (0.,.1,lo,hi):
                    optimum = minimize_scalar(lambda e:dev(e,candidate),method='bounded',
                                              bounds=(1.e-6,100),options={'xatol':1e-10})
                    self.assertAlmostEqual(p.at(candidate)[0],optimum.fun-dev(residual,b),places=5)
                    if candidate>0 and candidate in (lo,hi):
                        self.assertAlmostEqual(p.gap(candidate,cuts),0,places=4)

    def test_instrument_units(self):
        sizes,data = studies(8,True,10)
        y = data[0]
        p = Profile(y,sizes,v.LIMIT)
        scaled = Profile(2*y+5,sizes,2*v.LIMIT+5)
        cuts = np.linspace(1.5,5.,len(v.ANCHORS))
        self.assertAlmostEqual(p.gap(.1,cuts),scaled.gap(.4,cuts),places=5)
        np.testing.assert_allclose(scaled.interval(cuts),4*np.array(p.interval(cuts)),atol=1e-5)

    def test_constrained_bootstrap(self):
        sizes,data = studies(8,False,50)
        for candidate in (0.,.1):
            with patch.object(v,'calibrate',return_value={'critical':2.}) as simulated:
                row = v.fitted_bootstrap(data[0],sizes,v.LIMIT,candidate,None)
            _,n,limit,theta,_ = simulated.call_args.args
            self.assertEqual(limit,v.LIMIT)
            np.testing.assert_array_equal(sizes,n)
            self.assertEqual(theta[2],candidate)
            self.assertAlmostEqual(row['observed'],v.lr(data[0],sizes,v.LIMIT,candidate))
            self.assertLess(v.objective(data[0],sizes,v.LIMIT)(theta),
                            v.objective(data[0],sizes,v.LIMIT)([2.,0.,candidate]))

    def test_rank_and_failures(self):
        with patch.object(v,'lr',side_effect=list(range(99))):
            row = v.calibrate(np.random.default_rng(12),np.array([5,35]*2),v.LIMIT,[0.,0.,0.],99)
        self.assertEqual(row['critical'],94)
        with patch.object(v,'lr',side_effect=ArithmeticError):
            with self.assertRaises(ArithmeticError):
                v.calibrate(np.random.default_rng(12),np.array([5,35]*2),v.LIMIT,[0.,0.,0.],99)
        with self.assertRaises(ArithmeticError):
            v.statistic(0.,1.)
        with self.assertRaises(ValueError):
            v.constrained(None,-.1,[0.,0.])

    def test_zero_independent_of_nuisance(self):
        sizes,data = studies(4,False,0)
        p = Profile(data[0],sizes,v.LIMIT)
        self.assertEqual(p.at(0)[1],0)
        self.assertAlmostEqual(p.gap(0,np.full(len(v.ANCHORS),v.CUTOFF)),p.gap(0))

    def test_calibration_table(self):
        table = v.table()
        self.assertEqual(len(table),len(v.DESIGNS))
        rows = read('CUTOFF')
        self.assertEqual(len(rows),len(v.DESIGNS)*len(v.ANCHORS))
        for r in rows:
            self.assertTrue(.95*v.B<=int(r['valid'])<=v.B)
            self.assertEqual(int(r['attempts']),v.B)
            self.assertTrue(0<=float(r['mass_zero'])<=1)

    def test_coverage_accounting(self):
        table = v.table()
        def key(row):
            return int(row['groups']),row['design']=='5-35',round(float(row['icc'])*100)
        studies_by_case = {}
        for r in read('LR_STUDIES'):
            studies_by_case.setdefault(key(r),[]).append(r)
        summaries = read('LR_COVERAGE')
        self.assertEqual(len(summaries),2*len(v.DESIGNS)*len(v.TARGETS))
        for s in summaries:
            g,u,i = key(s)
            sample = studies_by_case[g,u,i]
            self.assertEqual(sorted(int(r['study']) for r in sample),list(range(1,STUDIES+1)))
            method = s['method']
            cutoff = table[g,u][0] if method=='calibrated' else v.CUTOFF
            valid = [r for r in sample if r[method]]
            hits = sum(float(r['lr_true'])<=(float(r['cut_true']) if method=='calibrated'
                                                 else v.CUTOFF) for r in valid)
            rejected = sum(float(r['lr_zero'])>cutoff for r in valid)
            self.assertEqual(len(valid),int(s['valid']))
            self.assertEqual(hits,int(s['hits']))
            self.assertEqual(rejected,int(s['reject_zero']))
            self.assertAlmostEqual(hits/STUDIES,float(s['hits_per_attempt']))
            self.assertAlmostEqual(hits/len(valid),float(s['coverage']))
            if i==0:
                self.assertEqual(hits+rejected,len(valid))
            actual = [r for r in valid if r[method+'_lo']]
            self.assertEqual(len(actual),int(s['intervals']))
            mismatch = 0
            for r in actual:
                self.assertLessEqual(int(r['study']),ENDPOINTS)
                lo,hi = float(r[method+'_lo']),float(r[method+'_hi'])
                self.assertTrue(0<=lo<=float(r['estimate'])<=hi)
                self.assertEqual(lo==0,float(r['lr_zero'])<=cutoff)
                mismatch += (lo<=i/100<=hi)!=bool(int(r[method]))
            self.assertEqual(mismatch,int(s['mismatch']))

    def test_direct_comparison(self):
        rows = read('LR_DIRECT')
        self.assertEqual(len(rows),len(v.DESIGNS)*6)
        for r in rows:
            decision = float(r['observed'])<=float(r['critical'])
            approx = float(r['observed'])<=float(r['interpolated'])
            self.assertEqual(int(r['agree']),int(decision==approx))
            self.assertGreaterEqual(int(r['valid']),.95*int(r['attempts']))

    def test_challenge_selection(self):
        from vm_pe09_challenge_v10 import challenges
        rows = read('LR_CHALLENGE')
        expected = list(challenges())
        self.assertEqual(len(rows),len(expected))
        for r,(g,u,icc,idx,_) in zip(rows,expected):
            self.assertEqual(int(r['study']),idx+1)
            self.assertGreater(idx+1,3)
            self.assertEqual(float(r['icc']),icc/100)
            self.assertEqual(int(r['groups']),g)
            self.assertEqual(r['design']=='5-35',u)
            decision = float(r['observed'])<=float(r['critical'])
            approx = float(r['observed'])<=float(r['interpolated'])
            self.assertEqual(int(r['agree']),int(decision==approx))

    def test_boundary_replication(self):
        from vm_pe09_boundary_v10 import CALIBRATION, VALIDATION
        rows = read('BOUNDARY')
        self.assertEqual(len(rows),len(v.DESIGNS)*3)
        for g,u in v.DESIGNS:
            sample = [r for r in rows if int(r['groups'])==g and (r['design']=='5-35')==u]
            self.assertEqual(len({r['valid'] for r in sample}),1)
            ordered = sorted(sample,key=lambda r:float(r['critical']))
            rejects = [int(r['reject']) for r in ordered]
            self.assertEqual(rejects,sorted(rejects,reverse=True))
            for r in sample:
                self.assertTrue(.95*CALIBRATION<=int(r['expanded_valid'])<=CALIBRATION)
                self.assertTrue(.95*VALIDATION<=int(r['valid'])<=VALIDATION)
                self.assertAlmostEqual(int(r['reject'])/int(r['valid']),float(r['rate']))

    def test_direct_mc_precision(self):
        for name in ('LR_DIRECT','LR_CHALLENGE'):
            for r in read(name):
                n,k = int(r['valid']),int(r['exceed'])
                self.assertAlmostEqual(float(r['p_mc']),(1+k)/(1+n))
                lower,upper = float(r['tail_low']),float(r['tail_high'])
                self.assertTrue(lower<=k/n<=upper)
                self.assertEqual(int(r['unresolved']),int(lower<=.05<=upper))
                self.assertEqual(float(r['observed'])>float(r['critical']),float(r['p_mc'])<=.05)
