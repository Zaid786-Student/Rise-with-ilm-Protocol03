import unittest
from payments import features, generate, vector, DAY


class LedgerTests(unittest.TestCase):
    def test_history(self):
        data = [(10,"A","B",100,"a","Delhi","UPI",1),
                (20,"A","B",300,"b","Delhi","UPI",0),
                (30,"B","A",350,"c","Delhi","UPI",0),
                (4000,"B","A",500,"c","Delhi","UPI",0)]
        rows = features(data)
        self.assertEqual(rows[1]["mean"],100)
        self.assertEqual(rows[1]["recent"],1)
        self.assertTrue(rows[1]["new_device"])
        self.assertEqual(rows[2]["inflow"],400)
        self.assertEqual(rows[3]["inflow"],0)
        self.assertEqual(rows[3]["recent"],0)
        self.assertEqual(rows[:2],features(data[:2]))
        self.assertEqual(list(map(vector, rows)),list(map(vector,features([x[:-1]+(1-x[-1],) for x in data]))))

    def test_replay(self):
        data = generate()
        self.assertEqual(data,generate())
        self.assertEqual(len(data),50220)
        self.assertTrue(all(0<=x[0]<90*DAY and x[1]!=x[2] for x in data))
        examples = [x for x in features(data) if x["amount"]==148000 and x["inflow"]==150000]
        self.assertEqual({x["label"] for x in examples},{0,1})
