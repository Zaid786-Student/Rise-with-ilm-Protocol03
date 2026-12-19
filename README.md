# FraudLens AI

**Follow the money. Explain the risk.**

Team **Rise_with_ilm** · Code Variant PROTOCOL 03 · Round 2, Hostile Takeover · 19 December 2026

## Challenge and attribution

Our assigned brief, **CV-P03-031 — Explainable Digital Payment Fraud Detection**, comes from an anonymized shortlisted team through Code Variant. We are building an independent implementation from scratch during the six-hour event. The original concept combines hybrid detection, explanations and analyst review. Our extensions connect customer history, incoming and outgoing fund flows, relationship graphs and hypothetical rescoring in one investigation.

**Milestone 1 — design and evaluation plan.** This document describes planned features. No model has been trained or benchmarked yet.

## The analyst's question

A customer receives ₹1,50,000 from four accounts and sends ₹1,48,000 to a new recipient shortly afterwards. Is this normal for this customer? What evidence justifies an alert? Could a genuine payment look similar?

An analyst should be able to answer those questions without losing the selected transaction or confusing a model alert with a confirmed outcome.

## Proposed workflow

~~~mermaid
flowchart LR
  A[Labelled simulated payments] --> B[Replay in time order]
  B --> C[Prior sender and receiver history]
  C --> D[Rules]
  C --> E[Supervised model]
  C --> F[Anomaly detector]
  D --> G[Hybrid score]
  E --> G
  F --> G
  G --> H[Adjustable review threshold]
  E --> I[SHAP contributions]
  H --> J[Analyst case]
  I --> J
  J --> K[Fund flow and account graph]
  J --> L[What-if comparison]
  J --> M[Review notes and disposition]
~~~

1. Replay synthetic INR payments with a pause control. Derive spending deviation, recent velocity, new device, unfamiliar location and counterparty history using only events preceding each payment.
2. Combine explicit rules, a supervised classifier and an anomaly detector. Display component scores, triggered rules and SHAP explanations for the classifier with units. Treat the combined score as a risk indicator.
3. Compare recent behaviour against the historical customer profile. Show observed inbound and outbound transfers with timestamps and directions. Similar amounts and timing alone cannot prove that the same funds moved onward.
4. Let analysts rescore a hypothetical copy, compare the outcome with the original and record a review decision. Preserve the original transaction and ground truth.

## Evaluation contract

- Use chronological training, validation and held-out test periods. Keep labels out of model features. Include legitimate unusual transactions and rare fraud examples.
- Choose hybrid weights and a default alert threshold on validation data. Report rules-only and hybrid results on the same untouched test period.
- Report fraud prevalence, precision, recall, F1, PR-AUC, false alarms and missed fraud. Separate live threshold exploration from the frozen benchmark.
- Show transaction volume, alerts over time and the false-positive versus recall trade-off. Publish measured results, including any regressions.

## Delivery order

- [x] Define the problem, attribution and evaluation protocol.
- [ ] Generate reproducible payments and check historical features.
- [ ] Train and evaluate the detectors, then verify explanations.
- [ ] Connect replay, charts, threshold control and case review.
- [ ] Add linked fund flow, graph exploration and what-if scenarios.
- [ ] Test deployment and document setup, measured results and demo steps.

## Scope

Simulated data only. No bank connections, real payment blocking or guarantees about real-world performance. An alert is a request for human review.
