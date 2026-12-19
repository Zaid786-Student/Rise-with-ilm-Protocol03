"""Hybrid scoring. Fits on days 1-60; selects thresholds on 61-75."""
import numpy as np
from payments import generate, features, vector, DAY, FEATURES

def sigmoid(z):
    return 1/(1+np.exp(-np.clip(z,-40,40)))


def fit_logistic(x,y):
    # L2-regularized maximum likelihood via Newton updates.
    a = np.column_stack([np.ones(len(x)),x])
    w = np.zeros(a.shape[1])
    reg = np.eye(len(w))
    reg[0,0] = 0
    for _ in range(25):
        p = sigmoid(a@w)
        curvature = a.T @ ((p*(1-p))[:,None]*a) + reg
        step = np.linalg.solve(curvature, a.T@(p-y)+reg@w)
        w -= step
        if abs(step).max()<1e-7:
            break
    return w


class IsolationForest:
    """Random axis splits, 256-row subsamples and expected path correction."""
    def __init__(self,x):
        self.rng = np.random.default_rng(31)
        self.c = np.zeros(257)
        self.c[1:] = 2*np.cumsum(1/np.arange(1,257))-2
        self.trees = [self.grow(x[self.rng.choice(len(x),256,replace=False)],0) for _ in range(48)]

    def grow(self,x,d):
        if d>=8 or len(x)<2:
            return d+self.c[len(x)]
        lo,hi = x.min(0),x.max(0)
        axes = np.flatnonzero(hi>lo)
        if not len(axes):
            return d+self.c[len(x)]
        j = self.rng.choice(axes)
        cut = self.rng.uniform(lo[j],hi[j])
        left = x[:,j]<cut
        return j,cut,self.grow(x[left],d+1),self.grow(x[~left],d+1)

    def score(self,x):
        paths = np.zeros(len(x))
        def visit(node,ids):
            if not len(ids):
                return
            if isinstance(node,tuple):
                j,cut,a,b = node
                m = x[ids,j]<cut
                visit(a,ids[m])
                visit(b,ids[~m])
            else:
                paths[ids] += node
        for tree in self.trees:
            visit(tree,np.arange(len(x)))
        return np.exp2(-paths/(len(self.trees)*self.c[256]))


RULES = ["Above 5× usual spend","3+ recent payments","Unseen device","Unseen city",
         "New recipient","Night activity","Several credits followed by outflow","Widely shared payee"]

def rules(x):
    a,v,d,c,b,n,s,f,r = x.T
    return np.column_stack([a>np.log(6),v>=3,d,c,b,n,(s>=3)&(f>=.8),r>np.log(61)]) * [22,20,17,12,8,6,32,15]


def metrics(y,s,t):
    flag = s>=t
    tp = int(y[flag].sum())
    fp = int(flag.sum()-tp)
    fn = int(y.sum()-tp)
    return dict(tp=tp,fp=fp,fn=fn,tn=len(y)-tp-fp-fn,precision=tp/max(1,tp+fp),
                recall=tp/max(1,tp+fn),f1=2*tp/max(1,2*tp+fp+fn))


def curve(y,s):
    # Group tied predictions before calculating trapezoidal PR area.
    order = np.argsort(-s)
    idx = np.r_[np.flatnonzero(np.diff(s[order])),len(s)-1]
    tp = np.cumsum(y[order])[idx]
    p,r = np.r_[1,tp/(idx+1)],np.r_[0,tp/max(1,y.sum())]
    return float(np.trapezoid(p,r))


def threshold(y,s):
    # Declared demo assumption: one missed fraud costs five false alerts.
    def cost(t):
        m = metrics(y,s,t)
        return 5*m['fn']+m['fp']
    return min(range(1,101),key=cost)


class Engine:
    def __init__(self):
        self.rows = features(generate())
        x = np.array([vector(r) for r in self.rows])
        self.y = np.array([r['label'] for r in self.rows])
        days = np.array([r['t']//DAY for r in self.rows])
        train,val,test = days<60,(days>=60)&(days<75),days>=75
        self.first = int(np.flatnonzero(test)[0])
        self.center = x[train].mean(0)
        self.w = fit_logistic(x[train]-self.center,self.y[train])
        self.forest = IsolationForest(x[train & (self.y==0)])
        self.outputs = self.score(x)
        self.report = {}
        for key in ['rules','classifier','isolation','hybrid']:
            s = self.outputs[key]
            t = threshold(self.y[val],s[val])
            self.report[key] = dict(threshold=t,auc=curve(self.y[test],s[test]),
                                    **metrics(self.y[test],s[test],t))

    def score(self,x):
        # Exact interventional linear SHAP on the classifier log-odds scale.
        phi = (x-self.center)*self.w[1:]
        classifier = sigmoid(self.w[0]+phi.sum(1))*100
        isolation = self.forest.score(x)*100
        points = rules(x)
        baseline = np.minimum(100,points.sum(1))
        return dict(classifier=classifier,isolation=isolation,points=points,
                    shap=phi,rules=baseline,hybrid=.60*classifier+.25*baseline+.15*isolation)

    def explain(self,i,changes=None):
        row = dict(self.rows[i])
        if changes:
            row.update(changes)
            outputs,j = self.score(np.array([vector(row)])),0
        else:
            outputs,j = self.outputs,i
        return dict(row,base=float(self.w[0]), **{k:v[j].tolist() for k,v in outputs.items()})


if __name__ == '__main__':
    from pprint import pprint
    pprint(Engine().report)
