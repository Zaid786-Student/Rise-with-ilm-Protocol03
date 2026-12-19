# FraudLens AI

**Rise_with_ilm** · PROTOCOL 03 · Round 2 · 19 December 2026

Imagine four people send a total of ₹1,50,000 to one account. Ten minutes later, the account holder sends ₹1,48,000 to someone they've never paid before.

Would you flag it?

Our first question was **where did the money come from?** Then we thought about someone collecting contributions for a group trip and paying a hotel. The same pattern could make perfect sense. We'd want to see what this account usually does before making a call.

That's the investigation we want to make possible with FraudLens AI.

## What we're building

We're starting with a simulated stream of digital payments. An analyst will be able to pause the stream, open an alert and follow the payment through three views.

- **Customer history** — Compare this payment with the customer's usual spending, devices, locations and recent activity.
- **Money flow** — See who paid whom, how much and when. A timeline and a network graph will show the transfers we actually have records for. Similar amounts alone can't prove that the same money moved between accounts.
- **What if?** — Change one detail on a copy of the payment, such as whether the device was familiar, and see how the score changes. The original stays untouched.

The analyst can then record a decision and explain why they made it.

## How we'll score a payment

We'll combine three signals into one risk score. Rules will catch patterns we can describe directly, like a burst of payments. A classifier will learn from labelled examples. An anomaly detector will look for activity that stands out from past behaviour.

We'll show each signal separately, along with the rules that fired. SHAP will explain which features pushed the classifier's prediction up or down. The combined score helps prioritize cases for review. A score of 80 doesn't mean there's an 80% chance of fraud.

```mermaid
flowchart LR
  A[Payment] --> B[Activity before this payment]
  B --> C[Rules]
  B --> D[Classifier]
  B --> E[Anomaly detector]
  C --> F[Risk score]
  D --> F
  E --> F
  D --> G[SHAP explanation]
  F --> H[Review queue]
  G --> H
```

## How we'll know if it helps

Can we catch more fraud without sending analysts a pile of genuine payments to review?

We'll split the simulated payments by time, train on the earliest period and tune the alert threshold on the next one. We'll save the final period for a fair comparison between rules alone and the combined model. Each payment will be scored using only information available at that moment.

We'll report false alarms, missed fraud, precision, recall, F1 and PR-AUC. An adjustable threshold will let analysts explore how many cases they'd have to review at different settings.

## Project status

We've mapped out the investigation and evaluation plan. Next up is generating the transaction histories, including unusual but genuine payments like the group trip above. We don't have benchmark results yet.

This prototype uses fictional accounts. It won't connect to a bank or block payments.

## Challenge credit

Code Variant assigned us **CV-P03-031 — Explainable Digital Payment Fraud Detection** for Hostile Takeover. The original concept came from another shortlisted team whose name was withheld. We're building our own implementation from scratch, with a focus on tracing incoming funds and testing alternative explanations for an alert.
