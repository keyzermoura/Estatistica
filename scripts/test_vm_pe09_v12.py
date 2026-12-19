import csv
import unittest
import numpy as np
from vm_pe09_v5 import ROOT
from vm_pe09_v10 import design, settings, LIMIT, generate, objective
from vm_pe09_score_v12 import score
from vm_pe09_v12 import LOOKS, OUTER, assess
from vm_pe09_audit_v12 import regions, operating


def read(label):
    with (ROOT/('VM_PE09_'+label+'.csv')).open(encoding='utf8') as stream:
        return list(csv.DictReader(stream))


class PrecisionTests(unittest.TestCase):
    def test_score_independent_differences(self):
        for unequal in (False,True):
            sizes = design(8,unequal)
            _,data = generate(np.random.default_rng(299),sizes,LIMIT,settings(50),1)
            y = data[0]
            y[0,:] = np.nan
            fun = objective(y,sizes,LIMIT)
            jac = score(y,sizes,LIMIT)
            for b in (0.,.001,.1,.5):
                theta = np.array([.1,-.1,b])
                value,gradient = jac(theta)
                self.assertAlmostEqual(fun(theta),value,places=9)
                h = 1e-6
                for i,step in enumerate(h*np.eye(3)):
                    if b==0 and i==2:
                        diff = (-3*value+4*fun(theta+step)-fun(theta+2*step))/(2*h)
                    else:
                        diff = (fun(theta+step)-fun(theta-step))/(2*h)
                    self.assertAlmostEqual(diff,gradient[i],delta=1.e-5)

    def test_decision_regions(self):
        for n in LOOKS:
            reject,retain = regions(n)
            middle = 'inconclusive' if n==LOOKS[-1] else 'continue'
            boundaries = np.flatnonzero(np.diff(reject.astype(int)+2*retain))
            for k in {0,n,*boundaries,*(boundaries+1)}:
                expected = 'reject' if reject[k] else 'retain' if retain[k] else middle
                self.assertEqual(assess(n,n,int(k))['state'],expected)

    def test_invalid_and_failed(self):
        for args in [(100,100,1),(49,50,1),(49,45,46),(49,49,-1)]:
            with self.assertRaises(ValueError):
                assess(*args)
        self.assertEqual(assess(49,46,20)['state'],'numerical')
        self.assertEqual(assess(4999,4999,250)['state'],'inconclusive')
        self.assertEqual(assess(199,199,0)['state'],'reject')
        self.assertEqual(assess(199,191,0)['state'],'continue')

    def test_exact_propagation(self):
        for row in read('STOPPING_v12'):
            result = operating(float(row['tail']))
            self.assertAlmostEqual(sum(result[k] for k in ('reject','retain','inconclusive')),1.)
            self.assertLessEqual(result['wrong_side'],.05)
            for k,x in result.items():
                self.assertAlmostEqual(float(row[k]),x)

    def test_audit(self):
        rows = read('SCORE_v12')
        self.assertEqual(len(rows),24)
        self.assertGreaterEqual(sum(int(r['valid']) for r in rows),228)
        for r in rows:
            self.assertLess(float(r['max_error']),1.e-5)

    def test_published_decisions(self):
        paths = {}
        for r in read('PATHS_v12'):
            key = (r['panel'],r['groups'],r['design'],r['icc'],r['study'])
            paths.setdefault(key,[]).append(r)
        self.assertEqual(len(paths),24+4*OUTER)
        final = []
        for path in paths.values():
            n0 = k0 = v0 = 0
            for i,r in enumerate(path):
                n,v,k = (int(r[f]) for f in ('attempts','valid','exceed'))
                if not n:
                    self.assertEqual(r['state'],'numerical')
                    self.assertEqual(len(path),1)
                    break
                self.assertEqual(n,LOOKS[i])
                self.assertTrue(0<=k-k0<=v-v0<=n-n0)
                check = assess(n,v,k)
                self.assertEqual(check['state'],r['state'])
                self.assertEqual(r['state']=='continue',i<len(path)-1)
                for side in ('lower','upper'):
                    self.assertAlmostEqual(float(r[side]),check[side])
                n0,v0,k0 = n,v,k
            final.append(path[-1])
        for s in read('ERROR_v12'):
            sample = [r for r in final if r['panel']==s['panel'] and
                      (s['panel']=='challenge' or (float(s['icc'])==float(r['icc']) and s['design']==r['design']))]
            self.assertEqual(int(s['cases']),len(sample))
            for state in ('reject','retain','numerical','inconclusive'):
                self.assertEqual(int(s[state]),sum(r['state']==state for r in sample))
            if s['panel']=='null':
                rate = int(s['reject'])/len(sample)
                self.assertAlmostEqual(float(s['type1']),rate)
                self.assertTrue(float(s['low'])<=rate<=float(s['high']))
                self.assertAlmostEqual(float(s['unresolved_upper']),1-int(s['retain'])/len(sample))

    def test_challenge_comparison(self):
        from vm_pe09_audit_v12 import paired
        rows = read('PAIRED_v12')
        self.assertEqual(len(rows),24)
        for r,expected in zip(rows,paired()):
            for field,value in expected.items():
                if isinstance(value,float):
                    self.assertAlmostEqual(float(r[field]),value)
                else:
                    self.assertEqual(r[field],value)
