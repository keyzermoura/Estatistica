import csv
import unittest
from unittest.mock import patch

import numpy as np
from vm_pe09_v5 import ROOT
import vm_pe09_v11 as v
from vm_pe09_stopping_v11 import operating, regions


def read(name):
    with (ROOT/('VM_PE09_'+name+'.csv')).open(encoding='utf8') as stream:
        return list(csv.DictReader(stream))


def key(r):
    return r['groups'],r['design'],r['icc'],r['study']


class AdaptiveTests(unittest.TestCase):
    def test_exact_decision_edges(self):
        for n,(left,right) in zip(v.LOOKS,[(2,19),(25,56),(76,125)]):
            reject,retain = regions(n)
            self.assertEqual(np.flatnonzero(reject)[-1],left)
            self.assertEqual(np.flatnonzero(retain)[0],right)
            middle = 'inconclusive' if n==v.LOOKS[-1] else 'continue'
            for hits,state in [(left,'reject'),(left+1,middle),(right-1,middle),(right,'retain')]:
                self.assertEqual(v.assess(n,n,hits)['state'],state)

    def test_failed_draws(self):
        self.assertEqual(v.assess(199,195,0)['state'],'continue')
        self.assertEqual(v.assess(199,189,30)['state'],'numerical')
        for args in [(200,200,0),(199,200,1),(199,0,1),(199,199,-1)]:
            with self.assertRaises(ValueError):
                v.assess(*args)

    def test_cumulative_counts_and_fixed_null(self):
        sizes = np.array([5,35]*2)
        y = np.zeros((4,35))
        rng = np.random.default_rng(9)
        theta = [0.,0.,.1]
        calls = []
        def fake_lr(sample,n,limit,b):
            self.assertEqual(limit,-.5)
            self.assertEqual(b,.1)
            self.assertTrue(np.nanmin(sample)>=limit)
            calls.append(1)
            return 2. if len(calls)%20==0 else 0.
        with patch.object(v,'objective'),patch.object(v,'unrestricted',return_value=(theta,0.)), \
                patch.object(v,'constrained',return_value=(theta,1.)),patch.object(v,'lr',fake_lr):
            result = list(v.adaptive(y,sizes,-.5,.1,rng))
        self.assertEqual(len(calls),1999)
        self.assertEqual([r['exceed'] for r in result],[9,39,99])
        self.assertEqual(result[-1]['state'],'inconclusive')

    def test_operating_probabilities(self):
        for r in read('STOPPING_v11'):
            stats = operating(float(r['tail_probability']))
            self.assertAlmostEqual(sum(stats[k] for k in ('reject','retain','inconclusive')),1.)
            self.assertLessEqual(stats['wrong_side'],v.MC_ERROR)
            for k,x in stats.items():
                self.assertAlmostEqual(x,float(r[k]))

    def test_replay_first_look(self):
        rows = read('ADAPTIVE_v11')
        for panel,name in [('direct','LR_DIRECT_v10'),('challenge','LR_CHALLENGE_v10')]:
            prior = {key(r):r for r in read(name)}
            for r in rows:
                if r['panel']==panel and r['target']=='30' and r['attempts']=='199':
                    old = prior.pop(key(r))
                    for field in ('observed','exceed','valid','realized'):
                        self.assertEqual(r[field],old[field])
            self.assertFalse(prior)

    def test_published_paths(self):
        rows = read('ADAPTIVE_v11')
        groups = {}
        for r in rows:
            groups.setdefault((r['panel'],r['target'],*key(r)),[]).append(r)
        self.assertEqual(len(groups),len(list(v.cases())))
        final = []
        for path in groups.values():
            previous = valid = hits = 0
            for i,r in enumerate(path):
                n,k,h = (int(r[field]) for field in ('attempts','valid','exceed'))
                if n==0:
                    self.assertEqual(r['state'],'numerical')
                    break
                self.assertEqual(n,v.LOOKS[i])
                self.assertTrue(0<=h-hits<=k-valid<=n-previous)
                expected = v.assess(n,k,h)
                self.assertEqual(r['state'],expected['state'])
                for field in ('lower','upper'):
                    self.assertAlmostEqual(float(r[field]),expected[field])
                self.assertEqual(i<len(path)-1,r['state']=='continue')
                previous,valid,hits = n,k,h
            final.append(path[-1])
        for s in read('PRECISION_v11'):
            sample = [r for r in final if r['target']==s['target'] and r['panel']==s['panel']]
            self.assertEqual(len(sample),int(s['cases']))
            for field in ('attempts','valid'):
                self.assertEqual(sum(int(r[field]) for r in sample),int(s[field]))
            for state in ('reject','retain','inconclusive','numerical'):
                self.assertEqual(sum(r['state']==state for r in sample),int(s[state]))
