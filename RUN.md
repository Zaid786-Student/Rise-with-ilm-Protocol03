# Run FraudLens AI

Open site/index.html in Chrome. The included ledger and model run offline without Python, npm or API keys. Browser reviews are local to this device. Use fictional notes only.

## Short demo

1. On Monitor, resume replay and pause. Select the highlighted ₹1,48,000 example.
2. Follow the four inbound transfers. Click a source to inspect its payment. Case A and Case B use the same incoming and outgoing amounts with different simulated labels.
3. Inspect the explanation. Try a smaller amount and switch the device flag. Only the hypothetical score changes.
4. Save a review. On Performance, compare rules to the hybrid and move the threshold. Reset restores the validation default.

## Reproduction

With Python 3.12 and NumPy installed, run these commands in the project root.

    python -m pip install -r requirements.txt
    python -m unittest
    python export.py
    node verify.cjs

The last command checks all browser scores against the Python export. Render can serve the site folder directly using render.yaml. No live deployment is required to run the demo.

## Method

Seed 31 produces 50,220 fictional payments over 90 days. Days 1–60 train an L2 logistic classifier and a 48-tree isolation forest fitted on normal transactions. The latter uses 256 observations per tree, a depth limit of eight and a path length adjustment. Linear SHAP is computed on log-odds as each coefficient times the difference from the training feature mean. The explanation covers the classifier only.

The hybrid score uses fixed weights of 60% classifier, 25% capped rule points and 15% isolation score. The default threshold minimizes 5 × missed fraud + false positives on days 61–75, separately for each approach. The cost ratio is an assumption. Days 76–90 are held out.

| Model | Threshold | Precision | Recall | F1 | PR-AUC | False alarms | Misses |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rules | 23 | 66.5% | 73.7% | 69.9% | 0.621 | 62 | 44 |
| Hybrid | 27 | 57.8% | 84.4% | 68.6% | 0.726 | 103 | 26 |

PR-AUC uses trapezoidal integration with tied scores grouped. The synthetic generator intentionally includes unusual genuine payments and repeated patterns. Results do not estimate performance on real bank data. Replay shows test events only. Initial feature histories also include earlier periods. The graph shows one hop of observed transactions and cannot establish ownership or trace specific funds.
