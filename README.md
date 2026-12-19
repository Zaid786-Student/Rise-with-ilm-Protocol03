# FraudLens AI

**Explainable digital payment fraud detection** · Rise_with_ilm · PROTOCOL 03, Round 2 · CV-P03-031

**[Launch the live dashboard](https://fraudlens-ai-n205.onrender.com/)** · [Compare the cases](#the-two-payments) · [Check the results](#what-we-found) · [Run locally](#run-locally)

## Four people paid in. Ten minutes later, ₹1,48,000 went out.

Our first question was **where did the money come from?** Four people sent ₹1,50,000 to one account. The account holder then paid almost all of it to a new recipient. Then we thought about a group trip. What if one friend collected everyone’s share and booked the hotel?

We put both possibilities into the simulator. **The model flagged both payments. One was genuine.** That false alarm is the case we most want you to try.

FraudLens helps payment analysts decide which transfers deserve a closer look. It scores each payment, shows what drove the alert and lets the analyst challenge the result before recording a decision. All accounts are fictional. You can explore the dashboard without signing in or providing a key.

### One minute to try it

[Open FraudLens](https://fraudlens-ai-n205.onrender.com/) and click **60-sec tour**. Lenny introduces the case. Choose **Mute** for a silent walkthrough or pause at any step. Three moments are worth stopping for.

| Try this | What to watch |
|---|---|
| **Rewind** the payment history | Follow four deposits into one account. The graph shows the transfers we can observe. Whether the same money went out remains an open question. |
| Switch between **Original** and **Try ₹500** | Both original payments cross the review cutoff of 27. After the same change, Case A scores **81.56** and Case B scores **17.44**. The ledger stays intact. |
| Switch the comparison from **PR-AUC** to **Recall** | Hybrid leads across the precision–recall curve. Logistic regression catches two more frauds at the selected cutoffs. |

On **8,356 held-out simulated payments**, the hybrid caught **141 of 167 frauds**. Compared with rules alone, that means **18 more frauds caught** and **41 more false alarms**. We show both numbers because every extra alert takes someone’s time.

## Try the investigation

1. Choose **Trace ₹1,48,000** and start **Replay transfers**. Watch the four credits arrive before the outgoing payment.
2. Open **Explore network** and select **Past hour**. Click a sender to see its transfers. The ring around an account shows the highest risk among its visible payments. It doesn't establish that the account holder committed fraud.
3. Close the network and compare **Case A** with **Case B**. Under **What if?**, change the amount to ₹500 in each case. The original payments stay intact.
4. Save a review, then choose **Print case / PDF**. The report keeps your decision separate from the model's score and excludes hypothetical changes.
5. Open **Performance** and move the cutoff from 27 to 50. Watch how many genuine payments leave the queue and how many frauds slip through.
6. Click **Suggested cutoff** to restore 27. Choose **Export alerts as CSV** in Performance. At 27 you’ll get 244 rows. At 50 you’ll get 147. The file covers the full test set, regardless of where replay has paused. It includes component scores and triggered rules, and leaves out analyst notes and ground-truth labels.

The colour button beside the tour switches between four dark themes. Your browser remembers the choice. Risk colours stay consistent.

### Explore the rest of the dashboard

| Workspace | What you can do |
|---|---|
| **Monitor** | Replay at 1×, 3× or 10×. Pause, restart, zoom, change the chart window from one hour to seven days, inspect the latest payment, search by account, ID or city, and filter alerts or reviewed payments. |
| **Investigate** | Compare spending with the sender’s history, follow incoming credits, inspect network neighbours, isolate flagged payments and trace an earlier transfer. Save a decision and notes in this browser, then print a case report. |
| **How our AI works** | Inspect the three weighted scores, rule points and feature-level SHAP contributions for the selected transfer. |
| **Lab** | Change payment details, compare the original and simulated risk, and see which signals still keep the transfer above the cutoff. |
| **Performance** | Inspect the confusion matrix and precision–recall curves, compare four approaches, explore threshold changes, estimate review costs and download alerts. |
| **Lenny** | Ask about the selected case, request a Hindi explanation, compare methods or navigate by typing a command. Voice controls are optional. |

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

## Meet Lenny

Start the **60-sec tour** to follow one payment from the first alert to the cost of reviewing it. Lenny introduces the case aloud on supported browsers. Use **Mute** to keep watching silently, or **Listen** to pause and hear a step. Try **Rewind** when the incoming payments appear.

You can also open Lenny from the dashboard. Select a payment and try these questions in order.

| Ask Lenny | What to look for |
|---|---|
| “Why this score?” | How the payment compares with the sender’s usual spending |
| “Incoming funds” | How much arrived recently and from how many senders |
| “Could it be genuine?” | Evidence that deserves a second look and something to verify |
| “SHAP” | The classifier feature with the largest contribution |
| “जोखिम क्यों?” | A Hindi explanation of the selected payment |
| “Paise kaha se aaye?” | Recent credits and sender count in Hindi |
| “Compare models” | The difference between the best PR-AUC and the best recall |
| “What if the amount was ₹500?” | A fresh score for the selected payment with only the amount changed |

Try “Show suspicious” followed by “Yes” for an explanation, or “Open lab” to test a change. Questions outside the supported topics get a scope reminder. Rephrase with one of the examples above if a question is misunderstood.

[Lenny](site/lenny.js) matches questions to supported topics and reads the selected payment’s data. The trained models calculate the risk score. Lenny uses scripted explanations and has no separate language model or API key. Typing works without a microphone. Speech support and available voices vary by browser. If you choose voice input, your browser may send audio to its speech provider.

## Five ways to question an alert

The most interesting case for us was the genuine payment that scored **88.71**. If we were reviewing it, we’d want to know what the alert left out.

1. **Challenge AI Decision.** Compare the rules that fired with evidence in the sender’s favour. For Case B, the device was familiar. We’d still ask what the transfer was for and confirm the intended recipient.
2. **Time Machine.** Step through incoming and outgoing transfers up to the selected payment. Jump to the first outgoing alert at the current cutoff. This is the first one visible in the replay window. Earlier history still contributes to the features.
3. **Model disagreement.** Compare the three unweighted scores. We highlight a spread of at least 40 points between the highest and lowest. At cutoff 27, **176 of 244 alerts** met that condition. It’s a prompt to inspect the components. The spread doesn’t measure confidence.
4. **Three explanation modes.** Switch between simple English, Hindi and analyst detail. The analyst view shows weighted points and the strongest SHAP contribution. Changing the wording leaves the decision untouched.
5. **Financial impact simulator.** On **Performance**, change the review cost or assumed recovery rate. Try 0% recovery to see what the review queue would cost even if nobody recovered any money.

```mermaid
flowchart TD
    A["Open a flagged payment"] --> B["Time Machine and transfer network"]
    A --> C["Rules, SHAP and model disagreement"]
    B --> D["Challenge the alert"]
    C --> D
    D --> E["Check an alternative in the simulation lab"]
    E --> F["Record a human decision on the original case"]
    F --> G["Print the investigation report"]
    L["Lenny explains the selected payment"] -.-> D
    H["All held-out payments"] --> I["Change the alert cutoff"]
    I --> J["Compare missed fraud, false alarms and review costs"]
```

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

We chose logistic regression because we can trace its output back to individual features and reproduce the calculation in a browser. We fixed the hybrid weights before evaluation. The combined score is a review signal. It isn't a calibrated probability of fraud.

### What the explanation means

Open **How our AI works** to see the calculation for the selected payment. For our linear classifier, each feature's interventional SHAP value equals its learned coefficient multiplied by the difference between the current feature and its training mean.

These contributions are in **log-odds**. Adding them to the baseline gives the classifier's output before the logistic function. For Case A, spending deviation contributed +6.84 and the recipient's prior sender count contributed +4.69. These explain the classifier only. We show rule points and the isolation score separately.

## What we found

We generated 50,220 fictional payments over 90 days with a fixed random seed of 31. The generator gives 1,000 fictional senders a home city, a spending scale and six familiar contacts each. It samples 50 payments per sender, then adds targeted scenarios including the two lookalikes. For simulated fraud, large transfers, overnight activity, device changes and unfamiliar recipients are more likely. Genuine users can show these behaviours too. Because we designed those patterns, the benchmark measures how well the models recognise our simulation.

We split the ledger by time so the benchmark covers payments later than the ones used to train the models.

| Period | Payments | Fraud labels | Purpose |
|---|---:|---:|---|
| Days 1–60 | 33,526 | 670 | Train the classifier and forest |
| Days 61–75 | 8,338 | 167 | Choose a cutoff for each approach |
| Days 76–90 | 8,356 | 167 | Evaluate both approaches and replay payments |

We assumed that missing one fraud costs as much as reviewing five false alarms. We chose the cutoff that minimized that cost on the validation period. We chose that ratio for the demo. A bank would need its own cost estimates.

### What did each model contribute?

We ran a four-way ablation study. Each method scored the same 8,356 held-out payments. We used the same validation cost rule for all four and chose each cutoff independently. In **Performance**, use **Compare by** to switch between metrics.

| Method | Cutoff | Caught / 167 | False alarms | Precision | Recall | F1 | PR-AUC |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rules only | 23 | 123 | 62 | 66.5% | 73.7% | 69.9% | 0.621 |
| Logistic regression | 22 | 143 | 99 | 59.1% | 85.6% | 69.9% | 0.704 |
| Isolation Forest | 64 | 68 | 94 | 42.0% | 40.7% | 41.3% | 0.372 |
| Hybrid | 27 | 141 | 103 | 57.8% | 84.4% | 68.6% | **0.726** |

**Would we always choose the hybrid?** We’d keep logistic regression as a serious candidate. At the chosen cutoffs it caught two more frauds than the hybrid and sent four fewer genuine payments to review. The hybrid had the highest PR-AUC across thresholds. That result matters when the review team’s capacity changes, but it doesn’t guarantee a better decision at every cutoff.

Compared with rules alone, the hybrid caught 18 more frauds at the cost of 41 more false alarms. That means 59 extra reviews. Of the 244 hybrid alerts, **103 were genuine payments**. This is why our investigation starts with a plausible explanation for an alert and leaves the decision with the analyst.

With five cost units per missed fraud and one per false alarm, the held-out totals were **282** for rules, **219** for logistic regression, **589** for Isolation Forest and **233** for the hybrid. We didn’t use these test results to retune the thresholds.

At a hybrid cutoff of 50, only 147 payments enter the queue. False alarms fall to 36, but missed frauds rise to 56. The slider lets you explore that trade-off without retraining. PR-AUC stays fixed because it summarizes the entire precision–recall curve. We group tied scores and use trapezoidal integration.

### How fast does it score?

**Monitor** times the browser’s first scoring pass over all 8,356 payments. The dashboard divides elapsed time by the number of payments and shows the average in microseconds alongside the batch time. It uses the actual scoring function, including rule checks, the classifier, linear SHAP and tree traversal. The result varies with the device and browser. One local Chrome run took **236.9 ms for 8,356 payments**, an average of **28.35 µs per payment**. Data loading, history construction, rendering and network delays are outside the timer. It measures local scoring throughput, so it cannot predict a bank’s payment response time.

### What would 244 reviews cost?

At cutoff 27, the simulated payments labelled as fraud that reached the queue totalled **₹22,86,995**. We can measure that amount because this test ledger has labels. We can only make assumptions about what an investigator might recover.

| Simulator calculation | Amount |
|---|---:|
| 244 reviews at ₹50 each | ₹12,200 |
| Hypothetical recovery at 50%, rounded to rupees | ₹11,43,498 |
| Hypothetical recovery after review costs | ₹11,31,298 |

**No money changed hands.** This scenario excludes overhead, chargebacks and the inconvenience of a false alarm. The simulator charges for every review. The validation calculation above uses a different unit and penalizes missed frauds and false alarms.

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
- [site/model.js](site/model.js) scores payments in the browser. [verify.cjs](verify.cjs) compares all 8,356 scores, all four confusion matrices and all four PR areas with the Python export.

The [Render configuration](render.yaml) runs `node verify.cjs` and publishes the `site` directory. The frontend uses JavaScript, CSS and SVG. Training happens offline. Replay does not retrain the model.

### Where to look in the code

- [Investigation tools](site/insights.js) build the timeline, compare evidence, explain scores and calculate the financial scenario.
- [Transfer network](site/network.js) and [simulation lab](site/lab.js) let you follow payments and test changes.
- [Guided tour](site/guide.js) walks through the example. [Lenny](site/lenny.js) handles chat and voice controls.

## Limits of the prototype

- All payments are synthetic. The patterns we chose for the generator influence the results. We haven't tested the system on real bank data.
- The network only shows recorded replay transfers, with a limit on visible neighbours. Earlier transactions can still contribute to historical features.
- Reviews stay in the current browser. The local history is editable and isn't a tamper-proof audit log. Use fictional notes only.
- FraudLens has no bank connection and cannot block a payment.

## Challenge credit

Code Variant assigned **CV-P03-031 — Explainable Digital Payment Fraud Detection** to Rise_with_ilm for PROTOCOL 03, Round 2 — Hostile Takeover. The original concept came from another shortlisted team whose identity was withheld. We built this implementation from scratch, focusing on tracing incoming funds, comparing lookalike payments and letting analysts test alternative explanations.
