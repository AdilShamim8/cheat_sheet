import type { CheatSheet } from "@/lib/types";

const sheet: CheatSheet = {
  slug: "ml-fundamentals",
  name: "ML Fundamentals",
  category: "ml-ai",
  tier: "ml",
  tags: ["supervised", "bias-variance", "regularization", "gradient-descent", "evaluation", "features", "interview"],
  tagline: "The theory that survives every framework change — learning theory, loss functions, regularization, evaluation, and the diagnosis loop.",
  year: 1957,
  lastUpdated: "2026-12",
  readingTime: 35,
  author: "Statistical learning lineage (Vapnik, Hastie/Tibshirani, Bishop)",

  tldr: [
    "All supervised ML is one sentence: fit parameters θ to minimize a loss that measures task error, on data sampled from a distribution you hope represents deployment.",
    "The interview core is five ideas and their consequences: bias-variance trade-off, regularization as complexity control, the train/val/test discipline, gradient descent's dynamics, and the metrics that match the business asymmetry of errors.",
    "The practical skill interviewers actually probe: the diagnosis loop — overfit vs underfit vs distribution shift vs data leakage — decided from learning curves, then fixed with the right lever (more data, more capacity, more regularization, or better data).",
    "Deep learning didn't replace this layer — it sits on top of it: everything here (regularization, optimization, validation, leakage) still decides whether a neural net ships; only the feature engineering was automated away.",
  ],

  mentalModel: {
    title: "Every model is a bet on smoothness",
    body: "Learning is only possible because you assume structure: points near each other share labels, the future resembles the training distribution, and the true function is smoother than the noise. Generalization is that bet paying off. Overfitting is the model memorizing noise — the bet on accidental detail; underfitting is refusing the bet — too rigid to capture even the real structure. Every technique in the field is either strengthening the assumption (inductive bias: convolutions, trees, attention), controlling how much you bet (capacity, regularization, early stopping), or checking whether the bet will pay where it counts (validation, distribution-shift detection). When someone shows you a model, ask: what smoothness is it betting on, and what evidence says the deployment distribution honors that bet?",
  },

  constructs: [
    { syntax: "Hypothesis space + loss", behavior: "The set of functions you allow (model family) and the error measure you minimize over it — the two halves of every ML problem definition.", when: "The first question to ask about any system: what can it express, and what is it rewarded for? Everything downstream follows from this pair." },
    { syntax: "Bias-variance decomposition", behavior: "Expected error = bias² (systematic mis-fit) + variance (sensitivity to the particular sample) + irreducible noise.", when: "The diagnosis lens: high train/high test error → bias → add capacity/features; low train/high test → variance → regularize, more data, or reduce capacity. The U-shaped test curve with capacity is this equation made visible." },
    { syntax: "Regularization (L2/L1/dropout/early-stopping)", behavior: "Penalties or constraints that trade a little training error for a lot of generalization: L2 shrinks weights smoothly, L1 induces sparsity, dropout ensembles sub-networks, early stopping cuts the overfitting epoch.", when: "The variance lever. Pair with the framing 'regularization is a prior': L2 = Gaussian prior, L1 = Laplace — the Bayesian view interviewers reward when stated unprompted." },
    { syntax: "Gradient descent + variants (SGD/mini-batch/momentum/Adam)", behavior: "Iterate θ ← θ − η∇L: stochastic versions estimate the gradient on samples; momentum smooths; Adam adapts per-parameter step sizes via moment estimates.", when: "The default optimizer story. Know the dynamics: too-large η diverges, too-small crawls, saddle points stall plain SGD (momentum escapes), Adam's per-coordinate scaling handles ill-conditioned curvature." },
    { syntax: "Cross-validation (k-fold)", behavior: "Rotate held-out folds so every point is validated once; k models average the estimate — the variance reducer for small data.", when: "Model selection and hyperparameter tuning when data is scarce. Caveats: repeated CV on the same data leaks selection signal into your final estimate; temporal data needs forward-chaining splits, never shuffles." },
    { syntax: "Train / val / test discipline", behavior: "Train fits parameters, validation fits hyperparameters and architecture, test is a one-shot estimate of deployment error — touched once, ever.", when: "The most-violated rule in industry. Every peek at test and adjustment is leakage of the test signal — 'test-set degradation' over versions is how it shows up later." },
    { syntax: "Feature engineering + scaling", behavior: "Transforming raw inputs into representations the hypothesis space can use: encodings, interactions, log transforms, standardization.", when: "Still decides classical-ML outcomes (boosting on good features beats deep nets on raw tables, often). Scaling specifics matter per-model: needed for kNN/SVM/SGD, irrelevant for trees." },
    { syntax: "Ensembles (bagging/boosting/stacking)", behavior: "Bagging averages high-variance learners over resamples (Random Forest), boosting sequentially fits to residual errors (GBM/XGBoost), stacking learns a combiner over predictions.", when: "Tabular production defaults: GBMs beat single models almost always at modest sizes. Say WHY: bagging kills variance, boosting kills bias with capacity control via learning rate + depth." },
    { syntax: "The leakage family", behavior: "Any information from outside the training fold reaching the model — target-derived features, preprocessing fit on the full dataset, temporal inversion, entity overlap between train and test.", when: "The #1 cause of 'great offline, useless in prod'. The audit: could this feature/preprocessing step have used data unavailable at prediction time? If yes, the number is fiction." },
    { syntax: "Imbalanced classification toolkit", behavior: "Class weights/resampling for rare positives, threshold tuning for the actual cost asymmetry, PR curves over accuracy, calibration for probability correctness.", when: "Fraud/rare-event problems. The tell of maturity: never chase accuracy on a 0.5% positive class; report PR-AUC and tune the threshold to the FP/FN cost ratio, then calibrate if probabilities drive decisions." },
    { syntax: "Calibration (reliability)", behavior: "Predicted probability = empirical frequency: a 0.7-positive bucket really is positive 70% of the time — a property accuracy can't see.", when: "Decisioning, risk pricing, any downstream consumer multiplying probabilities by costs. Fix: Platt/isotonic or modern post-hoc calibrators; evaluate with ECE/reliability diagrams." },
    { syntax: "No free lunch + inductive bias", behavior: "No learner beats another averaged over ALL problems; winning anywhere requires assumptions matched to that problem's structure.", when: "The correct answer to 'what's the best model?' — the best model is the one whose inductive bias (e.g. locality for images, hierarchy for language) matches the data's structure. Also the correct response to 'why not just deep-learn everything?'" },
  ],

  patterns: [
    {
      lang: "python",
      caption: "The diagnosis loop — learning curves as the first tool you open",
      code: `from sklearn.model_selection import learning_curve
import numpy as np

def diagnose(model, X, y) -> str:
    sizes, train_scores, val_scores = learning_curve(
        model, X, y, cv=5, scoring="roc_auc",
        train_sizes=np.linspace(0.1, 1.0, 8),
    )
    tr, va = train_scores.mean(1), val_scores.mean(1)
    gap = tr[-1] - va[-1]

    if va[-1] < 0.60:
        return "UNDERFIT: both curves poor -> capacity/features/less reg"
    if gap > 0.15 and va[-1] > tr[0]:        # curves still converging?
        return f"VARIANCE: gap={gap:.2f} and val still rising with data -> more data helps"
    if gap > 0.15:
        return f"OVERFIT: gap={gap:.2f}, val flat -> regularize/early-stop/reduce capacity"
    return f"FIT OK: val={va[-1]:.3f}, gap={gap:.2f} -> ship or feature-engineer"

# The loop interviewers want to hear: (1) plot both curves vs n,
// (2) read the gap AND the slope, (3) name the disease, (4) pull the
// matching lever. Most bad models die of a misdiagnosis (adding data
// to a bias problem, adding capacity to a variance problem).`,
    },
    {
      lang: "python",
      caption: "The correct evaluation split for temporal data (no future into past)",
      code: `from sklearn.model_selection import TimeSeriesSplit

def temporal_eval(models, X, y) -> dict[str, list[float]]:
    tscv = TimeSeriesSplit(n_splits=5, gap=7)   # gap = feature horizon
    out: dict[str, list[float]] = {}
    for name, m in models.items():
        scores = []
        for tr_idx, te_idx in tscv.split(X):
            # NOTE: no shuffling; test is strictly AFTER train
            m.fit(X[tr_idx], y[tr_idx])
            scores.append(roc_auc(m.predict(X[te_idx]), y[te_idx]))
        out[name] = scores
    return out

# The classic production failure: random k-fold on time series lets
// the model 'see the future' (train rows after test rows) — offline
// AUC 0.92, deployment 0.71. Forward-chaining splits are the only
// honest simulation of 'predict what hasn't happened yet'. The same
// rule applies to scalers/imputers: fit on the train fold ONLY.`,
    },
    {
      lang: "python",
      caption: "Leakage audit — the checklist question applied to a pipeline",
      code: `from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression

# WRONG: scaler fit on ALL data before the split (test statistics leak)
# scaler.fit(X_all); X_t = scaler.transform(X_all)        # ← the bug

# RIGHT: every transform lives INSIDE the pipeline, fit per fold:
safe = Pipeline([
    ("impute", SimpleImputer(strategy="median")),
    ("scale", StandardScaler()),
    ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
])
safe.fit(X_train, y_train)   # imputer+scaler learn ONLY from train fold

# The audit questions, asked of EVERY feature and step:
# (1) Was this computed using the target? (target leakage)
# (2) Was it fit on data from the future / from the test fold?
# (3) Does the same ENTITY appear in train and test (entity leakage)?
# (4) Was the feature available AT PREDICTION TIME in prod?
# Yes to any = the number is fiction. Fix: pipeline-encapsulate,
// purge entity overlap, re-derive features with point-in-time data.`,
    },
    {
      lang: "python",
      caption: "Threshold tuning against the actual cost asymmetry",
      code: `from sklearn.metrics import precision_recall_curve

def optimal_threshold(y_true, proba, fp_cost=1.0, fn_cost=10.0) -> float:
    # choose t minimizing expected misclassification cost
    pre, rec, thr = precision_recall_curve(y_true, proba)
    best_t, best_cost = thr[0], float("inf")
    for p, r, t in zip(pre[:-1], rec[:-1], thr):
        fp = (1 - p) * r * (1 - base_rate(y_true))    # approx counts
        fn = (1 - r) * base_rate(y_true)
        cost = fp_cost * fp * n_neg(y_true) + fn_cost * fn * n_pos(y_true)
        if cost < best_cost:
            best_cost, best_t = cost, t
    return best_t

# The senior move the question is fishing for: the operating point is
// a BUSINESS decision (fraud FN costs $500, FP costs a support call),
// not a metric's argmax. Report the precision/recall AT the chosen
// threshold with its cost justification — and recalibrate when the
// class mix drifts, because the threshold's semantics move with it.`,
    },
    {
      lang: "python",
      caption: "Gradient descent dynamics — the demo you can whiteboard",
      code: `import numpy as np

def sgd(X, y, lr=0.1, epochs=100, batch=32, seed=0):
    rng = np.random.default_rng(seed)
    w = np.zeros(X.shape[1]); losses = []
    for _ in range(epochs):
        idx = rng.permutation(len(X))[:batch]      # mini-batch estimate
        pred = X[idx] @ w
        err = pred - y[idx]                        # MSE grad: Xᵀ(Xw−y)/n
        grad = X[idx].T @ err / batch
        w -= lr * grad
        losses.append(mse(X @ w, y))
    return w, losses

# Dynamics to narrate while you write it: loss jitter (stochastic
// estimate) around a descending trend; lr too big -> divergence
// (loss spikes upward, NaN); lr too small -> flat crawl; the last
// 10% of convergence is where momentum/Adam earn their keep because
// plain SGD's noise floor prevents exact settling. Batch size trades
// gradient NOISE vs throughput/regularization (smaller = more
// implicit regularization).`,
    },
  ],

  pitfalls: [
    { title: "Accuracy on imbalanced data", symptom: "99.3% accuracy on a 0.7%-positive fraud set; the model just predicts 'not fraud' everywhere and the report looks fantastic.", fix: "Evaluate with PR curves (AP) or ROC-AUC, report confusion counts at the operating threshold, tune the threshold on expected cost. Accuracy is a summary of the majority class whenever classes are skewed — it stops being informative around 10:1 and is theater beyond 100:1." },
    { title: "Data leakage via preprocessing on the full dataset", symptom: "Cross-validated AUC is 0.94; production is 0.68. Postmortem: the scaler/imputer/feature-selector was fit before the split, so test-fold statistics leaked into training.", fix: "Wrap every transform in a Pipeline so folds fit their own preprocessing. Audit any feature whose value depends on when/how it was computed. The smell test: 'could I compute this exact feature for a brand-new row at prediction time with only past data?'" },
    { title: "Tuning on the test set (the slow leak)", symptom: "You did 'one last check' on test for each of 15 candidate models; the winner's test score is 0.81; deployment is 0.74.", fix: "Test is one-shot: the estimate survives only as many models as you allowed yourself — the correct protocol is nested validation (outer test untouched, inner loop for selection). Once you've peeked, the test set estimates the best-of-N you selected, not the single model you ship." },
    { title: "Fighting bias with data", symptom: "Underfitting model; someone proposes 'collect 10x more data' — error stays flat; training curves were overlapping and low already.", fix: "Read the curves first: both train and validation poor + tiny gap = bias. The levers are capacity (deeper/wider), features (interactions, better representation), or less regularization. More data mostly reduces variance — it's the wrong medicine for bias." },
    { title: "Class balancing theater", symptom: "SMOTE oversampling on the training fold AND validation fold; metrics improve; nothing changed about real-world detection.", fix: "Resample ONLY training folds, never validation or test — validation must mirror the deployment class mix, else your PR curve is fiction. Prefer class weights to resampling when feasible (no synthetic points to defend), and evaluate on the natural distribution." },
    { title: "Ignoring calibration when downstream code multiplies by costs", symptom: "Model's ROC-AUC is excellent; the risk-pricing system that consumes 'probability = 0.8' as an event frequency loses money on tail buckets.", fix: "Check reliability (ECE / reliability diagram); recalibrate post-hoc (Platt/isotonic) on a held-out calibration split. Discrimination (AUC) and calibration are independent axes — a rank-good model can be badly miscalibrated and dangerous as a probability source." },
    { title: "Feature importance mistaken for explanation", symptom: "Stakeholders act on 'feature X is the top driver'; X is really a proxy collinear with the target (or an artifact of leakage), and the intervention does nothing.", fix: "Importance measures association within the model, not causal effect. For causal questions: A/B tests or appropriate causal designs (DiD/uplift), and importance from correlated features is split arbitrarily. Also note: tree importances (impurity-based) are biased toward high-cardinality features — permutation importance on held-out data is the more honest variant." },
    { title: "Dropping the distribution-shift assumption silently", symptom: "Offline metrics fine for 6 months; then slow drift (new product line, new geography) — false negatives climb quietly until an incident forces a look.", fix: "Monitor input distributions (PSI/KL on features), prediction mixes, and outcome-based metrics where labels return; alert on drift; schedule retraining. The train/deploy contract 'same distribution' is an operational assumption — it needs monitoring like any other SLA, not silent hope." },
  ],

  quickReference: [
    { fact: "Expected test error = bias² + variance + noise; capacity walks the U: bias falls, variance rises — the sweet spot is where the VALIDATION curve bottoms, not where training error is lowest." },
    { fact: "Regularization-as-prior mapping: L2 ↔ Gaussian prior (smooth shrinkage), L1 ↔ Laplace prior (sparsity). Stating it earns the Bayesian point interviewers leave on the table." },
    { fact: "Learning-curve grammar: gap = variance, height = bias, slope = 'data still helping'. Two lines, three facts, entire diagnosis." },
    { fact: "ROC-AUC = P(score(random pos) > score(random neg)) — threshold-free ranking quality; PR curves are the honest view when positives are rare (ROC flatters under imbalance)." },
    { fact: "Metrics ↔ business asymmetry: FNs expensive (cancer, fraud) → recall-weighted; FPs expensive (spam, auto-block) → precision-weighted; costs differ → tune threshold on expected cost, don't take argmax accuracy." },
    { fact: "Precision/recall/F1 on the 0.5 default threshold is a choice, not a law — operating points are business decisions; report the full curve plus your chosen point with its cost rationale." },
    { fact: "Optimizer cheat: SGD = cheap/noisy, momentum = escape saddle+smooth, Adam = per-coordinate adaptive (default for deep), full-batch GD = toy sizes only; lr schedule > optimizer choice > batch size in practical impact." },
    { fact: "Gradient-descent failure atlas: loss up = lr too big; flat early = lr too small or dead activations; train great/val bad = overfit; both bad = underfit; jittery = batch too small or lr on the edge." },
    { fact: "Cross-validation: k-fold (small data), repeated/stratified (variance/class mix), TimeSeriesSplit forward-chaining (any temporal data), grouped (entity overlap) — using the wrong split is how leakage gets structural." },
    { fact: "Ensemble theory in one line: bagging reduces VARIANCE of unstable learners, boosting reduces BIAS of weak learners sequentially; stacking learns the combination — three different problems solved." },
    { fact: "Vapnik's dictum worth quoting: 'the capacity to generalize is bounded by the ability to not overfit' — model selection is capacity control; VC dimension/regularization/margins are all its dialects." },
    { fact: "No free lunch: averaged over all possible problems all learners tie; winning on YOUR problem means your inductive bias matched its structure — the justification for architecture choices in interviews." },
    { fact: "Base-rate check before believing any metric: 0.1% positive class means a NULL model (predict majority) scores 99.9% accuracy — always ask what the trivial baseline does FIRST." },
  ],

  goDeeper: [
    { title: "Hastie/Tibshirani/Friedman — Elements of Statistical Learning", url: "https://link.springer.com/book/10.1007/978-0-387-84858-7", note: "The canonical theory text (free PDF): bias-variance, regularization theory, additive models — the source of most interview theory." },
    { title: "scikit-learn user guide", url: "https://scikit-learn.org/stable/user_guide.html", note: "The model-selection and evaluation chapters are the best practical write-up of CV/leakage discipline anywhere." },
    { title: "Andrew Ng — Machine Learning (CS229 lectures)", url: "https://cs229.stanford.edu/", note: "The clearest first-principles derivation path: GLMs, VC theory, bias-variance; notes are gold." },
    { title: "Kaggle Learn — Intermediate ML", url: "https://www.kaggle.com/learn/intermediate-machine-learning", note: "Leakage and CV practice on real datasets — the fastest hands-on for the diagnosis loop." },
    { title: "Google ML crash course", url: "https://developers.google.com/machine-learning/crash-course", note: "Quick refresh on splits, metrics, and the training dynamics visuals." },
    { title: "Pedro Domingos — 'A few useful things to know about ML'", url: "https://homes.cs.washington.edu/~pedrod/papers/cacm12.pdf", note: "The one paper every practitioner should read: overfitting, leakage, curse of dimensionality — perfectly compressed." },
    { title: "StatQuest (Josh Starmer)", url: "https://statquest.org/", note: "Visual explanations of bias-variance, boosting, and regularization — the fastest intuition pump for interviews." },
    { title: "scikit-learn — model evaluation API", url: "https://scikit-learn.org/stable/modules/model_evaluation.html", note: "The metric zoo with formulas; check here before implementing any metric by hand." },
  ],

  dataTypes: {
    primitives: [
      { syntax: "Feature vector x", behavior: "The model's input representation: raw fields transformed to numbers the hypothesis space can use.", when: "Everything starts here: encoding choices (one-hot/target/ordinal), scaling (per-model), interactions, and point-in-time correctness decide the ceiling before any model is chosen." },
      { syntax: "Label y (types)", behavior: "Regression target (continuous), binary/multiclass (categorical), multi-label (independent tags) — the choice that fixes loss + metric.", when: "Loss follows label type: squared/Huber for regression, cross-entropy for classes; metrics follow both. Multi-label ≠ multiclass (sigmoid per tag, not softmax) — the classic mix-up." },
      { syntax: "Parameter θ vs hyperparameter", behavior: "Parameters fit by the loss (weights); hyperparameters chosen by validation (depth, lr, λ, k).", when: "The distinction that justifies the train/val/test split itself: two different learning processes need two different data roles." },
      { syntax: "Score vs probability vs prediction", behavior: "Raw decision function output vs calibrated likelihood vs thresholded label — three different downstream uses.", when: "Ranking uses scores, cost-multiplying uses probabilities (calibration!), actions use thresholded labels. Knowing which the consumer needs is a design decision." },
    ],
    collections: [
      { syntax: "Dataset split (train/val/test)", behavior: "Three roles with three jobs: fit, select, final-estimate — the integrity of the process rests on their separation.", when: "Every project. Small data: nested CV replaces the plain split. Temporal: forward-chaining. Entities: grouped splits." },
      { syntax: "Batch / mini-batch", behavior: "The sample subset whose loss-gradient approximates the true gradient — the unit of SGD's noise.", when: "Tuning trade: smaller batch = noisier but regularizing and slower; bigger = more exact gradient, better GPU utilization, worse implicit regularization." },
      { syntax: "Learning-curve pair", behavior: "Train + validation error vs training-set size (or epochs) — the two-line instrument for bias/variance diagnosis.", when: "The first plot for any underperforming model; also the evidence for 'would more data help?' (val slope still descending = yes)." },
      { syntax: "Confusion matrix (n×n)", behavior: "Counts of predicted vs actual classes — where every classification metric is derived from.", when: "Always the first debugging view: which class eats which reveals systematic mis-labeling and near-duplicate classes before any metric average hides it." },
    ],
    custom: [
      { syntax: "Pipeline (transform+model)", behavior: "The encapsulated fit/transform chain that guarantees preprocessing is learned inside each training fold.", when: "The mechanical cure for preprocessing leakage; also the deployable artifact — the pipeline IS the serving contract for features." },
      { syntax: "Drift monitor (PSI/KL per feature)", behavior: "Distribution-distance alarm between reference and current feature/prediction distributions.", when: "The operational guard for the same-distribution assumption; PSI > 0.2 (or 0.25 by house convention) = investigate before your metrics rot." },
      { syntax: "Model card", behavior: "Documented intended use, data, metrics, failure modes, calibration state — the governance artifact.", when: "Regulated/deployed settings and handoffs; the anti-pattern it kills is 'a model with no written assumptions that someone else operates a year later'." },
    ],
  },

  operators: [
    { syntax: "∇θ L · step: θ ← θ − η∇L", behavior: "The learning update: move against the local gradient estimate at learning rate η.", when: "The atom of all training. Read the failure atlas off it directly: diverge (η big), stall (η small/saddle/plateau), jitter (batch small/η on the edge)." },
    { syntax: "MSE = (1/n)Σ(y−ŷ)² · gradient (ŷ−y)x", behavior: "Squared error and its clean linear gradient — the default regression loss precisely because of that gradient shape.", when: "Regression without outliers. Outliers: squared error explodes → Huber (quadratic near zero, linear beyond δ) or quantile/MAE for median-regression robustness." },
    { syntax: "Cross-entropy = −Σy log(ŷ)", behavior: "Negative log-likelihood of the true class — steep when confidently wrong, flat when right.", when: "Classification default. The property to cite: with softmax/sigmoid outputs it yields clean gradients (ŷ−y) — the reason it displaced squared error for classification." },
    { syntax: "λ‖θ‖² / λ‖θ‖₁", behavior: "L2: shrinks all weights smoothly; L1: forces exact zeros (sparsity) because of the diamond's corners.", when: "L2 default for general capacity control; L1 when you want feature selection baked in (or sparse deployment vectors). ElasticNet = both, α mixing." },
    { syntax: "argmin over hypothesis space", behavior: "Empirical risk minimization: pick the lowest training error in the family — the formal statement of 'fitting'.", when: "The theory word for what training does; generalization then depends on capacity vs data — the ERM/capacity frame interviewers use for theory questions." },
    { syntax: "KL(p‖q) drift", behavior: "Relative entropy between reference and current distributions — the standard drift measure.", when: "Monitoring: per-feature PSI/KL between train reference and live batches; also the objective underlying cross-entropy and variational methods (worth connecting)." },
  ],

  inputOutput: [
    {
      lang: "python",
      caption: "Serving contract — training and prediction must transform identically",
      code: `import joblib, pandas as pd
from sklearn.pipeline import Pipeline

# Training: the pipeline learns BOTH preprocessing and model, then ships
pipe = Pipeline([("prep", FeatureUnionTidy()), ("clf", GBM())])
pipe.fit(df_train[FEATURES], df_train["churned"])
joblib.dump({"pipe": pipe, "features": FEATURES, "ver": MODEL_VER}, "model.joblib")

# Serving: the SAME object applies the SAME transforms — no re-implementation
def predict(batch: pd.DataFrame) -> dict[str, float]:
    art = joblib.load("model.joblib")
    for f in art["features"]:
        assert f in batch.columns, f"missing feature {f} at serve time"
    return {"p_churn": float(art["pipe"].predict_proba(batch[art["features"]])[:, 1])}

# The failure this kills: features recomputed in the serving path
// drift from training definitions (different rounding, different null
// handling, a feature added later to one side) — the model silently
// scores garbage while every integration test passes. Ship the
// pipeline object; version it; assert the feature contract on entry.`,
    },
    {
      lang: "python",
      caption: "Point-in-time feature generation — the temporal-honest dataset builder",
      code: `def build_training_set(events, feature_store, label_horizon_days=30):
    rows = []
    for e in events:                       # each row = one past moment
        asof = e.ts
        feats = feature_store.snapshot(    # ONLY data known before asof
            entity_id=e.entity, asof=asof)
        label = resolve_outcome(           # outcome only known AFTER
            e.entity, asof, horizon=label_horizon_days)
        rows.append({**feats, "label": label, "asof": asof})
    return pd.DataFrame(rows).dropna(subset=["label"])

# The disciplined form of 'no future data': every feature computed as
// of the decision timestamp, label observed strictly later. This is
// where silent leakage lives in real systems (a 'balance_30d' that
// quietly includes post-decision activity). Build it right once in the
// training-data builder and the whole class of bugs disappears.`,
    },
  ],

  loops: [
    {
      lang: "python",
      caption: "The hyperparameter search loop — random beats grid, budgeted",
      code: `from sklearn.model_selection import RandomizedSearchCV

def tune(X, y, budget=40) -> dict:
    space = {
        "clf__n_estimators": [200, 400, 800],
        "clf__learning_rate": loguniform(1e-3, 1e-1),
        "clf__max_depth": [3, 5, 7],
        "clf__subsample": [0.7, 0.9],
        "clf__min_child_weight": [1, 5, 10],
    }
    search = RandomizedSearchCV(
        pipe, space, n_iter=budget, cv=3,
        scoring="average_precision", n_jobs=-1, refit=True,
    )
    search.fit(X, y)
    return {"params": search.best_params_, "cv_ap": search.best_score_}

# Two facts to narrate: (1) random search beats grid for the same
// budget because important hyperparameters are few — grid wastes
// points re-varying unimportant ones (Bergstra-Bengio); (2) tune
// against the metric that matches the business (AP for rare
// positives), not a default accuracy that the class mix already
// breaks. Then refit on train+val before the one-shot test read.`,
    },
    {
      lang: "python",
      caption: "Retrain trigger loop — scheduled vs drift-triggered vs performance-triggered",
      code: `while True:
    psi = max(feature_psi(reference, last_7d))       # input drift
    perf = proxy_quality(last_7d)                     # outcome-based proxy
    if perf < PERF_FLOOR:
        retrain(reason="performance floor breached")
    elif psi > 0.25:
        retrain(reason="input drift — regime changed")
    elif time_since_last > RETRAIN_CADENCE:
        retrain(reason="scheduled — cheap insurance")
    sleep(days=1)

# The decision hierarchy worth stating: performance-triggered is the
// honest one (the business metric fell) but needs delayed labels;
// drift-triggered is the early warning (inputs moved, performance may
// follow); scheduled is the floor. And ALWAYS: retrain = full pipeline
// (new fit on fresh data + re-validation + re-calibration + champion-
// challenger comparison) — never 'nudge some weights in place'.`,
    },
  ],

  functions: [
    {
      lang: "python",
      caption: "One honest evaluate() you reuse for every model — never improvised",
      code: `from sklearn.metrics import (average_precision_score, brier_score_loss,
    roc_auc_score, log_loss)

def evaluate(y_true, proba, threshold=0.5) -> dict:
    pred = (proba >= threshold).astype(int)
    tp = ((pred == 1) & (y_true == 1)).sum()
    fp = ((pred == 1) & (y_true == 0)).sum()
    fn = ((pred == 0) & (y_true == 1)).sum()
    return {
        "roc_auc": roc_auc_score(y_true, proba),
        "average_precision": average_precision_score(y_true, proba),
        "precision@t": tp / max(tp + fp, 1),
        "recall@t": tp / max(tp + fn, 1),
        "brier": brier_score_loss(y_true, proba),   # calibration view
        "logloss": log_loss(y_true, np.clip(proba, 1e-9, 1 - 1e-9)),
    }

# Why a FIXED function matters: improvised per-notebook metrics are
// how teams end up comparing numbers computed on different thresholds,
// class mixes, or splits. One evaluator, versioned, with the full
// view: ranking (AUC/AP), operating point (P/R), calibration (Brier),
// likelihood (logloss). Brier alongside AUC is the tell that you know
// discrimination and calibration are separate axes.`,
    },
  ],

  errorHandling: [
    {
      lang: "python",
      caption: "What can go wrong at serve time — and the guard for each",
      code: `def guarded_predict(model, features) -> float:
    if missing := required_missing(features):
        raise FeatureContractError(f"missing: {missing}")   # fail loud
    if drift := out_of_range(features):      # values the model never saw
        return fallback_policy(features, drift)              # fail soft
    p = model.predict_proba(features)[:, 1]
    if not np.isfinite(p) or not 0 <= p <= 1:
        raise PredictionSanityError(p)                       # never ship NaN
    return float(p)

# The three failure classes in production: (1) CONTRACT — missing or
// mis-typed features (fail loud, page the owner); (2) DOMAIN — inputs
// outside training support (fail soft: default/fallback path, log for
// the drift dashboard); (3) SANITY — NaN/Inf/shape violations (fail
// loud). Production ML robustness is mostly this classification
// discipline, not model quality.`,
    },
  ],

  concurrency: [
    {
      lang: "python",
      caption: "Parallel CV without the classic footgun (nested folds)",
      code: `from sklearn.model_selection import cross_val_score

def nested_cv(X, y, models: dict) -> dict[str, tuple[float, float]]:
    out = {}
    for name, model in models.items():
        # inner loop selects hyperparams; outer loop measures honestly
        inner = RandomizedSearchCV(model, space, cv=3, n_iter=10,
                                   scoring="average_precision")
        outer = cross_val_score(inner, X, y, cv=5,
                                scoring="average_precision", n_jobs=-1)
        out[name] = (outer.mean(), outer.std())
    return out

# The point of the nesting: hyperparameter SELECTION is itself
// learning — if it sees the outer folds, its score is optimistically
// biased. Nested CV keeps the selection inside each training fold,
// so the outer estimate is honest. n_jobs=-1 parallelizes folds
// across cores; the sklearn docs warn (correctly) that repeated
// nested search is compute-heavy — the price of an unbiased number.`,
    },
  ],

  testing: [
    {
      lang: "python",
      caption: "Testing the ML pipeline — the four layers that aren't model metrics",
      code: `def test_feature_contract(batch):
    for f in REQUIRED_FEATURES:
        assert f in batch.columns
        assert batch[f].dtype == CONTRACT[f]
    assert not batch[REQUIRED_FEATURES].isna().any().any()

def test_no_leakage(pipeline, X, y):
    # the property test: fold-retrain must reproduce the same artifact
    a = clone(pipeline).fit(X[:100], y[:100])
    assert a is not None   # plus golden feature values on fixtures

def test_serving_parity(model_path, sample_rows):
    offline = offline_scores(model_path, sample_rows)
    served = service_scores(model_path, sample_rows)   # via HTTP
    assert np.allclose(offline, served, atol=1e-6)

def test_metric_floor(trained):
    assert average_precision(trained, HOLDOUT) >= FLOOR

# The testing pyramid for ML: contract (schema/types/nulls) > parity
// (same artifact scores identically offline vs served — catches the
// reimplementation drift) > floor (performance doesn't regress below
// the shipped baseline) > monitoring in prod for everything tests
// can't see (drift, feedback loops). Model 'unit tests' on metric
// values are smoke tests — the artifacts and contracts are the real
// unit under test.`,
    },
  ],

  performance: [
    { fact: "The one-pass/two-pass/online split: classic ML on 10⁵-10⁷ rows fits comfortably in memory — pandas + sklearn; beyond that: chunked/out-of-core (Dask, polars lazy) or a data warehouse + GBM-native distributed training." },
    { fact: "Boosting speed hierarchy: LightGBM > XGBoost > sklearn GBM typically 5-20x at the same quality — histogram binning + leaf-wise growth are why; it's the pragmatic first choice for tabular scale." },
    { fact: "Inference latency: linear/logistic = microseconds; small GBM = sub-ms; deep nets = ms-to-tens; batch size amortizes fixed overhead — the reason serving tiers batch." },
    { fact: "Sparse representations (CSR) keep one-hot'd high-cardinality features tractable — memory and time scale with non-zeros, not columns; L1's sparsity is also a serve-time latency win." },
    { fact: "Feature engineering amortizes better than model tuning: 2x from features is stable; 2x from tuning is a quarter of compute and vanishes with the next data shift." },
    { fact: "The cheap-levers order before any model change: dedupe/leak audit > class weights/threshold > feature set (point-in-time clean) > capacity > hyperparameter search." },
  ],

  ecosystem: [
    { tool: "scikit-learn", purpose: "The classical-ML standard: consistent fit/predict API, pipelines, model selection.", url: "https://scikit-learn.org/", category: "library" },
    { tool: "XGBoost / LightGBM / CatBoost", purpose: "The gradient-boosting production trio for tabular problems.", url: "https://lightgbm.readthedocs.io/", category: "library" },
    { tool: "statsmodels", purpose: "Statistical rigor: GLMs with inference, tests, time-series models with proper diagnostics.", url: "https://www.statsmodels.org/", category: "library" },
    { tool: "imbalanced-learn", purpose: "Resampling methods that respect fold boundaries.", url: "https://imbalanced-learn.org/", category: "library" },
    { tool: "SHAP", purpose: "Per-sample attribution for model explanations (Shapley values).", url: "https://shap.readthedocs.io/", category: "explain" },
    { tool: "MLflow / W&B", purpose: "Experiment tracking, artifact/version lineage — the experiment reproducibility layer.", url: "https://mlflow.org/", category: "platform" },
    { tool: "Feast", purpose: "Feature store: point-in-time-correct training sets + consistent online serving.", url: "https://docs.feast.org/", category: "platform" },
    { tool: "Evidently", purpose: "Drift and performance monitoring dashboards for deployed models.", url: "https://www.evidentlyai.com/", category: "monitor" },
    { tool: "DVC", purpose: "Data and pipeline versioning — the 'git for datasets' reproducibility layer.", url: "https://dvc.org/", category: "platform" },
  ],

  versionHistory: [
    { version: "Statistical roots", year: 1957, highlight: "Perceptron; bias-variance thinking begins in statistical literature (later formalized).", },
    { version: "Pattern recognition era", year: 1960, highlight: "Foundations laid: VC theory lineage, decision trees (Hunt/ID3 line), bias-variance named (Geman 1992 landmark)." },
    { version: "Statistical learning consolidation", year: 1995, highlight: "SVMs + kernel methods crest; boosting (AdaBoost) published — 'weak learners combined' becomes a field." },
    { version: "Tabular ML era", year: 2001, highlight: "Breiman's Random Forests + 'Statistical Modeling: Two Cultures' — ensembles become the tabular default." },
    { version: "Big-data ML", year: 2010, highlight: "Vowpal Wabbit/SGD scale-out; the bias-variance toolkit meets distributed data." },
    { version: "Boosting industrialization", year: 2014, highlight: "XGBoost (2014) then LightGBM (2016): histogram boosting makes GBMs THE tabular production standard." },
    { version: "Deep learning ascends", year: 2012, highlight: "AlexNet — representation learning automates the feature half of ML; classical theory (regularization, splits, leakage) survives untouched beneath it." },
    { version: "MLOps discipline", year: 2020, highlight: "Feature stores, drift monitoring, model cards, CI for pipelines — evaluation and monitoring become engineering practice." },
    { version: "Foundation-model era", year: 2023, highlight: "TabPFN/tabular deep methods challenge GBMs on small data; classical diagnosis loop still governs everything above them." },
    { version: "Current state", year: 2026, highlight: "GBMs still rule tabular; classical ML fundamentals remain the interview spine — with leakage discipline now the highest-tested practical skill." },
  ],

  interview: [
    { q: "Explain bias-variance trade-off to a product manager.", a: "It's the sniper vs copycat story: bias is a systematic miss — the model is too simple to see the real pattern (like a map that puts every address in the wrong county); variance is overreaction to trivia — the model memorizes this month's quirks and fails next month. You can't minimize both at once: more flexible model → less bias, more variance; more rigid → opposite. We choose the point by measuring both errors on separate data (train vs validation) and adjusting complexity until validation error bottoms. The one-liner they can keep: 'bias = always wrong the same way; variance = differently wrong every time; we tune how flexible the model is.'" , difficulty: "easy" },
    { q: "Your model's offline AUC is 0.93, production is 0.71. Walk me through debugging it.", a: "Ordered by likelihood: (1) TRAINING-SERVING SKEW first — is the SAME artifact scoring? recompute offline on production-logged features and diff (parity test); feature definitions drifting between train and serve is the most common cause. (2) LEAKAGE — audit features for anything computed with future/target information; the 0.93 was fiction. (3) DISTRIBUTION SHIFT — PSI on features between training reference and live traffic; new segments/regions/product changes. (4) LABEL VALIDITY — are production labels actually collected the same way; delayed/noisy labels mislead. (5) POPULATION STABILITY of the threshold — class mix moved, so the operating point is miscalibrated. Then the fix ladder: fix the skew, purge leakage, retrain with current data + monitoring, recalibrate threshold. The meta-point: 'offline vs prod gap' is almost never 'the model got worse' — it's 'the measurement lied.'", difficulty: "medium" },
    { q: "Why does L1 produce sparse weights while L2 doesn't?", a: "Geometry of the constraint region: L1's feasible set is a diamond with corners on axes — the loss's level curves hit a corner, forcing some weights exactly to zero. L2's region is a smooth ball; contact happens anywhere, so weights shrink toward zero proportionally but rarely reach it. Derivative view: L1's gradient is constant ±λ (constant pressure even near zero — pushes through to exactly 0), L2's gradient 2λθ vanishes as θ→0 (pressure fades, so weights asymptote). Bayesian view: L1 = Laplace prior (mass at zero), L2 = Gaussian (mass near, not at, zero). Use L1 when you want feature selection/sparse vectors; L2 for generic capacity control; ElasticNet when correlated features make pure L1 unstable in its picks.", difficulty: "medium" },
    { q: "How do you choose k in k-fold CV, and when is k-fold simply wrong?", a: "k trades bias vs variance of the estimate: larger k → less bias (more training data per fold) but folds are more correlated (variance of the estimate doesn't fall proportionally) and cost grows. k=5-10 is convention: 5 for big data (compute), 10 for small (less bias). Leave-one-out = max bias-reduction, high variance, expensive — mostly for tiny datasets. k-fold is WRONG when samples aren't i.i.d. across folds: temporal data (future in train → use TimeSeriesSplit forward-chaining), grouped/entity data (same user in train and test → GroupKFold), or when tuning (needs nested CV or a held-out test — selection signal leaks into the plain CV estimate). Saying 'when is CV wrong' unprompted is the senior move.", difficulty: "medium" },
    { q: "Precision vs recall — which do you optimize, and how?", a: "It's a business-asymmetry question, not a metrics question: cost(FN) vs cost(FP). FN-expensive domains (cancer screening, fraud, recall-driven safety) → recall-weighted: maximize recall at acceptable precision — lower the threshold, class weights, richer negatives handling. FP-expensive (spam auto-delete, auto-suspending accounts, legal flags) → precision-first: raise the threshold, require corroboration, two-stage models (cheap broad → expensive precise). When both matter and classes are imbalanced, report PR curves (not accuracy), pick the operating point by expected cost: E[cost] = FN_rate×c_FN×N_pos + FP_rate×c_FP×N_neg — and then say 'and I'd put that threshold in config, not code, because the cost ratio changes.'", difficulty: "easy" },
    { q: "What is data leakage? Give three flavors with examples.", a: "Any outside-the-fold information reaching training. Flavors: (1) TARGET-derived features — 'refund_amount' predicting churn: computed from the outcome; the model reads the answer through a side channel. (2) PREPROCESSING leakage — scaler/imputer/feature-selector fit on the full dataset before splitting: test statistics enter training; fix with pipelines (fit per fold). (3) TEMPORAL leakage — random splits on time series: train sees the future; use forward-chaining splits and point-in-time features. Honorable mentions: entity leakage (same user/device in train+test → GroupKFold), duplicate rows across splits, and selection leakage (tuning on test). Detection: too-good-to-be-true offline numbers, feature importances dominated by something suspiciously informative, and the audit question — 'could this exact feature value be computed at decision time, from past data only?'", difficulty: "medium" },
    { q: "How do you handle a 0.5% positive-class problem?", a: "First: establish baselines — null model is 99.5% accurate, so accuracy is banned from the conversation. Metrics: PR curve / average precision (ROC flatters with imbalance since FPs hide in the huge negative class), report precision/recall at the chosen operating threshold. Training: class weights (balanced) or focal-style losses; SMOTE/undersampling ONLY on training folds — validation must keep the natural mix or your PR curve is fiction. Calibration: mandatory if downstream multiplies probabilities (rare-class probabilities are systematically overconfident). Threshold: tuned to FP/FN cost, in config. And the data question senior candidates ask: is 0.5% = 5k positives in 1M rows (enough) or 50 positives in 10k (instance problem — negative sampling or different formulation)?", difficulty: "medium" },
    { q: "Why does deep learning need so much data, and what do you do with 500 rows?", a: "Capacity argument: deep nets have millions of parameters — high-variance learners that need data volume to pin them; classical low-capacity models (linear, shallow trees) reach their bias floor early, so small data favors them. With 500 rows: linear/logistic with strong regularization; small GBMs with heavy constraints; feature engineering beats architecture; k-fold (nested) for selection; and domain knowledge encoded as features is the real capacity you have. Also consider: pretrained/foundation models + light fine-tuning (transfer learning) — 500 rows can suffice when the model starts near the answer; TabPFN-style priors for tabular small-data are the 2023+ research answer. Never start with a big network: with 500 rows you'll have a beautiful 0.99 training AUC and a useless model.", difficulty: "easy" },
    { q: "A stakeholder demands 'the model's top 3 most important features' for a decision. What do you do?", a: "Push back with precision: 'importance' ≠ causation — the model reports association within its training data; acting on X assumes causal structure the model never established. Then deliver the honest version: permutation importances (impurity-based ones are biased toward high-cardinality features) on held-out data, with stability across seeds; SHAP for per-prediction attribution if they need the story for ONE decision. If the decision is consequential, the right instrument is an experiment (A/B, uplift model) — a day of that beats all feature importances. And check the top features for leakage/proxies first — nothing destroys trust faster than presenting 'account_closed_flag' as the key churn driver.", difficulty: "medium" },
    { q: "Explain gradient descent dynamics: what breaks, what fixes it, and why Adam is the default.", a: "GD iterates θ ← θ − η∇L. Too-large η: oscillation then divergence (loss spikes/NaN); too-small: crawling, stuck on plateaus; saddle points and ill-conditioned curvature stall plain SGD (long narrow valleys need different step sizes per direction). Fixes: momentum (running average smooths noise AND carries through flat regions — escapes saddles), per-parameter adaptation (AdaGrad/RMSProp scale by gradient history), Adam = momentum + RMSNorm scaling — adaptive per-coordinate steps, robust to initialization and scaling, hence the deep-learning default. Also: lr schedules (warmup + cosine/step decay) matter more than optimizer choice in practice; batch size trades gradient-noise vs throughput; the loss's scale determines healthy lr ranges (why loss scaling/normalization exists). Know one more: for convex problems (linear/logistic), plain GD/SGD converges cleanly — the drama is mostly in non-convex deep nets.", difficulty: "hard" },
    { q: "When would you retrain a model in production, and what does 'retrain' properly include?", a: "Triggers, in honesty order: (1) performance floor breach on outcome-based metrics (needs delayed labels — schedule the join); (2) input drift alarms (PSI > 0.2-0.25) — regime changed, performance will follow; (3) scheduled cadence as cheap insurance; (4) upstream changes (feature store schema, new segment of traffic). Proper retrain = the full pipeline, not a nudge: fresh point-in-time training data, preprocessing re-fit, hyperparameters re-validated (small search, not frozen), re-CALIBRATION, evaluation against the CURRENT champion (champion-challenger, never 'the old score'), then staged rollout with monitoring. The failure mode to name: teams that 'retrain' by refitting weights on old features and skip calibration/threshold validation — the drift is now hidden inside a well-scoring artifact.", difficulty: "medium" },
    { q: "You have 100 features and only 2,000 rows. What's your approach?", a: "The curse-of-dimensionality regime: variance explodes relative to data, and anything you fit overfits by default. Approach: (1) CLEAN FIRST — leakage audit, constant/duplicate-feature purge; often 30% of columns are redundant. (2) UNIVARIATE screens + domain priors for feature selection — mutual information, simple correlation with target, and above all domain knowledge (which features SHOULD matter); L1/elastic as the model-side selector. (3) MODELS: regularized logistic (ridge/elastic) or SHALLOW GBM (depth 2-3, strong min-child constraints); never deep nets; linear models with strong priors shine exactly here. (4) VALIDATION: nested k-fold (selection must live inside folds at this data size) — plain CV at n=2000 with 100 features gives optimistically biased estimates. (5) Feature engineering: fewer, stronger, domain-informed features beat 100 raw ones — dimensionality reduction PCA when features are collinear noise, not when they carry signal. The senior tell: say 'curse of dimensionality' and immediately quantify it (rows-per-feature), not just name it.", difficulty: "hard" },
    { q: "Why do ensembles work, and bagging vs boosting?", a: "Ensembles fix different error structures. Bagging (Random Forest): averages MANY high-variance learners fit on bootstrap samples + random feature subsets — averaging cancels uncorrelated errors, variance drops ~1/B while bias stays; the recipe needs an UNSTABLE learner (deep trees) precisely because stability means nothing to average away. Boosting (GBM): fits weak learners SEQUENTIALLY to current residuals — each round attacks what's still wrong, so bias drops with rounds while variance is controlled by shrinkage (learning rate), depth, and subsampling. Rule of thumb: bagging = parallel + variance surgery, boosting = sequential + bias surgery; boosting usually wins tabular accuracy, bagging is more foolproof (less to tune, robust to noise). Stacking learns the combiner — needs held-out predictions (nested/OOF) or it's leakage again. One-liner: 'bagging trusts many opinions to cancel noise; boosting trusts a sequence of corrections to chase signal.'", difficulty: "hard" },
    { q: "What's the difference between discriminative and generative models, and when does it matter?", a: "Discriminative: model P(y|x) directly — the decision boundary, no claim about how x is generated (logistic, SVMs, GBMs, standard neural classifiers). Generative: model the joint P(x,y) (or P(x|y) plus P(y)) and derive the posterior via Bayes (naive Bayes, GMMs, VAEs, diffusion, LLMs' next-token objective is generative). Trade-offs: discriminative usually wins classification accuracy with the same data (less modeling burden — no wasted effort explaining x's detail irrelevant to y); generative handles missing inputs, supports generation/sampling, gives likelihoods (anomaly detection via P(x)), and data augmentation/class-priors adjustment by rescaling P(y). It matters in interviews because the LLM era inverted the default: text generation made generative modeling the mainstream; the discriminative-vs-generative framing is how you place them correctly in the classical taxonomy.", difficulty: "medium" },
    {
      q: "Explain the difference between L1 and L2 regularization through the optimization lens — not just sparsity.",
      a: "Beyond 'L1 zeroes, L2 shrinks': the gradient GEOMETRY does it. L1's gradient is CONSTANT-magnitude (±λ) all the way to zero — the pressure never fades: small weights are pushed THROUGH zero (the corner-crossing) — sparsity as a dynamics consequence. L2's gradient is PROPORTIONAL to the weight (2λw): near zero the pressure fades asymptotically — weights shrink toward but never cross. The optimization-landscape story: L2 = adding λ‖w‖² to the loss = a quadratic bowl (conditioning effects: it stabilizes training (the largest-eigenvalue damping — the original L2-as-optimization-stabilizer role in deep learning: 'weight decay makes training converge' beyond the generalization story); L1 = the diamond constraint — the level surfaces of the data-loss meet it at corners (the KKT-corner argument: the optimum ON an axis when the gradient's magnitude < λ). The modern-practice notes: AdamW's DECOUPLED weight decay (decay applied to the parameter directly, not through the adaptive gradient — the L2-through-Adam interplay that made plain-L2-in-Adam nearly useless: the adaptive scaling cancelled it; the 2017 decoupling fix). Interview close: 'constant vs proportional gradient pressure — L1 pushes through zero, L2 asymptotes; and in adaptive optimizers, use decoupled decay (AdamW), not naive L2 in the loss.'",
      difficulty: "medium",
    },
    {
      q: "Why does batch normalization help training — the honest multi-theory answer?",
      a: "BN normalizes per-feature activations per batch (the standardized statistics + the learnable γ/β rescale: the 're-centering freedom' — the network can undo the normalization if it helps). The claimed mechanisms (the honest multi-theory): (1) the INTERNAL-COVARIATE-SHIFT story (the original paper's claim: stabilizing input distributions to layers) — largely DISCREDITED as the main mechanism (follow-ups showed the benefit persists even when shift isn't reduced); (2) the SMOOTHING-THE-LANDSCAPE story (the better-supported one: BN makes the loss surface's gradients better-conditioned (larger effective learning rates tolerable: the '10x-lr stability' observation — the reparameterization argument: the optimization landscape geometry improves); (3) the REGULARIZATION side-effect (the batch-statistics noise: the mini-batch as noise-injection — the 'why bigger batches need more regularization' interplay). The practical truths: (1) the train/eval asymmetry (running averages at eval: the train-mode-vs-eval-mode bug family — the #1 BN bug: calling model.eval() missing); (2) BN + small batches = the noisy-statistics instability (the batch-size floor: why BatchNorm fails at batch 2 — the GroupNorm/LayerNorm alternatives for the small/variable-batch world (and the transformer-era answer: LayerNorm/RMSNorm won — the sequence-model norm story); (3) BN's interaction with transfer (the fine-tuning-with-frozen-BN pattern: the small-data discipline). Interview close: 'landscape-conditioning + noise-regularization (not the original shift story), the train/eval-statistics asymmetry as the bug family, and the small-batch world uses Group/LayerNorm.'",
      difficulty: "hard",
    },
    {
      q: "How do you detect and handle concept drift vs data drift?",
      a: "Definitions precisely: DATA drift = the input distribution changes (P(X) moves — the world changed: new demographics, new products, seasonality); CONCEPT drift = the input→output relationship changes (P(Y|X) moves — the same features now mean something else: the fraud-pattern evolving so the same transaction profile flips from benign to fraudulent). Detection: data drift = input-side monitoring (PSI/KL per feature against the training reference + the multivariate view (the covariance/dependence structure: two features individually stable but their RELATIONSHIP moved — the whole-covariate-shift tests)); concept drift = outcome-side (the only direct evidence: the label-arrives-later problem (labels lag days-weeks: the matured-cohort metrics — the 'wait for the horizon' discipline) + the indirect proxies: prediction-confidence distribution shifts (the model getting systematically less confident = its P(Y|X) failing), residual/performance drift on the proxy-outcomes (the delayed-label imputation tier), and the disagreement-rate between the model and a fresh/challenger model on the SAME inputs (the champion-challenger as a drift-detector: the 'they disagree more than they used to' signal — elegant when labels are truly unavailable). Handling: data drift → retrain (the world moved; fresh data helps by definition) + investigate WHICH features moved (the root cause: a new sensor, an upstream schema change — retraining on a broken feature pipeline just learns the bug); concept drift → retrain with RECENT-weighted data (the sample-weighting decay: the recency-rebalance) + feature-set reconsideration (which relationships moved — the drift-localized features to engineer anew) + the shorter retrain cadence (concepts that drift need the schedule the drift-rate implies). Interview close: 'inputs moved vs meanings moved; PSI for the first, matured-labels + challenger-disagreement for the second; retrain fixes data-drift, and concept-drift needs recency-weighted retraining plus a drift-rate-matched cadence.'",
      difficulty: "hard",
    },
    {
      q: "What's the right way to handle class imbalance beyond 'use SMOTE'?",
      a: "The ladder by sophistication: (1) EVALUATION first (the pre-req: PR curves / AP, never accuracy — the baseline check: 'what does the trivial model score' — the 1%-positive world where 99% accuracy is the NULL); (2) threshold + cost (the business-asymmetry framing: tune the threshold on FP/FN costs (the expected-cost minimization — often THE fix and always the cheapest); never accept 0.5-as-the-threshold default); (3) class weights (the loss-side reweighting: the balanced class_weight='balanced' or the focal-loss family — the simplest effective lever: no synthetic data to defend, no resampling artifacts); (4) resampling (undersample the majority (the cheap side: usually fine — you rarely need all 500k negatives for a 5k-positive problem: the 'how many negatives do you actually need' audit), oversample the minority (the duplication-with-jitter risks), SMOTE (the interpolated synthetics — useful for tabular low-dim, questionable for high-dim/sparse/embedded features (the between-points of a manifold aren't valid examples) — and ONLY on the training folds (the resampled validation = the fiction PR curve)); (5) the two-stage/cascade architecture (the 'cheap filter + expensive verifier': the first stage wide-recall at speed, the second precision at cost — the imbalanced-world's production pattern (fraud's tiered review: model + human-on-the-flagged); (6) the data question senior candidates ask: is 1% positives = 10k absolute (enough to learn from — many 'imbalance problems' are actually instance-count problems) or 50 absolute (GO GET MORE DATA — every algorithmic trick is noise-fitting theater); and the anomaly-detection reformulation (the extreme case: one-class/PU-learning framing when labels are that scarce). Interview close: 'fix the metric, then the threshold, then the weights, then the architecture — and ask the absolute-positives question before reaching for any synthesis.'",
      difficulty: "medium",
    },
    {
      q: "Explain what a learning-rate schedule does and pick one for me.",
      a: "The LR's role in the loss landscape: too high = bouncing/divergence; too low = crawling + local traps; the SCHEDULE = starting high (the fast progress + basin-hopping phase) and annealing (the settling/refinement phase — the 'explore-then-converge' structure every effective schedule encodes). The canonical options with honest guidance: (1) cosine annealing (the smooth decay to ~0 (the warmup+cosine default of the transformer era: the 'why it won' — the no-knob-theory simplicity: one duration, no plateau hyperparameter); (2) step decay (the 10x-drop at epochs (the ResNet-era classic: the plateau-visible-in-loss + drop discipline — still fine for vision fine-tunes with the known epochs); (3) warmup (the early-phase ramp: the transformer-necessary (the adaptive-optimizer's early instability: the first steps' variance — the 5%-of-steps linear ramp); (4) the one-cycle (the up-then-down + the momentum-anti-phase (fastai's favorite: the 'super-convergence' story); (5) the reduce-on-plateau (the reactive schedule (the 'the loss stopped moving → halve' rule: the no-knowledge fallback for unknown-duration trainings). The interactions people miss: warmup×optimizer (Adam-family needs it more than SGD), the schedule×batch-size coupling (the LARS/LAMB scaling lore: bigger batch → bigger LR), and the fine-tuning case (the DISCRIMINATIVE LR + the tiny-LR regime (the 10x-lower-than-pretraining discipline: the 'fine-tune at 1e-5-5e-5, patience on the early stop'). My pick (the actual answer requested): pretraining-style → warmup + cosine; fine-tuning a pretrained model → low constant with early stopping, or discriminative; unknown-duration/production-job → warmup + cosine-to-decay + early-stop as the safety net. Interview close: 'high-then-annealed is the invariant; cosine+warmup is the modern default; fine-tuning is a different regime (10x lower, early-stopped).'",
      difficulty: "medium",
    },
  ],

  comparisons: [
    { vs: "Classical ML vs deep learning", whenThis: "Tabular/small-data: GBMs+regularization win on quality, train cost, and interpretability diagnostics; the diagnosis loop is the toolkit.", whenThat: "Perceptual/unstructured data (images/audio/text) at scale: representation learning from raw inputs dominates — feature engineering automated by depth. The split is data TYPE, not fashion." },
    { vs: "Bagging vs boosting", whenThis: "Variance disease: unstable learner + averaging; parallel, robust, few knobs — the foolproof ensemble.", whenThat: "Bias disease: sequential residual-fitting + shrinkage control; usually higher tabular accuracy, more tuning surface (depth, lr, rounds)." },
    { vs: "L1 vs L2 regularization", whenThis: "Sparsity: feature selection, compressible deployment vectors; Laplace prior; corners force exact zeros.", whenThat: "Smooth capacity control: keep all features with shared shrinkage; Gaussian prior; the stable default when no selection is needed." },
    { vs: "Accuracy vs PR-AUC under imbalance", whenThis: "Balanced classes and equal error costs: accuracy is interpretable and honest.", whenThat: "Rare positives: accuracy is majority-class theater; PR-AUC and thresholded P/R reflect what deployment experiences. ROC's FP axis hides in the negative ocean — PR exposes it." },
    { vs: "Retrain vs recalibrate", whenThis: "Inputs/drift or performance fell: new parameters from fresh point-in-time data — a full pipeline re-fit.", whenThat: "Class mix or costs shifted but the ranking is still good: refit only the probability mapping (Platt/isotonic) + threshold — minutes not days, and often all the business actually needed." },
  ],
};

export default sheet;
