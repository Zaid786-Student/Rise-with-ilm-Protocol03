# FraudLens AI

Rise_with_ilm · Code Variant PROTOCOL 03 · Round 2 · 19 December 2026

**[Open the live dashboard](https://fraudlens-ai-n205.onrender.com/)** · [Run locally](#run-locally) · [See the results](#what-we-found)

Four people send a total of ₹1,50,000 to one account. Ten minutes after the first deposit, the account holder sends ₹1,48,000 to someone they've never paid before.

**Would you flag it?**

Our first question was **where did the money come from?** Then we thought about someone collecting contributions for a group trip and paying a hotel. The same pattern could make perfect sense.

So we built two versions of this payment into our simulation. One is labelled fraud. The other is genuine. Our model flags both. That false alarm is a good place to start exploring FraudLens.

## Try the investigation

Open the [dashboard](https://fraudlens-ai-n205.onrender.com/) and choose **60-sec tour** for a guided walkthrough. To investigate on your own, follow these steps.

1. Choose **Trace ₹1,48,000** and start **Replay transfers**. Watch the four credits arrive before the outgoing payment.
2. Open **Explore network** and select **Past hour**. Click a sender to see its transfers. The ring around an account shows the highest risk among its visible payments. It doesn't establish that the account holder committed fraud.
3. Close the network and compare **Case A** with **Case B**. Under **What if?**, change the amount to ₹500 in each case. The original payments stay intact.
4. Save a review, then choose **Print case / PDF**. The report keeps your decision separate from the model's score and excludes hypothetical changes.
5. Open **Performance** and move the cutoff from 27 to 50. Watch how many genuine payments leave the queue and how many frauds slip through.

## The two payments

This is the first case, `FL-43693`, on day 79 of the simulation. The arrows show recorded transfers. They can't prove that the outgoing payment used those exact funds.

```mermaid
flowchart LR
    A["AC-0520"] -->|"₹40,000 · 10:00"| M["AC-0031"]
    B["AC-0521"] -->|"₹35,000 · 10:02"| M
    C["AC-0522"] -->|"₹50,000 · 10:04"| M
    D["AC-0523"] -->|"₹25,000 · 10:06"| M
    M -->|"₹1,48,000 · 10:10"| R["HUB-2"]
```

| Evidence | Case A · FL-43693 | Case B · FL-44267 |
|---|---:|---:|
| Previous payments by sender | 41 | 47 |
| Mean previous payment | ₹926.85 | ₹999.83 |
| Device | Unseen | Familiar |
| Distinct prior senders to the recipient | 95 | 13 |
| Original risk score | 96.99 | 88.71 |
| Score if only the amount changes to ₹500 | 81.56 | 17.44 |
| Simulation label | Fraud | Genuine |
| Decision at cutoff 27 | Correct alert | False alarm |

The smaller payment still triggers an alert in Case A. The device is unfamiliar and 95 different accounts have previously paid the recipient. In Case B, changing the amount alone brings the score below the cutoff. This comparison tells us how the model responds to the evidence. It cannot tell us why someone sent the money.

## How a payment gets scored

For each transfer, we take a snapshot of what was known at that point. Only after computing the features do we update the account histories. The fraud label never enters the feature vector.

```mermaid
flowchart TD
    A["New payment + prior account history"] --> B["Nine behavioural signals"]
    B --> C["Logistic regression"]
    B --> D["Eight explicit rules"]
    B --> E["Isolation forest"]
    C -->|"60%"| F["Combined risk score"]
    D -->|"25%"| F
    E -->|"15%"| F
    C --> G["Linear SHAP contributions"]
    D --> H["Rules that fired"]
    F --> I{"At or above cutoff?"}
    I -->|Yes| J["Analyst review queue"]
    I -->|No| K["Still available in Monitor"]
    J --> L["Case investigation"]
    G --> L
    H --> L
    L --> M["Saved decision and report"]
```

The nine signals cover spending relative to the sender's average, payment count in the previous five minutes, an unseen device, an unseen city, a new recipient, activity before 6 AM, distinct incoming senders in the previous hour, outgoing amount relative to recent credits, and the recipient's prior sender count.

| Component | What it contributes | Case A risk points |
|---|---|---:|
| Logistic regression | Learns from labelled examples. We fit an L2-regularized model in NumPy. | 60.00 |
| Rules | Adds points for conditions an analyst can check. Case A triggered six rules worth 106 points, capped at 100 before weighting. | 25.00 |
| Isolation forest | Uses 48 trees trained on genuine examples. Shorter isolation paths indicate more unusual payments. | 11.99 |
| **Total** | **Review priority out of 100** | **96.99** |

We fixed the weights before evaluation. The combined score is a review signal. It isn't a calibrated probability of fraud.

### What the explanation means

Open **How our AI works** to see the calculation for the selected payment. For our linear classifier, each feature's interventional SHAP value equals its learned coefficient multiplied by the difference between the current feature and its training mean.

These contributions are in **log-odds**. Adding them to the baseline gives the classifier's output before the logistic function. For Case A, spending deviation contributed +6.84 and the recipient's prior sender count contributed +4.69. These explain the classifier only. We show rule points and the isolation score separately.

## What we found

We generated 50,220 fictional payments over 90 days with a fixed random seed of 31. We split the ledger by time so the benchmark covers payments later than the ones used to train the models.

| Period | Payments | Fraud labels | Purpose |
|---|---:|---:|---|
| Days 1–60 | 33,526 | 670 | Train the classifier and forest |
| Days 61–75 | 8,338 | 167 | Choose a cutoff for each approach |
| Days 76–90 | 8,356 | 167 | Evaluate both approaches and replay payments |

We assumed that missing one fraud costs as much as reviewing five false alarms. We chose the cutoff that minimized that cost on the validation period. This is a demo assumption, not an estimate of a bank's actual costs.

| Held-out result | Rules only | Hybrid |
|---|---:|---:|
| Cutoff | 23 | 27 |
| Payments sent for review | 185 | 244 |
| Fraud caught | 123 | 141 |
| Fraud missed | 44 | 26 |
| False alarms | 62 | 103 |
| Precision | 66.5% | 57.8% |
| Recall | 73.7% | 84.4% |
| F1 | 69.9% | 68.6% |
| PR-AUC | 0.621 | 0.726 |

**The hybrid caught 18 more frauds and raised 41 more false alarms.** An analyst would review 59 extra payments. Recall improved, while precision and F1 fell. Under our assumed costs, the total fell from 282 to 233 cost units.

At a hybrid cutoff of 50, only 147 payments enter the queue. False alarms fall to 36, but missed frauds rise to 56. The slider lets you explore that trade-off without retraining. PR-AUC stays fixed because it summarizes the entire precision–recall curve. We group tied scores and use trapezoidal integration.

## Run locally

Open [site/index.html](site/index.html) from a downloaded or cloned copy in Chrome. The trained model and replay data are included. No API key, server or Python installation is needed to use the dashboard.

To run it through a local server instead, run this from the repository root and open [localhost:8000](http://localhost:8000).

```bash
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

### Reproduce the results

We used Python 3.12, NumPy 2.3.5 and Node.js 24. Run these commands from the repository root, preferably in a virtual environment.

```bash
python -m pip install -r requirements.txt
python -m unittest
python engine.py
python export.py
node verify.cjs
```

- [payments.py](payments.py) generates the ledger and builds historical features.
- [engine.py](engine.py) trains both models, applies the rules and prints the test results.
- [export.py](export.py) regenerates `site/ledger.js` with the test rows, model parameters and reference scores.
- [site/model.js](site/model.js) scores payments in the browser. [verify.cjs](verify.cjs) compares all 8,356 scores, both confusion matrices and both PR areas with the Python export.

The [Render configuration](render.yaml) runs `node verify.cjs` and publishes the `site` directory. The frontend uses JavaScript, CSS and SVG. Training happens offline. Replay does not retrain the model.

## Limits of the prototype

- All payments are synthetic. The patterns we chose for the generator influence the results. We haven't tested the system on real bank data.
- The network only shows recorded replay transfers, with a limit on visible neighbours. Earlier transactions can still contribute to historical features.
- Reviews stay in the current browser. The local history is editable and isn't a tamper-proof audit log. Use fictional notes only.
- FraudLens has no bank connection and cannot block a payment.

## Challenge credit

Code Variant assigned **CV-P03-031 — Explainable Digital Payment Fraud Detection** to Rise_with_ilm for PROTOCOL 03, Round 2 — Hostile Takeover. The original concept came from another shortlisted team whose identity was withheld. We built this implementation from scratch, focusing on tracing incoming funds, comparing lookalike payments and letting analysts test alternative explanations.
