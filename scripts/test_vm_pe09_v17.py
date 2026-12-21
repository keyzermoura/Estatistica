import json
import unittest
from scipy.stats import binom
from vm_pe09_matrix_v16 import interval
from vm_pe09_v12 import assess
from vm_pe09_v17 import plan, tasks, expected, BLOCK
from vm_pe09_summary_v17 import ROOT, audit, display, minimum_hits, projections, read, validate, worst_case

class Precision(unittest.TestCase):
    def test_conservative(self):
        rows = list(worst_case())
        self.assertEqual([r['studies'] for r in rows],[1100,625])
        for r in rows:
            self.assertLessEqual(r['maximum'],r['tolerance'])
            self.assertGreater(r['previous'],r['tolerance'])

    def test_expected_width(self):
        for n,p in [(25,.05),(50,.85)]:
            exact = 0.
            for k in range(n+1):
                low,high = interval(k,n)
                exact += binom.pmf(k,n,p)*(high-low)/2
            self.assertAlmostEqual(expected(n,p),exact)
        for r in plan():
            self.assertLessEqual(r['expected'],r['tolerance'])
            self.assertGreater(r['previous'],r['tolerance'])
            self.assertEqual(r['studies']%BLOCK,0)

    def test_new_stream(self):
        jobs = tasks()
        self.assertEqual(len(jobs),1050)
        self.assertEqual(len(set(jobs)),len(jobs))
        self.assertTrue(all(j>=100 and rate==30 for _,_,rate,_,j in jobs))

    def test_thresholds(self):
        self.assertEqual(minimum_hits(350,.8),295)
        self.assertEqual(minimum_hits(200,.9),189)
        for r in projections():
            k,n = r['minimum'],r['studies']
            self.assertGreaterEqual(interval(k,n)[0],r['goal'])
            self.assertLess(interval(k-1,n)[0],r['goal'])
            self.assertGreaterEqual(r['probability'],r['requested'])
            self.assertAlmostEqual(binom.sf(k-1,n,r['reference']),r['probability'])

    def test_reconciliation(self):
        rows,checks = read('BOOT_v17'),read('RECHECK_v17')
        validate(rows,checks)
        with self.assertRaises(ValueError):
            validate(rows[:-1],checks)
        with self.assertRaises(ValueError):
            validate(rows,checks+checks[:1])
        for r in rows+checks:
            n,v,k = [int(r[key]) for key in ('attempts','valid','exceed')]
            if n:
                self.assertEqual(assess(n,v,k)['state'],r['state'])
            else:
                self.assertEqual(r['state'],'numerical')
        self.assertTrue(all(int(r['attempts'])==4999 for r in checks))
        data = list(audit(rows,checks))
        self.assertEqual(len(data),12)
        self.assertEqual(len(read('AUDIT_v17')),12)
        for r,stored in zip(data,read('AUDIT_v17')):
            self.assertEqual(r['reject']+r['retain']+r['unresolved'],r['studies'])
            self.assertAlmostEqual(r['rate'],float(stored['rate']))
            self.assertAlmostEqual((r['high']-r['low'])/2,float(stored['half']))
        result = list(display(data))
        self.assertEqual(result,json.loads((ROOT.parents[1]/'src/pages/steps/power-v17.json').read_text(encoding='utf8')))
        for design in result:
            for name in ('null','power'):
                first,second,upper = [design[mode][name] for mode in ('primary','independent','upper')]
                self.assertEqual(first['n'],second['n'])
                self.assertLessEqual(first['reject'],second['reject'])
                self.assertLessEqual(second['reject'],upper['reject'])
                self.assertEqual(first['reject']+first['unresolved'],upper['reject']+upper['unresolved'])
