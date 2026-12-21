import json
import unittest
from unittest.mock import patch

import numpy as np
from scipy.stats import norm
from vm_pe09_v16 import external, tasks, trial, RATES
from vm_pe09_boot_v15 import adaptive
from vm_pe09_v12 import assess
from vm_pe09_v15 import sample, batch, LIMIT
from vm_pe09_matrix_v16 import ROOT, read, index, matrix, paired, decision, summary

class AdaptiveConfirmation(unittest.TestCase):
    def test_thresholds(self):
        latent = external(32,95,1,0)
        self.assertEqual(len(set(tasks())),1040)
        self.assertFalse(np.array_equal(latent,external(32,95,0,0)))
        for rate in RATES:
            with patch('vm_pe09_v16.adaptive',return_value={}) as mock:
                row = trial((32,95,rate,1,0))
                y,sizes,_,limit = mock.call_args.args
                self.assertEqual(limit,norm.ppf(rate/100))
                np.testing.assert_array_equal(sizes,np.full(32,95))
                np.testing.assert_array_equal(y,np.where(latent<limit,np.nan,latent))
                self.assertEqual(row['censored'],np.isnan(y).sum())

    def test_fitted_null_and_recensoring(self):
        limit = norm.ppf(.10)
        sizes = np.full(4,20)
        null = np.array([.01,-.05,0.])
        samples = []
        def mocked(y,s,cut):
            samples.append(y)
            self.assertEqual(cut,limit)
            return 0.,null
        from vm_pe09_v9 import generate
        with patch('vm_pe09_boot_v15.fit',side_effect=mocked), patch(
                'vm_pe09_boot_v15.generate',wraps=generate) as gen:
            stats = adaptive(np.zeros((4,20)),sizes,np.random.default_rng(10),limit)
            self.assertEqual(stats['state'],'retain')
            self.assertEqual(gen.call_args.args[2],limit)
            np.testing.assert_array_equal(gen.call_args.args[3],null)
            self.assertEqual(len(samples),50)
            self.assertTrue(np.isnan(samples[1:]).any())
            self.assertGreaterEqual(np.nanmin(samples[1:]),limit)

    def test_legacy_default(self):
        def draw(*args):
            return sample(24,120,2,np.random.default_rng(1),*args)
        np.testing.assert_array_equal(draw(),draw(LIMIT))
        key = (24,120,1,2,1999)
        self.assertEqual(batch(key),batch((*key,LIMIT)))

    def test_decisions(self):
        def stats(k,u=0):
            return summary([dict(state=s,attempts=49,valid=49) for s in
                           ['reject']*k+['inconclusive']*u+['retain']*(100-k-u)])
        null = stats(5)
        self.assertEqual(decision(null,stats(99),.9),'atingida')
        self.assertEqual(decision(null,stats(50),.8),'insuficiente')
        self.assertEqual(decision(null,stats(50,40),.8),'inconclusiva')
        self.assertEqual(decision(stats(30),stats(99),.9),'rever erro I')
        self.assertEqual(decision(dict(null,numerical=1),stats(99),.9),'rever ajuste')

    def test_reconciliation(self):
        rows = read('BOOT_v16')
        groups = index(rows)
        with self.assertRaises(ValueError):
            index(rows[:-1])
        with self.assertRaises(ValueError):
            index(rows+[rows[0]])
        self.assertEqual(len(rows),1040)
        for r in rows:
            a,v,k = [int(r[key]) for key in ('attempts','valid','exceed')]
            self.assertEqual(int(r['fits']),a)
            if a:
                self.assertEqual(assess(a,v,k)['state'],r['state'])
            else:
                self.assertEqual(r['state'],'numerical')
        for (g,m,rate,t),records in groups.items():
            for j,row in records.items():
                self.assertLessEqual(int(row['censored']),int(groups[g,m,30,t][j]['censored']))
        results = list(matrix(groups))
        self.assertEqual(len(results),10)
        self.assertEqual(len(read('MATRIX_v16')),10)
        self.assertEqual(len(read('PAIRED_v16')),12)
        self.assertEqual(len(read('SIZE_v16')),24)
        self.assertEqual(sum(r['power_n']+r['null_n'] for r in results),1040)
        self.assertEqual(results,json.loads((ROOT.parents[1]/'src/pages/steps/power-v16.json').read_text(encoding='utf8')))
        for actual,stored in zip(results,read('MATRIX_v16')):
            for key,value in actual.items():
                if isinstance(value,float):
                    self.assertAlmostEqual(value,float(stored[key]))
                else:
                    self.assertEqual(str(value),stored[key])
        for r,stored in zip(paired(groups),read('PAIRED_v16')):
            for key,value in r.items():
                self.assertEqual(float(value),float(stored[key]))
            self.assertEqual(r['decisive']+r['unresolved'],40)
            self.assertLessEqual(r['only_current']+r['only_reference'],r['decisive'])
