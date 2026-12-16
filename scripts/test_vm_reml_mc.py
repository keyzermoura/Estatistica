"""Verificações independentes dos intervalos e da tabela publicada."""
import csv
import json
import unittest

import numpy as np
from scipy.stats import chi2, f
from vm_reml_mc import intervals, spectrum, trial, SEED, RUNNER, VARIANCES


class MonteCarlo(unittest.TestCase):
    def test_balanced(self):
        a = np.repeat([0, 1], 10)
        for g, p, size in [(np.tile(np.repeat(np.arange(5), 2), 2), 4, 4),
                           (np.repeat(np.arange(10), 2), 8, 2)]:
            eig, transform = spectrum(a, g)
            q = 18 - p
            np.testing.assert_allclose(eig, [0] * q + [size] * p, atol=1e-10)
            np.testing.assert_allclose(transform @ transform.T, np.eye(18), atol=1e-10)
            group, residual, ratio = intervals(eig, np.sqrt([1] * q + [8] * p))
            np.testing.assert_allclose(residual, q / chi2.ppf([.975, .025], q))
            np.testing.assert_allclose(ratio, np.maximum(0, (8 / f.ppf([.975, .025], p, q) - 1) / size))
            np.testing.assert_allclose(group, np.maximum(0, (8 * p / chi2.ppf([.9875, .0125], p)
                - q / chi2.ppf([.0125, .9875], q)) / size))

    def test_empty_and_unsupported(self):
        self.assertIsNone(intervals(np.ones(3), np.ones(3)))
        bounds = intervals(np.array([0., 0., 1.]), np.array([1., 1., 0.]))
        self.assertIsNone(bounds[0])
        self.assertIsNone(bounds[2])

    def test_paired_losses(self):
        for design in ('nested', 'crossed'):
            prev = None
            for loss in (0, 1, 2, 4):
                rows = json.loads(trial(design, 1., 1., loss, [SEED, 2, 7])[0])['rows']
                self.assertEqual(len(rows), 20-loss)
                if prev is not None:
                    self.assertTrue(all(r in prev for r in rows))
                prev = rows

    def test_published(self):
        path = RUNNER.parents[1] / 'docs/auditoria/VM_REML_MC_v1.csv'
        with path.open(encoding='utf8') as handle:
            rows = list(csv.DictReader(handle))
        self.assertEqual(len(rows), 32)
        self.assertEqual({(r['design'], float(r['group']), float(r['residual']), int(r['loss_pct'])) for r in rows},
                         {(d, g, e, loss) for d in ('crossed', 'nested') for g, e in VARIANCES for loss in (0,5,10,20)})
        for r in rows:
            self.assertEqual(int(r['trials']), 1000)
            self.assertEqual(int(r['converged']) + sum(json.loads(r['failures']).values()), 1000)
            for k in ('group','residual','ratio'):
                n = int(r['interval_trials'])
                hits = int(r[k+'_hits'])
                self.assertLessEqual(hits + int(r[k+'_empty']), n)
                self.assertAlmostEqual(float(r[k+'_coverage']), hits / n)


if __name__ == '__main__':
    unittest.main()
