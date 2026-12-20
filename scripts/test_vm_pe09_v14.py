import json
import unittest
from collections import Counter
from scipy.stats import binomtest
from vm_pe09_direct_v14 import tasks, CASES, COUNT
from vm_pe09_matrix_v14 import ROOT, matrix, classify, read
from vm_pe09_size_v14 import PLANS, COUNTS, batch

class TestPlanning(unittest.TestCase):
    def test_decisions(self):
        n = dict(low='.04',high='.06',failed=0)
        p = dict(low='.8',high='.9',failed=0)
        self.assertEqual(classify(n,p,.8),'atingida')
        self.assertEqual(classify(n,p,.9),'inconclusiva')
        self.assertEqual(classify(n,dict(p,high='.89'),.9),'insuficiente')
        self.assertEqual(classify(dict(n,low='.051'),p,.8),'rever erro I')
        self.assertEqual(classify(n,dict(p,failed=1),.8),'rever ajuste')

    def test_dimensions(self):
        data = read('SIZE_v14')
        self.assertEqual(len(data),2*len(PLANS))
        for r in data:
            n = COUNTS[1+int(float(r['truth'])>0)]
            self.assertEqual(int(r['total']),int(r['groups'])*int(r['per_group']))
            self.assertEqual(int(r['calibration']),COUNTS[0])
            self.assertEqual(sum(int(r[k]) for k in ('reject','nonreject','failed')),n)
            ci = binomtest(int(r['reject']),n).proportion_ci()
            self.assertAlmostEqual(float(r['low']),ci.low)
            self.assertAlmostEqual(float(r['high']),ci.high)

    def test_streams(self):
        key = (16,190,0,1998)
        self.assertEqual(batch(key),batch(key))
        self.assertNotEqual(batch(key),batch((16,190,1,1499)))

    def test_adaptive(self):
        data = read('DIRECT_v14')
        self.assertEqual(len(data),len(tasks()))
        self.assertEqual(len(set(tasks())),len(data))
        for r in read('CHECK_v14'):
            group = [a for a in data if all(a[k]==r[k] for k in ('groups','design','target','truth'))]
            self.assertEqual(len(group),COUNT)
            states = Counter(a['state'] for a in group)
            for s in ('reject','retain','inconclusive','numerical'):
                self.assertEqual(states[s],int(r[s]))
            self.assertLessEqual(int(r['agree']),int(r['decisive']))
            for k in ('valid','attempts'):
                self.assertEqual(sum(int(a[k]) for a in group),int(r[k]))
        self.assertEqual(len(read('CHECK_v14')),2*len(CASES))

    def test_ui(self):
        rows = list(matrix())
        self.assertEqual(len(rows),30)
        self.assertEqual(len(read('MATRIX_v14')),30)
        self.assertEqual(rows,json.loads((ROOT.parents[1]/'src/pages/steps/power-v14.json').read_text(encoding='utf8')))
        self.assertEqual(sum(bool(r['bootstrap']) for r in rows),4)
        for r in rows:
            if r['goal90']=='atingida':
                self.assertEqual(r['goal80'],'atingida')
