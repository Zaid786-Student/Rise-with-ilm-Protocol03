import unittest
from engine import Engine, metrics, curve, sigmoid
import numpy as np

class EngineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.e = Engine()

    def test_explanation(self):
        for i in range(self.e.first,len(self.e.rows),91):
            r = self.e.explain(i)
            self.assertAlmostEqual(100*sigmoid(r['base']+sum(r['shap'])),r['classifier'])
            self.assertAlmostEqual(.6*r['classifier']+.25*r['rules']+.15*r['isolation'],r['hybrid'])
            self.assertTrue(0<=r['hybrid']<=100)

    def test_what_if(self):
        before = self.e.explain(-1)
        self.assertAlmostEqual(self.e.explain(-1,{'amount':before['amount']})['hybrid'],before['hybrid'])
        self.e.explain(-1,{'amount':1})
        self.assertEqual(before,self.e.explain(-1))

    def test_metrics(self):
        y,s = np.array([1,0,1,0]),np.array([80,80,30,10])
        self.assertEqual(metrics(y,s,50)['f1'],.5)
        self.assertAlmostEqual(curve(y,s),2/3)
        self.assertEqual(len(self.e.rows)-self.e.first,8356)
