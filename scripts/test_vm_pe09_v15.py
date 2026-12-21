import json
import unittest
from unittest.mock import patch
from scipy.special import log_ndtr
from vm_pe09_score_v12 import score, mills
from vm_pe09_v15 import fit, sample, LIMIT, np, PLANS
from vm_pe09_matrix_v15 import ROOT, read, audit
from vm_pe09_v10 import lr

class Confirmation(unittest.TestCase):
    def test_left_tail(self):
        z = np.array([-1e10,-1e4,-10.,-2.,0.])
        with np.errstate(over='raise',invalid='raise'):
            ratio = mills(z,log_ndtr(z))
        np.testing.assert_allclose(ratio[:2],-z[:2],rtol=2e-8)
        np.testing.assert_allclose(ratio[2:],np.exp(-z[2:]**2/2-log_ndtr(z[2:]))/np.sqrt(2*np.pi))

    def test_gradient(self):
        sizes = np.full(16,30)
        y = sample(16,30,2,np.random.default_rng(874))
        a,b = score(y,sizes,LIMIT),score(y,sizes,LIMIT,stable=True)
        for var in (0,.01):
            x = [0.,-.1,var]
            self.assertAlmostEqual(a(x)[0],b(x)[0])
            np.testing.assert_allclose(a(x)[1],b(x)[1],atol=1e-8)

    def test_reference(self):
        for p in (1,2):
            sizes = np.full(24,135)
            y = sample(24,135,p,np.random.default_rng(500+p))
            value,null = fit(y,sizes)
            self.assertEqual(null[2],0.)
            self.assertAlmostEqual(value,lr(y,sizes,LIMIT,0.),places=4)
            shifted = fit(y+3,sizes,LIMIT+3)[0]
            self.assertAlmostEqual(value,shifted,places=5)

    def test_fallback(self):
        sizes = np.full(24,135)
        y = sample(24,135,2,np.random.default_rng(421))
        value = fit(y,sizes)[0]
        with patch('vm_pe09_v15.primary',side_effect=ArithmeticError):
            self.assertAlmostEqual(fit(y,sizes)[0],value,places=4)
        with self.assertRaises(ValueError):
            fit(np.full_like(y,np.nan),sizes)

    def test_recovery(self):
        for source,n in [('REPLAY',10),('RETRY',11)]:
            rows = read(source+'_v15')
            self.assertEqual(len(rows),n)
            self.assertTrue(all(np.isfinite(float(r['lr'])) and float(r['lr'])>=0 for r in rows))

    def test_results(self):
        data = read('SIZE_v15')
        self.assertEqual(len(data),4*len(PLANS))
        for r in data:
            self.assertEqual(sum(int(r[k]) for k in ('reject','nonreject','failed')),int(r['studies']))
        boot = read('BOOT_v15')
        self.assertEqual(len(boot),322)
        self.assertEqual([r['study'] for r in boot if r['m']=='0'],['20','35'])
        for r in boot:
            self.assertEqual(r['attempts'],r['fits'])
            self.assertLessEqual(int(r['exceed']),int(r['valid']))
            self.assertLessEqual(int(r['valid']),int(r['fits']))
        rows = sorted(audit(),key=lambda r:r['total'])
        self.assertEqual(rows,json.loads((ROOT.parents[1]/'src/pages/steps/power-v15.json').read_text(encoding='utf8')))
        for r in rows:
            if r['goal90']=='atingida':
                self.assertEqual(r['goal80'],'atingida')
                self.assertGreaterEqual(r['floor'],.9)
