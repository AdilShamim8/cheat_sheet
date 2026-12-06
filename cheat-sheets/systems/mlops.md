# MLOps

**Category:** Systems & Architecture · **Tier:** Systems · **Tags:** pipelines, deployment, monitoring, drift, reproducibility, serving, cicd, interview · **First released:** 2018 · **Author:** Field practice (Google's 'Hidden Technical Debt in ML Systems' lineage + tooling ecosystem) · **Last updated:** 2026-12

> Shipping models as production software — reproducible pipelines, deployment patterns, monitoring, and the operational lifecycle around ML systems.

---

## TL;DR

- MLOps exists because a trained model is ~5% of an ML system — the other 95% (data pipelines, serving, monitoring, retraining loops) is where production quality actually lives.
- The core discipline is reproducibility: version code + data + model + hyperparameters together, so any number you produce can be regenerated — and audited — later.
- The interview canon: training pipelines as CI (orchestrated DAGs), deployment patterns (shadow → canary → rolling), monitoring for drift and model health, and champion-challenger retraining with guardrails.
- Reach for this discipline whenever a model serves real users or drives decisions; without it you get the classic failure: a great offline model that rots silently in production with no way to know or fix.

## Core Mental Model

**A model is a perishable asset in a pipeline, not an artifact on a shelf.** A trained model is like milk, not like a compiled binary: it expires (data drifts, the world changes, labels accumulate), it needs a cold chain (monitoring: input distributions, prediction mixes, outcome-based metrics), and it needs a supply chain (retraining pipelines triggered on schedule or alarm). Once you internalize 'perishable asset in a pipeline,' every MLOps practice follows: versioning tracks the batch (which data produced this model), monitoring is the sell-by date check, shadow/canary deploys are taste tests, champion-challenger is the restocking process, and rollback is throwing out the batch. The engineering problem is that unlike software, models fail silently — same 200 OK, worse decisions — which is why detection (not prevention) is half the discipline.

## Must-Know Constructs

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Training pipeline (DAG) | Orchestrated, versioned steps: ingest → validate → featurize → split → train → evaluate → register — each step cached, parameterized, and auditable. | The CI of ML: pipelines must be re-runnable to a bit-similar result (seeded) and inspectable step-by-step. Airflow/Kubeflow/Prefect-style orchestration — never a Jupyter cell. |
| Model registry | Central store of versioned models with metadata: lineage (data hash, code SHA, hyperparams), metrics, stage (staging/production/archived), approval state. | The handoff point between training and serving: what serves is ALWAYS a registered version with a lineage trail. 'Which model is in prod and from what data?' must be a one-query answer. |
| Feature store (offline/online) | Single feature definitions serving BOTH training (point-in-time-correct batch) and serving (low-latency online), precomputed and consistent. | The training-serving-skew killer: one definition, two access paths. The invariant: online values must match what the training pipeline would have computed at that timestamp. |
| Batch vs online (real-time) serving | Batch: score a table nightly (cheaper, no latency budget); online: model behind a service (ms budget, load-tested, autoscaled). | A business decision: credit decisions in batch are fine; fraud checks need online. Big trap: the same model behind both paths with different feature pipelines — the skew bug at scale. |
| Shadow deployment | New model mirrors production traffic, results logged but not served — real-distribution evaluation before any user sees it. | The safest first step for any risky model: no blast radius, real data, real load, real latency measurements — everything except exposure. |
| Canary + rollback | Route 1% → 5% → 25% → 100% of traffic to the new model over hours/days; health-metric triggers abort back to the champion. | The standard progressive delivery pattern for models, with the twist that 'health' includes MODEL quality proxies (confidence distribution shifts), not just SLOs. |
| Monitoring triad (data/prediction/outcome) | Three layers: input feature distributions (drift), prediction distributions (model behavior), outcome-based metrics where labels return (actual quality). | The detection system: data drift is early-warning, prediction drift is mid-warning, outcome metrics are ground truth (with delay). Alert thresholds per layer, dashboards separate. |
| Drift detection (PSI/KL/KS) | Statistical distances between reference (training) and current distributions per feature; PSI > 0.2-0.25 = investigate. | The 'world changed' alarm; also the input to retrain triggers. Watch PSI on the most informative features and the prediction itself, not everything. |
| Champion-challenger + A/B | Champion serves; challengers run on traffic slices (or shadow) with guardrail metrics; promotion requires beating the champion on the decision metric, not just model metrics. | The ML deployment flywheel. A/B is the last gate for user-facing impact (uplift), shadow/canary for risk — know which question each answers. |
| Retraining triggers (scheduled/drifted/perf) | Automated retraining on: cadence (weekly insurance), drift alarm (early), performance floor breach (urgent, needs labels). | The 'milk restocking' system: full pipeline re-run (never weight-nudging), with re-validation and promotion through the same gates as a new model. |
| Experiment tracking + config | Every run's parameters/metrics/artifacts logged and queryable (MLflow-style); configs as code, one source of truth per experiment. | The 'which of the 47 runs was best and with what' answer. Coupled with git: code version + data version + config = a reproducible cell of the science. |
| Data versioning + lineage | Datasets versioned (DVC/lakehouse snapshots) with hashes; every model traced to the exact dataset version(s) it consumed. | The audit backbone: 'this model was trained on data as of 2026-08-14' must be answerable — for incidents, audits, and retraining consistency. |
| Serving optimizations (quantization/distillation/batching) | Post-training efficiency: int8/fp8 quantization, distillation to a smaller student, dynamic batching of requests. | The cost/latency layer: applied AFTER the model meets quality gates, each with an eval showing quality delta vs. savings; the serving stack (vLLM-class for LLMs) is often the bigger lever. |

## Idiomatic Patterns

**A training pipeline step contract — cached, versioned, validated inputs**

```python
from dataclasses import dataclass

@dataclass
class StepResult:
    outputs: dict[str, str]     # name -> artifact URI
    lineage: dict[str, str]     # data_hash, code_sha, config_sha
    metrics: dict[str, float]

def train_step(cfg: TrainConfig, store: ArtifactStore) -> StepResult:
    # VALIDATE inputs before training: schema, ranges, class mix
    data = store.load_versioned(cfg.dataset)          # DVC/lakehouse hash
    schema_report = validate_schema(data, cfg.schema)
    if schema_report.severity == "FAIL":              # e.g. a column vanished
        raise PipelineAbort("schema drift blocked training")

    model, metrics = train(data, cfg.hparams, seed=cfg.seed)
    if metrics["auc"] < cfg.min_auc:
        raise QualityGate("below promotion floor")   # no registry write

    version = store.register_model(
        model, lineage={
            "data": data.hash, "code": git_sha(), "config": cfg.sha,
            "schema": schema_report.hash,
        }, metrics=metrics)
    return StepResult({"model": version.uri}, version.lineage, metrics)

# The two ideas that make this a pipeline instead of a script: inputs
// are VALIDATED (garbage stops the line early, cheap) and outputs
// carry LINEAGE (any metric later traceable to exact data+code+config).
// Everything else in MLOps composes on top of this contract.
```

**Canary rollout with model-quality abort triggers**

```python
def canary_rollout(challenger, champion, router, checks, steps=(1, 5, 25, 100)):
    for pct in steps:
        router.set_split(champion, challenger, pct)    # traffic split
        window = observe(hours=pct * 0.5)              # longer for bigger pct
        for name, check in checks.items():
            # SLO checks + MODEL-quality proxies both abort
            if not check(window):
                router.rollback()
                alert(f"canary aborted at {pct}%: {name}")
                return None
        print(f"canary {pct}% healthy, proceeding")
    return promote(challenger)                          # registry: production

# Checks that matter for MODELS (beyond p99 latency / error rate):
# - prediction-distribution shift vs champion (KS on output mix),
# - confidence histogram shape (a collapsed confidence = broken model),
# - business-proxy metric where labels return fast (CTR, accept-rate),
# - fairness slices if the product touches people.
# The senior detail: model canaries need longer windows than software
// canaries — quality signals arrive at label latency, not request
// latency; plan the observation window on the SLOWEST signal.
```

**Drift-triggered retraining decision loop**

```python
def monitoring_loop(monitors, retrain_policy, label_join):
    while True:
        report = monitors.evaluate(window="7d")
        if report.input_psi_max > 0.25:
            # regime change: inputs no longer match training world
            trigger_retrain(reason="input drift",
                            urgency="scheduled-fast",
                            validate=True)
        elif report.prediction_ks_max > 0.15:
            # outputs moved even if inputs look stable —
            # could be feature bug upstream; investigate first
            page_oncall("prediction drift without input drift")
        elif report.outcome_metric < report.quality_floor:
            # labels returned and model is genuinely worse
            trigger_retrain(reason="performance floor",
                            urgency="urgent",
                            validate=True)
        label_join.tick()   # attach delayed labels to past predictions
        sleep(hours=24)

# The decision tree to narrate: input-drift → retrain (world moved);
// output-drift-without-input-drift → INVESTIGATE FIRST (upstream
// pipeline bug is as likely as model rot — retraining won't fix a
// broken feature); outcome-floor → urgent retrain. And 'validate'
// means the full pipeline re-runs with gates, not a weight nudge.
```

**The parity test — training pipeline vs serving path**

```python
import numpy as np

def parity_test(model_path, feature_store, sample_requests):
    failures = []
    for req in sample_requests:                      # logged real traffic
        # Offline path: batch pipeline computes features, scores
        offline = score_offline(model_path, feature_store.snapshot(
            entity=req.entity, asof=req.ts), req)
        # Online path: the LIVE service scores the same request replayed
        online = score_via_service(model_path, replay(req))
        if not np.allclose(offline, online, atol=1e-4):
            failures.append((req.id, offline, online))
    return failures    # empty = the two paths agree

# This test is the single highest-value MLOps test that almost nobody
// writes: it catches feature skew (different code paths computing
// 'the same' feature), version mismatch (model updated one path),
// and float/config drift — all BEFORE customers catch them as 'the
// model got weird' tickets. Run on every serving deploy; keep the
// replay corpus refreshed from real traffic.
```

## Common Pitfalls

1. **Training-serving skew** — *Symptom:* Offline metrics excellent; online decisions subtly wrong. Postmortem: the feature computed at training time (batch, full history) differs from serving time (real-time, partial). *Fix:* Single feature definitions in a feature store serving both paths; parity tests on real replayed traffic; the audit question per feature: 'would the offline pipeline compute EXACTLY this value at this timestamp?' The top cause of 'worked in the notebook, failed in prod.'
2. **The unversioned model handoff** — *Symptom:* 'Which model is serving and trained on what?' has no answer — a directory of model.pkl files with names like final_v2_REALLY_final. *Fix:* Model registry as the only deployment source: every serving version has lineage (data hash, code SHA, config, metrics). Deployment pulls from the registry by version; the 'serving model' question becomes a one-liner. This is also table stakes for audits and incident response.
3. **Retraining as weight-nudging** — *Symptom:* 'Retrain' job loads the old model and fine-tunes on new data in place; performance oscillates and drifts; no clean rollback point. *Fix:* Retraining = full pipeline re-run from scratch (or a deliberate warm-start policy, documented): fresh point-in-time data, preprocessing re-fit, gates re-checked, calibration redone, promotion through the same canary path. The model in prod is always the output of a defined pipeline version, never an accreted artifact.
4. **Monitoring only infrastructure health** — *Symptom:* Serving dashboards all green (latency, errors, CPU) while the model quietly degrades — nobody watches input/output distributions or outcome metrics. *Fix:* The monitoring triad: data (PSI per feature), predictions (output distribution + confidence histogram), outcomes (delayed-label metrics). Alert thresholds on informative features, not everything (alert fatigue kills the signal). Detection latency is THE metric of ML ops maturity.
5. **Silent schema/feature breakage upstream** — *Symptom:* An upstream table renames a column or a third-party API changes units; the pipeline either crashes nightly (visible) or feeds zeros/nulls (invisible — model decays for weeks). *Fix:* Data validation as a hard pipeline gate (schema, ranges, null rates, class mix) BEFORE training AND before serving; contract tests with the producing team; unit-level alerts on raw feature streams. Garbage-in must stop the line loudly, not train quietly.
6. **No rollback for models** — *Symptom:* New model degrades on a segment; the 'fix' is a week of retraining while users eat the bad predictions — no fast path back. *Fix:* Deployment as routing (champion stays warm, challenger routed), registry retains N versions with their full serving config; rollback = router flip (seconds). Model deploys are reversible by design, like code deploys — the difference is you must monitor quality proxies to know WHEN.
7. **A/B tests on model metrics instead of user impact** — *Symptom:* AUC improved 2 points; the A/B test on user outcomes shows no lift (or harm) — offline model metrics ≠ product value. *Fix:* Promotion gates combine model metrics (necessary) with user-level experiment results (sufficient) where the model touches users. Also: randomize by USER not request (correlated units break statistics), and pre-register the metric + duration — the post-hoc metric hunt is how teams ship 'wins' that don't exist.
8. **Notebooks as the system of record** — *Symptom:* The 'pipeline' is a sequence of notebooks run by hand in an order only the author knows; results not reproducible; the author leaves. *Fix:* Pipelines as code: orchestrated DAGs with versioned configs, the notebook is for exploration only. The test: a new engineer can produce the current production model from the repo + data versions without asking anyone anything. If they can't, it's not a system, it's a person.

## Production / Interview Quick Reference

- The 95% rule (Google's 'Hidden Technical Debt in ML'): the model is ~5% of the system — serving, data verification, monitoring, config, and analysis glue are the rest, and they are where incidents live.
- Reproducibility contract: model version ↔ data hash ↔ code SHA ↔ config ↔ metrics + seed; any trained model regenerable from those five; the registry is the binding.
- Drift layers and latency: input drift (instant, early-warning), prediction drift (instant, mid-warning), outcome metrics (label-latency-delayed, ground truth) — monitor all three, alert on the first two, decide on the third.
- PSI thresholds: <0.1 stable, 0.1-0.25 watch, >0.25 investigate/retrain-trigger — per informative feature + the prediction distribution itself, never blindly on all columns.
- Deployment ladder: shadow (real traffic, zero exposure) → canary 1→5→25→100% (quality-triggered abort) → full → rollback-ready; champion stays warm throughout.
- Retrain triggers: scheduled (cheap insurance), drift-alarm (early warning), performance-floor (urgent, needs labels) — and retraining is always the full pipeline with gates, never in-place weight nudging.
- Champion-challenger vs A/B: champion-challenger answers 'is the new model safer/at-least-as-good' (risk); A/B answers 'does it help users' (impact) — promotion to users-facing change requires the second, not just the first.
- Training-serving skew is the #1 production ML bug class: fix = feature store (one definition, two access paths) + parity tests replaying real traffic through both paths.
- Serving shapes: batch scoring (nightly, cheap, no SLO) vs online (ms SLO, load-tested, autoscaled) — pick by decision latency, and NEVER let the two paths compute features differently.
- Efficiency ladder (post-quality): dynamic batching → quantization (int8/fp8, eval the quality delta) → distillation (student on teacher outputs) → hardware/serving engine swap (often the biggest single lever for LLMs).
- Fairness/regulatory hooks: segment-sliced monitoring, model cards, decision logs for explanation — cheaper built-in from day one than retrofitted under an audit.
- The MLOps maturity ladder: manual (notebooks) → automated training → CI/CD for models (gated deploys) → full lifecycle (monitoring + auto-retrain + governance) — most orgs honestly sit at 1-2; interview answer should place the org on the ladder and name the next rung.

## Go Deeper

- [Hidden Technical Debt in ML Systems (Google, NeurIPS 2016)](https://proceedings.neurips.cc/paper/2015/hash/86df7dc7a26656bbc8e5f9789d585f8b-Abstract.html) — The founding paper — the 95/5 split, CACE, feedback loops; still the best framing document in the field.
- [Google Cloud — MLOps maturity model](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning) — The maturity-ladder framing (manual → automated → CI/CD) that most org assessments use.
- [MLflow docs](https://mlflow.org/docs/latest/index.html) — Experiment tracking + registry: the open-source reference implementation of the concepts.
- [Feast docs](https://docs.feast.org/) — Feature store reference: point-in-time correctness, online/offline consistency.
- [Made With ML (Goku Mohandas)](https://madewithml.com/) — The best free end-to-end MLOps course — pipelines, testing, monitoring, deployment as working code.
- [Chip Huyen — Designing ML Systems + blog](https://huyenchip.com/machine-learning-systems-design/toc.html) — The systems-design companion: data engineering, feature stores, deployment patterns, with real failure stories.
- [Evidently AI blog](https://www.evidentlyai.com/blog) — Drift/monitoring practice — PSI math, thresholds, and what to monitor on each layer.
- [DVC / lakehouse (Delta/Lakehouse) docs](https://dvc.org/doc) — Data versioning and reproducible dataset snapshots — the lineage backbone.
- [kilimchoi/engineering-blogs — the curated list](https://github.com/kilimchoi/engineering-blogs) — The canonical index of company engineering blogs; follow 2-3 ML-platform-heavy blogs (DoorDash, Monzo, Netflix) for how large orgs actually run ML platforms.

## Data Types Deep Dive

### Primitives

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Model version (registered) | Immutable, lineage-carrying artifact: weights + serving config + metrics + stage, addressed by version id. | The atomic deployable unit; promotion/rollback are state transitions on it, never file copies. |
| Data snapshot (versioned) | Immutable dataset version (hash/pointer) — the 'as-of' training world, joinable to models by lineage. | The audit and retrain base: retraining should consume the same snapshot semantics as the original run, plus new data through the same pipeline. |
| Pipeline run (execution record) | One parameterized execution with step-level logs, caches, and outputs — the auditable event. | Reproducibility and cost control: run comparisons answer 'what changed between the two models'; caching steps makes re-runs cheap. |
| Monitoring window report | Aggregated statistics over a time window: feature PSIs, prediction distributions, outcome metrics vs baselines. | The detection primitive; windows sized to label latency and traffic volume — noisy short windows are how alert fatigue starts. |

### Collections

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Feature definition set | Typed, versioned transformations with owners, serving both offline (point-in-time batch) and online (low-latency) paths. | The skew defense; every feature has a contract (schema, freshness, owner) and a parity test. |
| Experiment ledger | All runs' params/metrics/artifacts, queryable ('best runs where data=v3'). | The scientific record — also governance: which experiments led to the production decision and why. |
| Deployment routing config | Champion/challenger split percentages, environment pins, abort triggers — versioned like code. | Canary/shadow as config changes: instant rollback, audit trail of who promoted what when. |
| Alert rule set (triad layers) | Thresholds + windows per layer (data/prediction/outcome), each with owner and runbook link. | Alert discipline: every alert has a runbook and an owner, or it gets muted — and a muted monitor is no monitor. |

### Custom types

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Lineage graph | Model → run → params → data version(s) → upstream sources: the full provenance chain, queryable in both directions. | Incident forensics ('what data fed the bad model?') and audits ('show me every model that consumed the poisoned batch') — the graph is the only scalable answer. |
| Champion-challenger harness | Standing comparison setup: challengers scored on fresh traffic slices against the champion with guardrail metrics and promotion gates. | The improvement flywheel: continuous evaluation of candidates under real distribution, promotion only on beating the decision metric. |
| Incident runbook (ML-specific) | Pre-written procedures for the ML failure classes: skew, drift, quality regression, upstream data break — with diagnosis steps and rollback/hold options. | The 2am artifact: 'predictions look wrong' has a first-response protocol (check drift dashboards, freeze deploys, rollback or hold, comms template). |

## Operators & Expressions

| Syntax | Behavior | When to use |
| --- | --- | --- |
| PSI / KL / KS as drift ops | Distributional distances between reference and current: PSI (binned stability index), KL (relative entropy), KS (max CDF gap) — each with thresholds. | The quantitative core of monitoring: PSI > 0.2-0.25 = investigate; KS gives a p-value (use with care on big n — everything 'significant'); PSI is the industry default for its stability. |
| Champion-challenger comparison op | Paired scoring of both models on the same traffic slice, decision metric + guardrails, promotion only if challenger ≥ champion on both. | The promotion decision form: primary metric + guardrails (no slice degrades beyond ε) — the guardrail clause is what makes it safe, the primary is what makes it useful. |
| Point-in-time join (asof join) | Feature values joined to events strictly by event timestamp — only data known BEFORE the event survives. | The leak-killer in training-set construction and the feature-store core: pandas merge_asof is the mechanism; every future-touching join is a silent fictional feature. |
| Canary promotion rule | traffic%(t) sequence with health gates per step: proceed iff all SLO + model-quality checks pass in the observation window. | The controlled-exposure operator; observation windows sized to the SLOWEST signal (label latency), not the fastest (request rate). |
| Threshold/band config (quality floors) | Metric bands (green/yellow/red) with versioned thresholds per model+segment — a config artifact with owners and change history. | Alert discipline: thresholds age as the world moves; treat them like code (versioned, reviewed, owned), and review them quarterly. |
| Cost-per-request accounting | Serving cost = infra + model inference compute, tracked per endpoint/version — a first-class metric next to quality. | Efficiency decisions (quantization/distillation) get evaluated as quality-vs-cost trades on real numbers, not vibes; LLM serving made this table-stakes. |

## Input / Output

**Serving endpoint with validation, logging, and fallback**

```python
import time, msgpack
from typing import Any

class PredictEndpoint:
    def __init__(self, model_version, feature_store, fallback):
        self.model = load(model_version)          # registry-pinned
        self.store = feature_store
        self.fallback = fallback

    def handle(self, entity_id: str, req_id: str) -> dict[str, Any]:
        feats = self.store.online_get(entity_id)   # online path
        if missing := [k for k in REQUIRED if k not in feats]:
            self.fallback.handle(entity_id, req_id)   # + log the miss
            raise FeatureContractError(missing)
        t0 = time.time()
        p = self.model.score(feats)
        if not in_range(p):
            raise PredictionSanityError(p)
        log_decision(req_id, entity_id, p, model_version=self.model.ver,
                     latency_ms=(time.time() - t0) * 1e3)
        return {"p": float(p), "model_version": self.model.ver,
                "req_id": req_id}

# The serving contract to recite: every prediction logs (req_id,
// entity, input-hash, prediction, model_version, latency) so delayed
// labels can join later for outcome metrics; a declared fallback
// path for feature-miss; and a version stamp on every response —
// the field that makes A/B attribution and incident forensics
// possible after the fact.
```

**Delayed-label join — the outcome-metric feeder**

```python
def join_labels(predictions_log, events, horizon_days=7):
    # predictions: (req_id, entity, p, ts, model_version)
    # events: what actually happened (repaid? churned? clicked?)
    joined = predictions_log.merge_asof(
        events,
        on="ts",                 # event strictly AFTER prediction
        by="entity",
        direction="forward",
        tolerance=timedelta(days=horizon_days),
    )
    return joined.assign(
        bucket=lambda d: pd.qcut(d.p, 10, duplicates="drop"),
    ).groupby(["model_version", "bucket"]).agg(
        n=("label", "size"), rate=("label", "mean"),
    )

# Outcome metrics are a JOIN of two logs at a time offset — the
// mechanics interviewers probe: label latency drives monitoring
// window sizes; horizon censoring (labels not back yet) must be
// excluded or the metric lies; and the model_version column is what
// lets you compare champion vs challenger on identical real traffic
// after the fact. No logged predictions, no outcome monitoring.
```

## Loops & Iteration

**The nightly batch scoring loop with idempotence**

```python
def nightly_score(today, store, scorer):
    for batch in store.read_unscored(today):       # watermark-driven
        for row in batch:
            # features as-of a fixed timestamp: reproducible
            feats = store.offline_snapshot(row.entity, asof=today)
            row.score = scorer(feats)
        store.write_scores(batch, run_date=today)   # idempotent upsert
        store.advance_watermark(batch.max_entity_ts)

# Idempotence discipline: a crashed nightly rerun MUST converge, not
// double-write — watermark (how far we got) + upsert by (entity, date)
// + deterministic as-of features make reruns safe. The failure story
// this kills: nightly job dies at 3am, restarts from zero, scores a
// different world (features recomputed 'now'), and tomorrow's model
// trains on an inconsistent blend of two runs.
```

**Scheduled pipeline DAG — the training CI skeleton**

```python
# dag.yml — declarative, cached, gated
# ingest -> validate -> featurize -> train -> evaluate -> register -> (gate) -> canary
steps:
  ingest:   {source: warehouse.v3, schedule: daily 02:00, cache: on}
  validate: {schema: schema@hash, gates: [nulls<1%, ranges, class_mix]}
  featurize:{store: feast, snapshot: daily}
  train:    {entry: train.py@{git_sha}, params: config@{hash}, seed: 42}
  evaluate: {holdout: fixed@hash, metrics: [auc, ap, brier]}
  register: {if: "ap >= 0.85 and brier <= baseline+0.01"}
  canary:   {router: 1%, checks: [p99_latency, pred_shift], manual: false}

# Say the properties this shape gives you: cache-hit reruns are cheap
// (only changed steps recompute); gates are declarative and audited;
// every step's code+data+config is hash-pinned, so the DAG is the
// reproducibility contract; failure stops at the failing step with
// full logs, not at the end with a mystery. This is what 'the pipeline
// IS the system of record' concretely means.
```

## Functions & Callables

**The promotion function — one gate sequence for every model**

```python
def promote(candidate, registry, checks, approver=None) -> str:
    # ONE code path: offline gates -> shadow -> canary -> production
    if not offline_gates(candidate, checks.offline):
        return "REJECTED: offline"
    shadow_ok = shadow(candidate, duration=days(3), traffic=1.0)
    if not shadow_ok:
        return "REJECTED: shadow"
    canary_ok = canary(candidate, checks.online, steps=(1, 5, 25))
    if not canary_ok:
        return "ABORTED: canary"
    if checks.needs_human and approver is None:
        return "PENDING: approval"      # governed models
    registry.transition(candidate, to="production")
    registry.transition(registry.champion, to="archived")   # stays warm
    return "PROMOTED"

# The point: no bespoke promotion paths. Whether it's a weekly
// retrain or a brand-new architecture, the SAME sequence with the
// SAME gates applies — that's what makes deploys predictable and
// postmortems comparable. Human approval slots in only for governed
// use cases, as an explicit typed step, not a hallway conversation.
```

## Error Handling

**Degraded-mode ladder — what serving does when things break**

```python
class ServingFallbacks:
    def on_feature_miss(self, req):
        log_contract_miss(req)                 # count it
        return self.heuristic(req)             # rules-based fallback

    def on_model_error(self, req):
        log_model_error(req)
        return self.champion_score(req)        # archived champion, warm

    def on_model_sanity_fail(self, pred):
        page_oncall("sanity violation")
        return self.heuristic(req_of(pred))    # last resort: rules

    def on_monitoring_alarm(self, alarm):
        if alarm.severity == "page":
            freeze_deploys(); router.all_to_champion()
        else:
            ticket(alarm)                     # investigate next day

# The ladder: heuristic/rules fallback < archived champion < canary
// abort — each degrades quality gracefully instead of erroring to
// customers. And the freeze+flip move on severe alarms: stop shipping
// NEW models and route everything to the last known-good version.
// 'The model is down' is rarely a 500 — it's a confident wrong 200,
// which is why sanity checks and monitors ARE the error handling.
```

## Concurrency Model

**Online serving capacity — concurrency, batching, autoscaling**

```python
# The serving math (classic ML, small models):
# capacity = (concurrency per replica) x (replicas)
# concurrency_per_replica ~ 1 / (latency_s) x (safe_utilization=0.7)
# e.g. 15ms model: ~46 concurrent reqs/replica -> 8 replicas = ~370 rps

# autoscaling on the RIGHT signal:
# - CPU (or QPS) for the service generally
# - queue depth for the model server specifically (it saturates first)
# - NEVER on error rate alone (errors mean you already lost capacity)

# dynamic batching (the throughput/latency trade as config):
#   batch_window = 10ms; batch_max = 8
#   -> 3x throughput at +<=10ms p99 — the cheapest win almost everywhere

# For LLM serving the same story has different names: continuous
# batching, KV-cache memory as the saturation resource, tokens/s per
# replica. The discipline is identical: find the actual saturation
// resource (CPU? GPU memory? KV cache?) and autoscale on ITS signal.
```

## Testing Patterns

**The MLOps test pyramid — what to actually test**

```python
def test_feature_contracts():
    assert feature_store.schema_matches(FEATURES_SPEC)

def test_parity_offline_vs_online(sample_traffic):
    assert parity_test(model, store, sample_traffic) == []

def test_model_quality_floor(trained):
    assert trained.metrics["ap"] >= REGISTRY_FLOOR["ap"]
    assert calibration_error(trained) <= REGISTRY_FLOOR["ece"]

def test_rollback(fresh_deploy):
    rollback_to(previous_version)
    assert serving_version() == previous_version

# The pyramid: CONTRACT tests (features exist, types, nulls) run per
// commit; PARITY (two paths agree on real traffic replays) on every
// serving deploy; QUALITY FLOORS (metrics above registry minimums) at
// registration; ROLLBACK (router actually flips) in staging weekly.
// What is NOT a unit test: 'model accuracy' as a CI gate without
// floors (flaky, slow) — floors, not exact numbers, are testable.
// And the meta-point: every incident becomes one of these tests.
```

## Performance Tuning

- Pipeline caching is the training-loop cost lever: step-level cache (data/features unchanged between runs) turns a 6-hour pipeline into 20 minutes when only hyperparams changed — the reason DAG-orchestrated > script.
- Serving cost structure: replicas × hours is the bill; dynamic batching (window 5-15ms) is typically a free 2-3x throughput at bounded latency — apply before any model surgery.
- Quantization economics: int8 = ~2x throughput/memory at usually <1% quality delta; evaluate as a quality-cost trade with the SAME eval harness as promotion — never 'ship and see'.
- Distillation: student trained on teacher outputs — 4-16x smaller at ~95-99% of quality for many tasks; the classic stack: teacher meets quality → distill → quantize student → serve.
- Monitoring cost itself matters: per-request logging of every feature is storage-expensive; log input hashes + key features + prediction + version (full features only on sampled traffic).
- Shadow deploys cost real serving capacity (they run the model on all traffic) — budget it like a canary, and cap duration; it's diagnostics, not a permanent state.
- LLM-era serving: the same discipline with new saturation resource (KV-cache memory) — tokens/s/replica is the capacity unit, and the engine (vLLM-class) is usually a bigger lever than the model changes.

## Ecosystem & Tooling

| Tool | Purpose | Category |
| --- | --- | --- |
| [MLflow](https://mlflow.org/) | Experiment tracking + model registry — the open-source reference. | platform |
| [Metaflow / Prefect / Airflow](https://metaflow.org/) | Pipeline orchestration DAGs — pick one; the pattern matters more than the tool. | orchestration |
| [Kubeflow Pipelines](https://www.kubeflow.org/) | K8s-native ML pipeline platform — the heavyweight option. | orchestration |
| [Feast](https://feast.dev/) | Open-source feature store: point-in-time offline + online serving. | features |
| [DVC](https://dvc.org/) | Data versioning + pipeline reproduction (git-for-data lineage). | data |
| [Evidently](https://www.evidentlyai.com/) | Drift/quality monitoring reports and tests for pipelines. | monitoring |
| [Seldon / KServe](https://kserve.github.io/) | Model serving on K8s: canary/shadow routing, autoscaling. | serving |
| [BentoML](https://bentoml.com/) | Model packaging + serving with adaptive batching. | serving |
| [vLLM / TGI](https://docs.vllm.ai/) | LLM serving engines: continuous batching, PagedAttention. | serving-llm |
| [W&B (Weights & Biases)](https://wandb.ai/) | Experiment tracking at scale + team dashboards. | platform |
| [Great Expectations / Soda](https://greatexpectations.io/) | Data validation as pipeline gates. | data |
| [A/B testing platforms (Statsig/LaunchDarkly)](https://statsig.com/) | Traffic splits + experiment stats for model promotion. | experiment |

## Version History

| Version | Year | Highlight |
| --- | --- | --- |
| Pre-MLOps | 2012 | Kaggle-era: models built in notebooks, handed over as .pkl files by 'the data person'. |
| The wake-up paper | 2016 | Google's 'Hidden Technical Debt in ML Systems' names the field's real problem: the 95% around the model. |
| Term coined | 2018 | 'MLOps' enters usage; first platforms (Uber Michelangelo posts, Airbnb Bighead, Facebook FBLearner) go public. |
| Tooling wave | 2020 | Kubeflow/MLflow/Feast/DVC mature — the open-source stack standardizes tracking, orchestration, feature stores. |
| Discipline era | 2021 | Monitoring/drift tools (Evidently, Arize) appear; champion-challenger and feature-store practice spreads. |
| LLM-era MLOps | 2023 | Serving engines (vLLM/TGI) + evals become the new core; prompts join configs as versioned artifacts. |
| Current state | 2026 | Unified ML/LLM platforms: same lifecycle (registry, canary, monitoring, retrain) now spans classic and foundation models; parity and drift discipline unchanged. |

## Interview Hot Questions

1. **Walk me through deploying a model to production, end to end.** *(hard)*

   Registration first: the model enters the registry with lineage (data hash, code SHA, config, metrics) after passing offline gates (quality floors, calibration, slice checks — no slice degraded). Then exposure ladder: shadow (mirror 100% of traffic, log, compare distributions — real-distribution evaluation, zero blast radius), canary (1% → 5% → 25% with observation windows sized to the SLOWEST signal — labels, not requests — abort triggers on SLOs + prediction-distribution shift + business proxy), then full rollout with the champion archived but warm for instant rollback. Parallel obligations: parity test (offline/online paths agree on replayed traffic), decision logging (req_id, version, prediction — for delayed-label outcome metrics), and monitoring triad armed from minute one. The narration that scores: the gates exist because 'the model is good offline' predicts nothing about 'good in production' — the ladder is how you buy evidence incrementally with bounded blast radius.

2. **How do you detect and handle data drift in production?** *(medium)*

   Detection is three-layered: input drift (PSI/KL per informative feature against the training reference — instant, early-warning), prediction drift (output distribution + confidence-histogram shape — instant, mid-warning), and outcome metrics (delayed labels — the ground truth). Thresholds: PSI > 0.2-0.25 investigates; alert every rule with an owner and a runbook or it gets muted. Handling is a decision tree, not a reflex: input drift → retrain (the world moved — full pipeline, gates, canary). Prediction drift WITHOUT input drift → investigate first (a feature pipeline bug is as likely as model rot; retraining won't fix a broken upstream). Outcome floor breach → urgent retrain + review the retrain policy itself. And always ask the diagnostic: is this drift (world changed) or skew (our pipeline changed)? — same alarm, opposite fixes.

3. **What is training-serving skew and how do you prevent it?** *(medium)*

   Skew = the features the model scored at training differ from what it gets at serving — the model runs on a different world than it learned. Classic causes: two code paths computing 'the same' feature (batch, full-history vs online, partial), different preprocessing (scaler fit on old data, imputed differently), float/serialization quirks, or timing (a feature that exists offline only post-hoc). Prevention: (1) single feature definitions in a feature store serving both paths with point-in-time correctness offline; (2) parity tests replaying real requests through both paths on every serving deploy; (3) the serving container runs the model + its preprocessing as one versioned artifact; (4) log input-hashes so a skew incident is diagnosable post-hoc. The tell to state: skew is the #1 cause of 'great offline metrics, weird prod behavior,' and it's invisible to model metrics — only parity testing and monitoring see it.

4. **Why can't you just retrain on new data when performance drops?** *(hard)*

   Because 'performance dropped' has at least four causes with different fixes, and retraining fixes exactly one: (1) distribution drift — world changed, retrain helps; (2) training-serving skew — your pipeline broke, retraining adds the bug into the model; (3) label quality decay — your outcome measurement is wrong, retraining on bad labels is worse than nothing; (4) upstream data break — feature source changed schema/units; retraining bakes the corruption in. So the protocol: confirm the metric (is the drop real, not a measurement artifact — delayed labels, join bugs), diagnose the cause (drift vs skew vs break), THEN act — and retraining itself is the full pipeline (point-in-time data, re-fit preprocessing, quality gates, calibration, canary promotion), never a weight-nudge in place. The senior soundbite: 'retrain is a scalpel applied after diagnosis, not a defibrillator applied on alarm.'

5. **How do you version everything? What does 'version' even mean for a model?** *(medium)*

   The unit is the (model, lineage) pair: weights + the exact recipe that made them — data snapshot hash, code SHA, config hash, library environment, seed, metrics, eval coordinates. Registry binds it; deployments reference registry versions; data versioning (DVC/lakehouse snapshots) makes the data side immutable. 'Version' means: anyone, later, can regenerate this artifact bit-similarly and audit what it saw. Practical tiers: minimum = git + MLflow runs + model files in object storage with manifest; mature = registry with stages + data snapshots + feature-store point-in-time semantics; the test — 'new engineer reproduces the production model from repo alone.' The failure story that motivates all of it: an incident arrives, and 'which data trained the model that misbehaved?' has no answer — at that moment you don't have a system, you have archaeology.

6. **Shadow deployment vs canary — what's each for?** *(easy)*

   Shadow: the candidate mirrors real traffic but its outputs are LOGGED, not served. Purpose: real-distribution evaluation (how does it score what users actually send, not the holdout), latency/load validation, and output-distribution comparison — with zero blast radius. Cost: full serving capacity for the candidate, so cap duration; and it answers NOTHING about user impact (users never see it). Canary: a real deployment to a traffic slice — users receive the candidate's outputs; purpose is controlled exposure: catch quality regressions SLOs miss, with abort + rollback armed. Sequence: shadow (does it behave at all) → canary (do small doses hurt) → full. The confusion to kill: shadow is not 'safer canary' — it answers a different question (evaluation) and can never give user-impact evidence; A/B is the impact question's instrument.

7. **Your model serves fine but a segment's performance is quietly degrading. How do you even find out?** *(hard)*

   Segment-sliced monitoring as a first-class layer: outcome metrics + prediction-distribution checks computed per segment (geo, device, class, tier), not just aggregate — aggregates hide segment rot (a 2% overall dip can be -30% on a 7% segment). Practical: register the segments that matter to the business at deployment; monitor with floor thresholds per segment; PSI the segment's feature distributions too (a segment's drift starts in its inputs). Detection aids: over- or under-representation alarms (did the segment's traffic share move?), and calibration-per-segment checks (degradation often shows as miscalibration first). Then the response is the standard loop: diagnose drift vs skew vs data break FOR THAT SEGMENT, and the promotion gate gains a guardrail: no slice degrades beyond ε — which is how the next deploy doesn't recreate the rot.

8. **How do you handle delayed labels in monitoring and retraining?** *(medium)*

   Labels arrive at horizon (days for repayment/churn; sometimes never for rejected populations — the censoring problem). Monitoring: outcome metrics computed on matured cohorts only (exclude the immature window or the metric lies low/high), with the maturity horizon explicit in the dashboard; prediction-level metrics (distribution, confidence) fill the gap in real-time. Retraining: schedule against matured data only — the classic bug is training on a half-matured window (the negative class hasn't had time to happen yet, so everything looks positive). For the never-labeled population: proxy metrics + periodic sampling/labeling ops (humans annotating a stratified sample) — say this unprompted; it's the difference between 'monitors dashboards' and 'thinks about what the monitor can't see.' And windows: alert thresholds sized to label latency — you can't detect a quality drop 3 days before the labels that would show it exist.

9. **What's the deal with feature stores — aren't they just a cache?** *(medium)*

   A cache is the least of what they buy. The core value: ONE feature definition with two access paths — offline (point-in-time-correct batch for training) and online (low-latency lookup for serving) — which is the structural fix for training-serving skew; the same code that would compute the feature offline guarantees the online value matches. Second: point-in-time semantics — training-set construction as as-of joins (no future leakage by construction), which is the leak-proof training-data builder. Third: reuse + governance: features as versioned, owned, typed assets with freshness contracts, shared across teams (the 'embedding_features' built once). When you DON'T need one: single-model prototypes, features trivially recomputable in-request, or batch-only scoring — a lakehouse + dbt with as-of discipline covers a surprising amount. The interview calibration: 'a cache with point-in-time correctness and a contract' — if you can explain that sentence, you understand them.

10. **How would you make training pipelines fast/cheap enough to retrain daily?** *(medium)*

   The lever stack in order: (1) step-level caching in a DAG orchestrator — unchanged data/feature steps don't recompute (a hyperparam-only change becomes a 15-minute run, not 6 hours); (2) incremental data + feature handling — read the delta since the watermark, not the full table; (3) sample/secondary experiments small — champion-level training on the full data, explorations on stratified samples with known-metric bias corrections; (4) elastic training infra (spot/preemptible + checkpoint-resume); (5) the model itself: warm-starting or distillation-based incremental refresh instead of from-scratch when the policy ALLOWS it (documented, gated — not silent weight accretion). And the discipline that keeps daily cheap: promoted pipelines are small — anything slower than the cadence gets pruned or optimized as a matter of pipeline hygiene, not heroics. The number to quote: daily retraining should be boring; if it's exciting, something in the pipeline is wrong.

11. **What monitoring would you put around an LLM application vs a classic model?** *(hard)*

   Same skeleton, different observables. Classic: input PSI per feature, prediction distribution, outcome metrics at label latency. LLM app: the 'feature' set is prompts/retrieved context (drift = topic mix, prompt-length, retrieval-quality shifts); the 'prediction' layer is generations — output-length distribution, refusal rate, tool-call error rate, structured-output schema violations, PII/filter triggers, and eval-set regression on versioned golden traffic; outcomes are user signals (thumbs, task-completion proxies) since ground-truth labels are sparse. Add the LLM-specific economics: token cost per request, cache-hit rate, tokens/second, and per-prompt-version metrics (prompt is a versioned artifact — metrics keyed to it). The design difference to name: LLM behavior changes with ANY version bump (model, prompt, retrieval) — so monitoring dimensions include those versions as first-class keys, and 'regression' means eval-delta on the golden set, not just distribution alarms.

12. **Where does governance/compliance plug into MLOps, concretely?** *(medium)*

   As artifacts and gates in the pipeline, not as paperwork after: (1) lineage — every model traceable to data sources with retention/license metadata (the audit's first question); (2) decision logs — every consequential prediction logged (subject, input hash, output, version, timestamp) with retention per regulation — explanation and opt-out rights need them; (3) model cards + eval reports as registry attachments, generated by the pipeline (not hand-written); (4) gated promotion for governed use cases: human approval as a typed step, segment-fairness checks as release gates; (5) monitoring hooks: segment-sliced metrics, appeal/review workflows. The engineering framing that lands: compliance is constraints on the lifecycle — reproduce it, attribute it, explain it, constrain it — and every one of those is a pipeline feature you either built in from day one or retrofit at 10x cost under deadline. Say the anti-pattern aloud: 'a compliance wiki page that references a system with no decision logs.'

13. **Your model registry has 200 versions and nobody knows which is where. How do you fix the governance?** *(medium)*

   The audit first (the inventory-honesty step): every serving endpoint × the version-it-actually-runs (the drift between the 'the registry says prod=v212' and the truth: the direct query of the serving layer (the version-stamp-on-every-response discipline (the observability prerequisite: you can't govern what you can't see))); then the classification: which versions are live (prod/canary/shadow/champion-candidates) vs the frozen-historicals (the experiment-corpse class: the 150-model graveyard (the 'keep-for-lineage-90-days-then-archive' retention policy)); then the LIFECYCLE rules: (1) the registry-states discipline (development → staging → production → archived: the state-machine with the transition-gates (the promotion path only through the gates: the no-direct-to-prod rule)), (2) the per-version metadata contracts (the mandatory fields: lineage (data-hash/code-SHA/config), the eval-report attachment, the approver-for-production-transition (the named-human for the governed tiers), the serving-config binding (the model+its-preprocessing+its-thresholds as ONE versioned unit (the 'the model isn't just weights' completeness))), (3) the cleanup automation (the scheduled archival: the 'not-referenced-by-any-endpoint-and-90-days-old → archive' rule (the TTL-for-models discipline)), and (4) the access governance (the who-can-promote: the registry-write-permissions by role (the 'only-the-release-automation-transitions-to-prod' CI-bound rule (the no-human-hands-on-prod-models discipline: the gitops-for-models pattern (the promotion-as-a-PR (the review + the merge = the deploy))). Interview close: 'inventory-the-truth first, then the state-machine with gates, the mandatory-metadata contract, the TTL cleanup, and promotions-as-PRs — the registry becomes governance exactly when it stops being a folder.'

14. **How do you design the feature pipeline that serves both training and real-time inference?** *(hard)*

   The architecture: single definitions, two access paths, point-in-time as the invariant. Concretely: (1) the DEFINITION layer (the feature code-as-library (the one transform function versioned in the repo: the 'the online value IS the offline value' guarantee lives here (the dual-path-drift class it kills: two implementations diverge (the shared-code-not-shared-convention discipline)))); (2) the OFFLINE path (the batch materialization: the feature values AS-OF the event timestamp (the as-of-join semantics: the point-in-time-correct training-set builder (the leak-proof by-construction property)) + the backfill discipline (the recomputable-historical (the 'rerun the pipeline for last quarter with the same code' reproducibility)); (3) the ONLINE path (the low-latency store (the feature-value cache keyed (entity, feature-set, freshness): the precomputed-at-write-time (the 'computed when the upstream event arrives' push-tier) vs the on-demand-compute (the 'compute-on-read' pull-tier: the freshness-vs-latency trade)) + the serving-fallbacks (the degraded-mode: the stale-tolerated (the freshness-tier SLOs: the 'value-older-than-24h→default' policy))); (4) the CONSISTENCY gate (the parity-test as a first-class artifact (the offline-computed vs the online-served value on the same (entity, timestamp): the drift-detector between the paths (the skew-alarm: the 'the online features aren't what the model trained on' monitor)); (5) the data-tier honesty (the lakehouse-as-source (the events-tables (the 'features derive from raw, never from features' rule (the feature-on-feature stacking = the recomputation-ordering bugs)). Interview close: 'one definition, two paths (batch-as-of for training, low-latency for serving), parity-tested continuously — the feature store is just the discipline given an API.'

15. **What's your model-rollback story — how fast, and how tested?** *(medium)*

   The layered rollback capability: (1) the ROUTER-level rollback (the seconds tier: the champion-stays-warm architecture (the routing-config flip (the versioned routing: the 'the deploy-is-a-config-change' pattern: the instant-revert semantics (the model-serves-traffic-until-explicitly-derouted))); (2) the registry-level (the minutes tier: the previous-version re-promotion (the 'the archived-v207 with its full serving-config': the artifact-completeness prerequisite (the 'rollback = re-deploy-the-old-UNIT (weights+preprocessing+thresholds+calibration)' (the partial-rollback failure class: the weights-reverted-but-the-scaler-newer mismatch))); (3) the infrastructure-level (the disaster tier: the serving-stack rollback (the 'the model-platform-itself regressed' case (the canary-the-platform-changes-too discipline))); The TESTING of rollback (the practice-it-or-don't-believe-it rule): the rollback-drill (the scheduled game-day exercise: 'flip the router to the champion mid-traffic, measure the recovery-time, verify the old-version's-freshness-dependencies' (the champion-stale-data problem: the champion-archived-for-3-weeks + the feature-schema-moved (the 'rollback-to-a-model-whose-features-were-renamed' failure class (the schema-compat check as a rollback gate)))); the triggers-automation (the auto-rollback rules: the canary-abort + the quality-floor (the 'the p99-error-rate-2x → flip' (the tested-in-staging-as-a-release-blocking-check))); and the rehearsal in staging as the CI-tier (the rollback-path-test (the 'every deploy's-diff-PR runs a revert-and-serve smoke test')). Interview close: 'router-flip in seconds, registry-promotion in minutes, platform-rollback as the disaster tier — and rollback is a tested path with drills and schema-gates, not an assumed capability.'

16. **How do you cost-justify the ML platform team's roadmap?** *(medium)*

   The framing: the platform's value = the (model-velocity × incident-avoidance × efficiency-gains) − platform-cost, measured as the business-translation of three ledger lines: (1) the VELOCITY ledger (the time-to-production-per-model (the before/after on the platform-adoption cohorts (the '11-weeks-to-6-weeks per launch' × the models-per-year = the engineer-months-saved (the fully-loaded-cost math)); the experiment-throughput (the 'the scientists iterate 3x faster on the self-serve pipeline' = the researched-per-quarter delta (the optionality-value framing (the 'we can now TEST the ideas we used to skip' class)))); (2) the INCIDENT ledger (the ML-incident-cost-history (the 'the 2024-skew-incident-cost: 3-weeks-of-bad-decisions + the $X-remediation' → the prevented-incident classes (the parity-tests/drift-alarms/rollback-drills each map to a historical incident class (the 'this control would have caught THAT' — the specific-incident-justification is the most persuasive artifact in the whole business case)))); (3) the EFFICIENCY ledger (the serving-cost-per-request curve (the quantization/batching/routing wins (the 'we cut inference 40%' × the monthly-inference-bill)), the training-cost (the caching/spot-instance/effective-seconds wins (the 'the pipeline-cache saved 70% of the compute-spend')). The presentation craft: the cost-of-a-data-scientist-week vs the platform-eng-week comparison (the leverage math (one-platform-engineer-enabling-30-models' velocity beats the alternative headcount)), and the 'what-breaks-without-us' framing for the renewals (the 'we're-the-911-team-for-the-model-fleet' (the incident-response-as-the-visibility-tier)). Interview close: 'velocity-×-headcount + prevented-incident-classes-mapped-to-history + inference-cost-curve — three ledgers, one slide, and every control tied to the incident it would have caught.'

17. **When does a model need a full re-architecture vs incremental improvement?** *(hard)*

   The decision framework by signal: (1) the SIGNAL-EXHAUSTION test (the incremental ladder's plateau: the feature/regularization/tuning gains have flattened (the marginal-eval-point-per-engineering-week at the floor (the 'the last-quarter's-20%-effort-bought-0.3-points' curve)) — but check the MISSING-signal before concluding: often the plateau is a DATA problem (a feature-source-not-yet-tapped (the 'the model is fine; the input-side is starved' class)); (2) the DOMAIN-SHIFT test (the representation mismatch: the model family is wrong for the new reality (the 'the click-sequence-model-meets-the-LLM-era' class (the architecture that represents the data's new shape (the text-features-the-GBM-can't-use → the transformer-tower decision)); (3) the CAPACITY ceiling (the scaling-curve evidence (the 'the model-family-at-its-size-limits: the loss-curve-says-more-parameters-wins-but-the-serving-budget-says-no' → the architecture-change (the sparse/efficient families))); (4) the MAINTENANCE-death-spiral (the legacy model's cost (the 'the patch-count: 14-shims-for-the-old-pipeline' (the 'nobody-understands-the-feature-set' archaeology (the rewrite-as-the-debt-reset (the honest 'we-refactor-to-RE-PLATFORM-not-to-improve-metrics' framing (the parity-first-migration discipline (the 'the new model matches-the-old-then-beats-it' gating (the regression-protected transition))))))). The process side (the de-risking): the parallel-run period (the champion-challenger with the new-architecture-as-challenger (the 'the 3-month-shadow-comparison' (the honest 'we-keep-the-old-until-the-new-EARNS-it' (the no-big-bang-switchover rule)))). Interview close: 'plateau + domain-shift + capacity-ceiling + maintenance-death-spiral — and the migration is shadow-run-to-parity-then-promote, never a big-bang.'

## When to Choose This

- **vs DevOps vs MLOps:** use this — Code is the artifact: version, test, deploy — behavior deterministic, tests assert outputs.; use that — Models are perishable data-derived artifacts: version data+code+model, deploy with canaries, and MONITOR for silent decay (same 200 OK, worse predictions). CI/CD plus the retraining loop and drift detection that have no code-world equivalent.
- **vs Shadow vs canary deployment:** use this — Evaluation under real traffic with zero user exposure — real-distribution behavior, latency, output-distribution comparison.; use that — Controlled exposure — users receive the candidate on a traffic slice; catches what shadow can't (user-visible quality) at real (bounded) risk with abort/rollback armed.
- **vs Champion-challenger vs A/B test:** use this — Risk gate: is the candidate at-least-as-good on real traffic slices with guardrails — a deployment safety instrument.; use that — Impact instrument: randomized user-level comparison of the USER outcome — answers 'does it help people,' which model metrics and shadow logs can never establish.
- **vs Retrain on schedule vs on drift alarm:** use this — Cheap insurance at fixed cadence — catches slow drift, keeps the pipeline exercised (rehearsal value: a pipeline that only runs in emergencies fails when it runs).; use that — Event-driven response — catches regime breaks fast; but pairs with guardrails (investigate-first on prediction-drift-without-input-drift) to avoid retraining as a reflex.
- **vs Feature store vs direct queries:** use this — One definition, two access paths, point-in-time correctness, reuse, contracts — the structural skew fix at platform cost.; use that — dbt/lakehouse + as-of discipline: cheaper, works surprisingly far — acceptable until a second model shares features or online serving enters.

