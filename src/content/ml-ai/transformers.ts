import type { CheatSheet } from "@/lib/types";

const sheet: CheatSheet = {
  slug: "transformers",
  name: "Transformers",
  category: "ml-ai",
  tier: "ml",
  tags: ["attention", "self-attention", "positional-encoding", "llm", "kv-cache", "scaling", "flash-attention"],
  tagline: "The architecture that ate machine learning — self-attention, the tensor shapes behind every 'Attention Is All You Need' diagram, and the systems tricks that make it scale.",
  year: 2017,
  lastUpdated: "2026-12",
  readingTime: 35,
  author: "Vaswani et al. (Google) + the field since",

  tldr: [
    "A transformer is a stack of blocks where every token attends to every other token and mixes information by content-similarity — no recurrence, no convolution: the only interaction mechanism is attention.",
    "The interview canon: QKV mechanics and WHY they exist (content-addressed lookup), positional information injected because attention itself is order-blind, multi-head = parallel different subspace, and the parameter/anatomy math (where the billions live: embed → attention → FFN ~4x).",
    "The systems half that senior roles probe: KV-cache and why decode is memory-bandwidth bound, FlashAttention's IO-awareness, why FFN is token-mixing-free and thus trivially parallel, MoE sparsifying exactly that layer.",
    "Reach for transformers when data is a set-with-structure (text, code, tokens of anything); they displaced RNNs/CNNs for sequences because parallel training beats recurrence, and attention's O(n²) cost is the price they pay — context-length engineering is the bill.",
  ],

  mentalModel: {
    title: "A differentiable key-value store over the sequence",
    body: "Self-attention turns each token's query against every token's key, gets similarity weights, and returns a blend of values — a soft, differentiable hash-lookup where the 'address' is learned content. The whole architecture is this op plus two wrappers: FFN gives each token a private per-position computation ('thinking' about what it retrieved), and residual+norm keep a stable gradient path so 100-block stacks train. Everything downstream — heads (subspace parallelism), causal masking (autoregression), KV-cache (memoizing the lookup table), RoPE (rotary coordinates for positions) — is this one metaphor elaborated. When you can compute the shapes on a whiteboard and say which op owns which memory traffic, you understand transformers.",
  },

  constructs: [
    { syntax: "Scaled dot-product attention", behavior: "softmax(QKᵀ/√d)·V — every query attends to every key; output is a similarity-weighted average of values.", when: "The atom of the field. Know the √d scaling (variance normalization: dot of d-dim vectors grows with d, softmax saturates otherwise) — the most-asked 'why' in transformer interviews." },
    { syntax: "Multi-head attention", behavior: "Split d_model into h heads of d_k = d/h; each head runs full QKV attention in its subspace, outputs concatenated and projected.", when: "Why: different heads learn different relations (syntax/position/coreference) simultaneously in parallel — capacity without sequential cost. The projection W^O re-mixes them." },
    { syntax: "Causal masking", behavior: "Add −∞ to attention scores for future positions before softmax — each token sees only the past + itself.", when: "Decoder LMs. Also the mechanism that makes parallel training of a sequential task possible (all positions computed in one pass, each with its own history)." },
    { syntax: "Positional information (RoPE/APE)", behavior: "Attention is permutation-invariant — position must be injected: learned absolute embeddings (original), or RoPE rotating Q/K by position-dependent angles (relative, extrapolates better).", when: "The 'why are there positions at all' question. RoPE (and its length-extension variants) is the modern default; explain the 2-D rotation intuition: relative distance = angle difference in the dot product." },
    { syntax: "FFN block (the 4x MLP)", behavior: "Position-wise: d_model → 4·d_model → d_model with nonlinearity — each token transformed independently, no cross-token mixing.", when: "Where most parameters live (~2/3) and most per-token 'knowledge' is stored (key-value memory view of FFN). Also the layer MoE replaces with routed experts." },
    { syntax: "Residual stream + LayerNorm/RMSNorm", behavior: "Additive residuals ('x + sublayer(LN(x))' or pre-LN 'x + sublayer(LN(x))') — the gradient highway; norm stabilizes magnitudes.", when: "Why 100+ layer stacks train at all. Pre-LN (modern) trains deeper without warmup tricks; RMSNorm dropped the mean-centering and is the 2020s default. Say: the residual stream is the model's working memory that blocks read and write." },
    { syntax: "KV-cache", behavior: "Decode step's new token only adds one K/V row; past rows are cached — attention becomes the new query against the table.", when: "The inference-cost story: memory-bound decode (reading cache per token), which is why cache-aware serving (PagedAttention, prefix sharing) and MQA/GQA exist." },
    { syntax: "MHA → MQA/GQA", behavior: "Shrink the KV cache: grouped-query attention shares K/V heads across Q heads (e.g. 8 Q heads : 2 KV heads); MQA is the extreme (1 KV head).", when: "The deployable-LLM trick: cache shrinks 4-8x with negligible quality loss — why it's standard in every serving-oriented model since 2023 (Llama-2-70B onward)." },
    { syntax: "FlashAttention", behavior: "IO-aware exact attention: tiled computation in SRAM, never materializing the n×n matrix in HBM — same math, O(n) memory reads, 2-4x faster.", when: "The systems answer for 'how do you scale to long context': compute is no longer the bottleneck — memory traffic is. Also enabled the practical long-context era." },
    { syntax: "Mixture-of-Experts (MoE)", behavior: "FFN replaced by E experts + a router: each token activates top-k (often 2) experts — parameters grow, FLOPs stay flat.", when: "The decoupling of capacity from compute: DeepSeek/Mixtral-class models' economics. Know the costs: load-balancing auxiliary loss, expert-parallel communication, memory (all experts resident)." },
    { syntax: "Cross-attention (enc-dec)", behavior: "Decoder queries attend over ENCODER outputs — Q from target, K/V from source.", when: "Translation-style seq2seq; the same op as self-attention with different key/value provenance. Also the classic injection point for external memory/retrieval." },
    { syntax: "Sampling head + logit processing", behavior: "Final linear to vocab + softmax; temperature scaling, top-p truncation applied here.", when: "The cheap-but-often-botched layer: repetition penalty dangers, why temp-0 isn't bit-deterministic across serving stacks." },
    { syntax: "Scaling laws (Chinchilla)", behavior: "Loss ~ N^α D^β — compute-optimal training balances model size N and tokens D (~20 tokens/param); inference-optimal training pushes far beyond it.", when: "The economics layer interviewers love: why the field trains small models on way-more tokens now (inference cost dominates over the model's life), and what 'compute-optimal' actually traded." },
  ],

  patterns: [
    {
      lang: "python",
      caption: "Attention from scratch — the 20 lines you must be able to write cold",
      code: `import torch, torch.nn.functional as F

def attention(Q, K, V, mask=None):        # (b, h, n, d_k)
    scores = Q @ K.transpose(-2, -1) / Q.size(-1) ** 0.5   # (b,h,n,n)
    if mask is not None:
        scores = scores.masked_fill(mask == 0, float("-inf"))
    A = F.softmax(scores, dim=-1)          # rows sum to 1 over keys
    return A @ V                           # (b,h,n,d_k) — blend of values

class Head(torch.nn.Module):
    def __init__(self, d_model, d_k):
        super().__init__()
        self.qkv = torch.nn.Linear(d_model, 3 * d_k, bias=False)
        self.d_k = d_k

    def forward(self, x):                  # x: (b, n, d_model)
        q, k, v = self.qkv(x).chunk(3, -1)
        return attention(q, k, v)          # (b, n, d_k)

# Narrate the shapes while writing: (n,d)@(d,n) → (n,n) — the n² matrix
# that IS the context cost; softmax rows = 'how much of my output is
# each token'; final (n,n)@(n,d) = weighted average of value vectors.
# The Q/K separation is the learned 'relevance' — plain dot products of
# x with itself would bind content to output directly with no query
// semantics for asymmetric relations.`,
    },
    {
      lang: "python",
      caption: "Multi-head + the full block, pre-LN (the modern skeleton)",
      code: `class MultiHead(torch.nn.Module):
    def __init__(self, d_model=512, n_heads=8):
        super().__init__()
        self.h = n_heads
        self.d_k = d_model // n_heads
        self.qkv = torch.nn.Linear(d_model, 3 * d_model, bias=False)
        self.proj = torch.nn.Linear(d_model, d_model)

    def forward(self, x):                          # (b, n, d)
        b, n, d = x.shape
        q, k, v = self.qkv(x).chunk(3, -1)
        # (b,n,d) → (b,h,n,d_k) — h independent subspaces
        q, k, v = (t.view(b, n, self.h, self.d_k).transpose(1, 2)
                    for t in (q, k, v))
        out = attention(q, k, v)
        return self.proj(out.transpose(1, 2).reshape(b, n, d))

class Block(torch.nn.Module):
    def __init__(self, d_model, n_heads, d_ff=4 * d_model):
        super().__init__()
        self.n1 = torch.nn.RMSNorm(d_model)        # pre-LN
        self.attn = MultiHead(d_model, n_heads)
        self.n2 = torch.nn.RMSNorm(d_model)
        self.ff = torch.nn.Sequential(
            torch.nn.Linear(d_model, d_ff), torch.nn.GELU(),
            torch.nn.Linear(d_ff, d_model))

    def forward(self, x):
        x = x + self.attn(self.n1(x))              # residual write
        return x + self.ff(self.n2(x))

# The vocabulary of the pattern: heads are a RESHAPE (d → h×d_k), not
// h separate weight matrices — same FLOPs as one big head but with
// parallel specialized subspaces; proj W^O mixes them back. Pre-LN
// keeps residuals clean (x + f(norm(x)) — the highway never passes
// through a norm), which is why deep stacks train stably.`,
    },
    {
      lang: "python",
      caption: "The KV-cache decode loop — where serving cost actually lives",
      code: `class CachedLM(torch.nn.Module):
    @torch.inference_mode()
    def generate(self, tok0, n_new=20):
        # PREFILL: process the whole prompt at once
        x = self.embed(tok0)
        x, kvs = self.blocks(x, cache=None)        # fill cache: (b,n,d)
        out = []
        for _ in range(n_new):
            logits = self.head(x[:, -1:])
            nxt = sample(logits, temp=0.0)          # greedy here
            out.append(nxt)
            # DECODE: one token per step against the FULL cache
            x, kvs = self.blocks(self.embed(nxt), cache=kvs)
        return torch.stack(out, 1)

# The cost structure to narrate: prefill is COMPUTE-bound (n tokens
// in parallel); decode is MEMORY-bound (each step reads the entire KV
// cache — gigabytes at long context — to produce ONE token). That
// single fact explains: why TTFT ≈ prefill, why decode throughput
// scales with cache size, why PagedAttention/KV-quantization/
// GQA/MQA exist, and why batching helps decode so much (amortize
// cache reads across sequences).`,
    },
    {
      lang: "python",
      caption: "RoPE intuition — positions as rotations",
      code: `import torch

def rope(x: torch.Tensor, pos: torch.Tensor) -> torch.Tensor:
    # x: (b, n, d); rotate each PAIR of dims by angle θ_i·pos
    d = x.size(-1)
    inv_freq = 1.0 / (10000 ** (torch.arange(0, d, 2) / d))
    ang = pos[:, None] * inv_freq                 # (n, d/2)
    cos, sin = ang.cos(), ang.sin()
    x1, x2 = x[..., 0::2], x[..., 1::2]            # even/odd pairs
    out = x.clone()
    out[..., 0::2] = x1 * cos - x2 * sin
    out[..., 1::2] = x1 * sin + x2 * cos
    return out

# Why rotation encodes position: q·k under the SAME rotation by
// angles a, b gives a dot depending only on (a - b) — the RELATIVE
// distance — the trig identity cos(θ(a-b)). So positions enter the
// attention score exactly as relative offsets, no learned table.
// Long-context tricks (NTK/YaRN scaling) change the rotation rates
// so bigger distances stay representable — the whole rope-θ space
// of 'context extension' papers is just re-parameterizing these angles.`,
    },
    {
      lang: "python",
      caption: "The parameter census — where the billions actually live",
      code: `d = 4096; L = 32; V = 32000; d_ff = 4 * d

attn_per_block = 4 * d * d        # W_q, W_k, W_v, W_o
ffn_per_block   = 2 * d * d_ff    # two FFN linears = 8 d²
per_block      = 12 * d * d       # = 12 d²

total  = L * per_block            # blocks
total += V * d                    # embedding (tied head assumed)
print(f"~{total/1e9:.1f}B params — blocks {L*per_block/1e9:.1f}B, "
      f"embed {V*d/1e9:.2f}B")

# The talking points this unlocks: FFN is 2/3 of parameters (8d² of
// 12d²) — which is why MoE targets FFN, why pruning/compression hits
// FFN first, and why 'inference-optimal' models shrink d_ff. The
// attention proper is 4d² per block (the O(n²) memory people quote is
// ACTIVATION, not parameters). Embedding is huge in vocab terms but
// typically weight-tied with the output head (V×d counted once).`,
    },
  ],

  pitfalls: [
    { title: "Forgetting the √d (or why it's there)", symptom: "Whiteboard attention written without scaling; when asked why the paper divides by √d, the answer 'for stability' without the mechanism.", fix: "Dot products of d_k-dim vectors have variance ~d_k (sum of d products of unit-variance terms) — raw scores grow with dimension, softmax saturates into near-one-hot, gradients vanish. Dividing by √d restores unit variance. One sentence: 'scores scale with dimensionality; softmax saturates; gradient dies — √d normalizes it back.'" },
    { title: "Saying 'attention weights = explanation'", symptom: "Attention maps presented as evidence the model used X (feature importance claims); follow-up 'is attention faithful?' exposes the gap.", fix: "Attention is ONE of several sufficient-but-not-necessary signals (ablation literature: models can use attention for 'junk' — the 'attention is not explanation' line of work). If asked to explain a prediction: use attribution methods (integrated gradients) or interventions (activation patching), not the attention map alone. Say 'necessary? no; informative? sometimes.'" },
    { title: "O(n²) hand-waved as 'why we can't do long context'", symptom: "'Attention is quadratic' stated as a wall — but production systems routinely run 128k+; the interviewer asks 'how?' and there's no answer.", fix: "The wall is memory-traffic, not FLOPs: FlashAttention computes exact attention in O(n) HBM reads by tiling; the KV cache (not the n² compute) is what caps decode; and approximation (sliding window, sparse/linear attention) trades quality for sub-quadratic. The stack: exact-but-IO-aware first, approximate second, cache engineering third." },
    { title: "Confusing MHA/Q/K/V axis with heads axis when debugging shapes", symptom: "Reshape (b,n,d)→(b,h,n,d_k) done in the wrong order — model 'trains' on tiny data then silently scrambles positions; hard-to-find bug.", fix: "The canonical two-step: view (b,n,h,d_k) THEN transpose(1,2) → (b,h,n,d_k). Assert shapes at every step in scratch code; when re-merging, reverse exactly (transpose back, then reshape). This is the single most common from-scratch bug — write the shapes as comments next to each line." },
    { title: "Post-LN in a deep stack (or why your from-scratch model won't converge)", symptom: "The 2017 paper's exact block (LN after sublayer) reproduced for 24+ layers; training diverges without the original warmup/lr tricks.", fix: "Pre-LN ('x + f(LN(x))'): residual path is norm-free → gradients flow; trains deep without warmup gymnastics — the reason every modern model is pre-LN + RMSNorm. The original paper's post-LN needed a specific warmup schedule; know the history, build the modern form." },
    { title: "KV-cache dismissed as 'an optimization'", symptom: "Serving-cost model treats every generated token as a full forward pass; capacity planning off by an order of magnitude.", fix: "The cache is the system: decode reads the ENTIRE cache per token → memory-bandwidth bound; batch/queue management (PagedAttention), GQA shrinking the cache, quantizing K/V to int8/fp8 — these are capacity decisions, not micro-opts. 'How many concurrent users per GPU' is answered by cache-size arithmetic." },
    { title: "Treating temperature/top-p as correctness knobs", symptom: "'Temp 0 guarantees deterministic output' asserted in a design doc; or a repetition penalty 'fix' for a model looping — degrades coherence for no diagnostic value.", fix: "Temp 0 = argmax over logits: still not bit-reproducible across serving stacks (batching, MoE routing, fp nondeterminism). Loops are a data/training symptom (or context saturation); fix with better stopping, logit bias on repeats, or context pruning — the sampling layer is last in the debugging order, not first." },
    { title: "Scaling-law misquotes", symptom: "'Chinchilla says 20 tokens per param' applied to serving economics — conclusion: train tiny models forever; ignores the post-2022 inference-optimal regime.", fix: "20:1 is compute-optimal for a FIXED loss target with training compute counted once; deployed models' cost is dominated by years of inference → Llama-3-class training (150+ tokens/param) is 'overtrained' deliberately: same quality, smaller N, cheaper forever after. State the regime you're optimizing before quoting the law." },
  ],

  quickReference: [
    { fact: "Attention: softmax(QKᵀ/√d_k)V — rows are distributions over keys; output = content-addressed blend of values; √d_k keeps softmax out of saturation (variance normalization)." },
    { fact: "Per-block parameter census (MHA + FFN): attention 4d², FFN 2·d·d_ff = 8d² (d_ff=4d) → 12d² per block; FFN is ~2/3 of a dense transformer's parameters — hence MoE's target." },
    { fact: "Heads: h heads of d_k=d/h each — parameters/FLOPs identical to one big head; the split buys parallel specialized subspaces (syntactic/positional/semantic relations)." },
    { fact: "Attention's order-blindness: permutation-equivariant without positional info — inject positions via embeddings (APE) or rotations (RoPE); RoPE makes relative offset = angle difference in the score, and is the base of context-extension tricks (NTK/YaRN)." },
    { fact: "Causal mask = −∞ pre-softmax on future positions; enables parallel training of a sequential objective (each position predicts its own next token with only the past visible)." },
    { fact: "Prefill vs decode: prefill processes n prompt tokens in one parallel pass (compute-bound, sets TTFT); decode produces one token per pass (memory-bound — reads the whole KV cache each step)." },
    { fact: "KV-cache size = 2 · layers · heads · d_head · seq · bytes · batch — GQA/MQA shrinks the KV head count 4-8x; fp8 KV halves bytes; PagedAttention manages fragmentation (the vLLM contribution)." },
    { fact: "FlashAttention: mathematically exact, IO-aware tiling — never materializes n×n in HBM; ~2-4x attention speedup and the enabler of practical long-context (compute wasn't the wall; memory traffic was)." },
    { fact: "MoE: router picks top-k (k≈2) of E experts per TOKEN; params scale with E, FLOPs with k — capacity/compute decoupling at the price of load-balance losses + expert-parallel comms + all-experts-resident memory." },
    { fact: "Pre-LN vs post-LN: pre-LN ('x + f(LN x)') keeps the residual path norm-free → stable deep training without the 2017 warmup; RMSNorm (no mean-centering, no bias) is the modern norm." },
    { fact: "Chinchilla: compute-optimal ≈ 20 tokens/param for training-compute-only budgets; inference-dominated deployments deliberately 'overtrain' (Llama-3-class: 15T tokens on 8-70B — several× Chinchilla)." },
    { fact: "Cross- vs self-attention: same op; K/V provenance differs (source sequence vs self) — seq2seq decoders and retrieval-injection points both hang machinery here." },
    { fact: "Attention cost precision: O(n²) is ACTIVATION/attention-matrix memory and score FLOPs — parameters are O(1) in sequence length; the practical long-context walls are the KV cache and attention-matrix memory, both attacked by FlashAttention/GQA/quantized-KV." },
  ],

  goDeeper: [
    { title: "Attention Is All You Need (2017)", url: "https://arxiv.org/abs/1706.03762", note: "The source paper — read it once properly; the architecture section is the interview canon verbatim." },
    { title: "The Illustrated Transformer (Jay Alammar)", url: "https://jalammar.github.io/illustrated-transformer/", note: "The canonical visual companion — the diagrams you'll draw on whiteboards." },
    { title: "The Annotated Transformer (Harvard)", url: "https://nlp.seas.harvard.edu/annotated-transformer/", note: "Line-by-line working implementation — the bridge from paper to runnable code." },
    { title: "Karpathy — Let's build GPT (video)", url: "https://karpathy.ai/zero-to-hero.html", note: "Typing the whole model from scratch with shapes narrated — the fastest path to writing it cold in interviews." },
    { title: "FlashAttention (Dao et al.)", url: "https://arxiv.org/abs/2205.14135", note: "The IO-aware exact-attention paper that set the systems agenda: tiling, O(n) HBM reads." },
    { title: "RoFormer / RoPE", url: "https://arxiv.org/abs/2104.09864", note: "Rotary position embeddings — the 'positions as rotations' mechanism most modern LLMs use." },
    { title: "Chinchilla (Hoffmann et al.)", url: "https://arxiv.org/abs/2203.15556", note: "Compute-optimal scaling laws — the 20 tokens/param result and the reasoning around it." },
    { title: "Mixtral / Switch / DeepSeek MoE papers", url: "https://arxiv.org/abs/2401.04088", note: "The sparse-FFN lineage: routing, load balancing, capacity-vs-compute economics." },
    { title: "nanoGPT (Karpathy)", url: "https://github.com/karpathy/nanoGPT", note: "The minimal training repo — read the whole thing in an hour; it's the distilled skeleton." },
  ],

  dataTypes: {
    primitives: [
      { syntax: "Token embedding row (d-dim)", behavior: "The input unit: token id → dense vector via embedding matrix (V×d) — the lookup that converts discrete symbols to geometry.", when: "The start of every forward pass; weight-tied with the output head in most models (V×d counted once)." },
      { syntax: "Attention score matrix (n×n)", behavior: "Per head: softmaxed similarities between every query/key pair — the O(n²) activation, the 'who looks at whom' table.", when: "The memory/compute cost center of training; causal-masked in decoders; the thing FlashAttention refuses to materialize." },
      { syntax: "Residual stream (b×n×d tensor)", behavior: "The running per-token state that each block READS (via attention) and WRITES (via residual add) — the model's shared working memory.", when: "The interpretability frame ('what's in the stream at layer L'); the reason residual+pre-LN matters; KV-cache is this stream's per-layer projection, memoized." },
      { syntax: "KV cache entry (per layer, per head)", behavior: "Stored key/value vectors for past positions — the memoized lookup table decode attends against.", when: "Serving capacity arithmetic: 2·L·H·d_h·n·bytes — the number that sizes GPU memory and concurrency." },
    ],
    collections: [
      { syntax: "Head ensemble (h subspaces)", behavior: "h parallel attention computations over d/h-dim slices — concatenated and mixed by W^O.", when: "Multi-head as a RESHAPE, not h networks: same FLOPs as one big head; the parallel-diversity argument is the interview answer for 'why heads?'" },
      { syntax: "Expert set (MoE FFN)", behavior: "E FFNs + router; per token, top-k activated — capacity without per-token FLOPs.", when: "The sparse layer: router softmax/entropy load-balancing losses, expert-parallel all-to-all comms, all-experts-resident memory — the three real costs." },
      { syntax: "Block stack (L × Block)", behavior: "Identical-structure sequential composition — depth over width for representation reasons (each block refines the stream).", when: "Why depth wins: compute-optimal scaling favors more blocks at given FLOPs (up to depth/width balance); the residual stream makes the composition additive and trainable." },
    ],
    custom: [
      { syntax: "Positional encoding scheme", behavior: "Absolute learned (APE), sinusoidal, or rotational (RoPE) — the mechanism injecting sequence order into an order-blind op.", when: "A design axis with migration consequences: RoPE's angular structure is what context-extension (NTK/YaRN) re-parameterizes." },
      { syntax: "Attention pattern (per head)", behavior: "The empirical structure of a trained head's n×n maps — induction, previous-token, delimiter heads.", when: "Interpretability's observable: induction heads (copy-the-repeat) are the in-context-learning mechanism most cited; patterns are diagnostics, not proofs." },
      { syntax: "Router (MoE gate)", behavior: "Small linear producing expert-selection logits + the load-balancing auxiliary loss that keeps experts from collapsing.", when: "The MoE failure mode to know: expert collapse without balancing (one expert takes everything, capacity advantage gone)." },
    ],
  },

  operators: [
    { syntax: "softmax(QKᵀ/√d)V", behavior: "The attention op: scores → distribution → value blend. One line, three jobs (similarity, normalization, mixing).", when: "The formula you must write cold, with shapes annotated. The √d justification is the most-asked follow-up in ML interviews." },
    { syntax: "RoPE: rotate(q, θ·m)·rotate(k, θ·n) ∝ f(m−n)", behavior: "Rotating Q/K by position-dependent angles makes the dot product depend on relative offset — position enters as geometry.", when: "Explain 'why rotations' via the trig identity: cos(θ(m−n)) — the mechanism also explains why extending context = rescaling θ." },
    { syntax: "Causal mask: scores + (−∞)·mask", behavior: "Additive −∞ pre-softmax — exactly-zero probability on future positions.", when: "The autoregressive training trick: all positions in one pass, each seeing only its past. Confuse pre- vs post-softmax masking (NaN trap) and you meet it in a debugging round." },
    { syntax: "Residual add: x ← x + f(x)", behavior: "Identity gradient path — the derivative through the add passes 1's regardless of f.", when: "The depth-enabler; also the interpretability frame (blocks write additive edits to a persistent stream). Say 'the highway' — the phrase carries the concept." },
    { syntax: "Top-k gating: k·topk(router(x))", behavior: "Hard selection of k experts per token — sparse activation; straight-through or sinkhorn tricks keep the gate trainable.", when: "The MoE mechanism; know the auxiliary load-balance loss (keep expert utilization entropy high) — its absence is the collapse story." },
    { syntax: "Chinchilla fit: L(N,D) = E + A/N^α + B/D^β", behavior: "Power-law loss decomposition into irreducible + model + data terms — the law that turns budgets into (N, D) choices.", when: "Scaling questions: quote the form, the ~20:1 compute-optimal ratio, and the inference-optimal over-training regime shift post-2022." },
  ],

  inputOutput: [
    {
      lang: "python",
      caption: "Tokenizer in, logits out — the full forward pass, shapes annotated",
      code: `import torch

class TinyGPT(torch.nn.Module):
    def __init__(self, V=50257, d=768, L=12, h=12):
        super().__init__()
        self.tok = torch.nn.Embedding(V, d)
        self.pos = torch.nn.Embedding(1024, d)     # APE here for clarity
        self.blocks = torch.nn.ModuleList([Block(d, h) for _ in range(L)])
        self.norm = torch.nn.RMSNorm(d)
        self.head = torch.nn.Linear(d, V, bias=False)
        self.head.weight = self.tok.weight          # weight tying

    def forward(self, ids):                        # ids: (b, n)
        b, n = ids.shape
        x = self.tok(ids) + self.pos(torch.arange(n, device=ids.device))
        for blk in self.blocks:
            x = blk(x)                             # (b, n, d) throughout
        return self.head(self.norm(x))             # logits (b, n, V)

# Shape narration discipline — say every one aloud:
# ids (b,n) → embed (b,n,d) → L blocks (b,n,d) → head (b,n,V).
# Train: cross_entropy(logits[:, :-1], ids[:, 1:]) — the shift IS the
// language-model objective. Generate: logits[:, -1] → sample → append.
// Weight tying saves V·d params and is standard in dense models.`,
    },
    {
      lang: "python",
      caption: "Long-context serving — the cache arithmetic that sizes deployment",
      code: `def kv_bytes(L=32, H=32, d_h=128, n=128_000, batch=8, dtype=2):
    # dtype: 2 = fp16/bf16, 1 = int8/fp8
    per_layer = 2 * H * d_h * n * batch * dtype      # 2 = K and V
    return L * per_layer

fp16 = kv_bytes()                 # the default arithmetic
fp8  = kv_bytes(dtype=1)
gqa = kv_bytes(H=8)              # 32→8 KV heads (GQA 4x)

print(f"fp16 MHA: {fp16/1e9:.1f} GB | fp8: {fp8/1e9:.1f} | GQA fp8: {gqa/1e9:.1f}")
# The design conversation these numbers start: a 128k context on 8
// sequences doesn't fit in fp16 on an 80GB card WITH the model —
// hence the stack order: GQA (fewer KV heads) → fp8/int8 KV →
// PagedAttention (fragmentation control) → sliding-window/hybrid
// attention (bounded cache). Every one of these is a real production
// decision, not a footnote.`,
    },
  ],

  loops: [
    {
      lang: "python",
      caption: "The training loop, distilled (and what each part is FOR)",
      code: `def train(model, dl, steps=1000):
    opt = torch.optim.AdamW(model.parameters(), lr=6e-4,
                            betas=(0.9, 0.95), weight_decay=0.1)
    for i, (ids,) in enumerate(dl):
        logits = model(ids)                       # (b, n, V)
        loss = F.cross_entropy(logits[:, :-1].flatten(0, 1),
                               ids[:, 1:].flatten())   # the LM shift
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step(); opt.zero_grad(set_to_none=True)
        if i % 100 == 0:
            print(i, loss.item())                 # watch the exponent

# Point-by-point why: AdamW's decoupled weight decay (decay on the
// step, not through the moment estimate — the L2-vs-AdamW distinction),
// betas (0.9, 0.95) — the GPT lineage found the lower β2 stabilizes
// large-batch attention training; grad-clip 1.0 insurance for loss
// spikes; and the [:, :-1] / [:, 1:] shift — the ENTIRE objective of
// language modeling is one indexing offset: predict next from all past.`,
    },
    {
      lang: "python",
      caption: "Generate with the stopping discipline that matters in prod",
      code: `def generate(model, ids, max_new=256, stop="\\n\\n", temp=0.7, top_p=0.9):
    for _ in range(max_new):
        ctx = ids[:, -model.context:]
        logits = model(ctx)[:, -1] / temp
        if top_p < 1.0:                            # nucleus: smallest set
            ps, ix = logits.sort(descending=True)  # with cum_p ≥ top_p
            keep = ps.softmax(-1).cumsum(-1) <= top_p
            keep[..., 0] = True                     # always ≥ 1 token
            logits = torch.full_like(logits, -float("inf"))
            logits.scatter_(-1, ix[keep], ps[keep])
        nxt = torch.multinomial(logits.softmax(-1), 1)
        ids = torch.cat([ids, nxt], dim=1)
        if stop and nxt in tokenizer(stop): break
    return ids

# Discipline notes: truncate to model.context (or cache + evict) —
// overflow is the classic silent-context-loss bug; always set
// max_new (cost ceiling); stop-strings end format bleed; and note
// that multinomial on temp-scaled logits ≠ deterministic even at
// temp→0 unless you take argmax explicitly.`,
    },
  ],

  functions: [
    {
      lang: "python",
      caption: "Block as the reusable composition — the unit you extend",
      code: `class Block(torch.nn.Module):
    """One transformer block: attend (mix across tokens), then
    transform each token independently. Everything else is a variant."""
    def __init__(self, d, h, d_ff=None, attn=MultiHead, act="gelu"):
        super().__init__()
        self.attn, self.ffn = attn(d, h), MLP(d, d_ff or 4 * d, act)
        self.n1, self.n2 = torch.nn.RMSNorm(d), torch.nn.RMSNorm(d)

    def forward(self, x, **kw):
        x = x + self.attn(self.n1(x), **kw)    # cross-token mixing
        return x + self.ffn(self.n2(x))         # per-token transform

# The composition grammar that explains every paper you'll read:
// hybrid attention = swap attn(); MoE = swap ffn(); cross-attention
// block = call attn with external K/V via **kw; sliding-window =
// a mask arg through **kw. 'Block' is the interface the whole field
// extends — the rest is configuration.`,
    },
  ],

  errorHandling: [
    {
      lang: "python",
      caption: "The from-scratch failure atlas — NaN, saturation, dead heads",
      code: `def diagnose_training(loss_hist, model):
    if any(map(torch.isnan, [p for p in model.parameters()])):
        return "NaN weights: lr too high / fp16 overflow -> gradient clip,"
               " lower lr, or bf16 (range-safe)"
    if loss_hist[-1] > loss_hist[0]:
        return "diverged: warmup missing for deep post-LN, or lr 10x off"
    if loss_hist[-1] == loss_hist[-2] == 3.7:
        return "flat at ln(V): model ignored inputs — check embedding tie,"
               " positional signal, or a masked-out softmax"
    attn = model.blocks[0].attn.last_A          # saved attention
    if (attn.max(-1).values > 0.95).float().mean() > 0.5:
        return "attention saturated ~ one-hot: check √d_k scaling, init scale"
    return "healthy — expect ~2.8-3.0 val loss for char-level early"

# The flat-at-ln(V) loss is the classic silent failure (model emits
// unigram frequencies — it CAN'T see inputs): forgetting positional
// information or zeroing the embedding gradient both produce it.
// Saturated attention (no √d) trains slower then plateaus. These
// four signatures cover ~90% of from-scratch debugging rounds.`,
    },
  ],

  concurrency: [
    {
      lang: "python",
      caption: "Distributed training shapes — DP vs ZeRO vs TP vs PP",
      code: `# The memory anatomy of one training step, per parameter count P:
#   fp16 weights (2P) + fp32 master (4P) + grads (4-8P) + Adam moments (8P)
#   → ~16-20 bytes/param — a 7B model 'needs' ~130GB before activations.

# The sharding menu, in the order teams adopt them:
# 1) ZeRO-1: shard OPTIMIZER states across ranks (mem ÷ N, comms ~same)
# 2) ZeRO-2: + shard gradients
# 3) ZeRO-3/FSDP: + shard parameters (all-gather per layer, comms-heavy)
# 4) Tensor parallel: split matmuls across ranks (needs fast interconnect
#    — intra-node NVLink); 5) Pipeline parallel: layers across nodes.

# The rule of thumb the interviewer wants: data-parallel until memory
# wall (ZeRO stages 1→2→3) → tensor-parallel intra-node → pipeline
# inter-node. Activation checkpointing trades ~30% recompute for most
# of the activation memory; flash-attn removes the attention-activation
# blowup at long context. Modern 'one-click': FSDP or DeepSpeed config.`,
    },
  ],

  testing: [
    {
      lang: "python",
      caption: "Unit tests for a transformer — shapes, masking, cache equivalence",
      code: `import torch, pytest

def test_attention_shapes():
    q, k, v = torch.randn(2, 4, 8, 16), torch.randn(2, 4, 8, 16), torch.randn(2, 4, 8, 16)
    out = attention(q, k, v)
    assert out.shape == (2, 4, 8, 16)          # queries' shape, not keys'

def test_causal_mask_respects_history():
    n = 8
    causal = torch.tril(torch.ones(n, n))
    x = torch.randn(1, n, 32)
    a = attention_all(x, mask=causal)
    # perturb the FUTURE, past outputs must not change:
    x2 = x.clone(); x2[:, 5:] += 10
    a2 = attention_all(x2, mask=causal)
    assert torch.allclose(a[:, :5], a2[:, :5], atol=1e-5)

def test_kv_cache_equivalence():
    ids = torch.randint(0, 50, (1, 64))
    full = model(ids)                            # no cache: one pass
    cached = []
    x, kvs = model.embed(ids), None
    for t in range(ids.numel()):
        x_t, kvs = model.step(x[:, t:t+1], kvs)  # one-token decode
        cached.append(x_t)
    assert torch.allclose(full, torch.stack(cached), atol=1e-4)

# The three tests that earn trust: SHAPE (the reshape/transpose axis
// bug), CAUSALITY (perturb-future — past unchanged, the property that
// makes parallel training valid), and CACHE-EQUIVALENCE (decode with
// cache == full forward — the property that makes serving valid).
# A cache implementation that fails equivalence silently double-counts
// positions and produces plausible garbage.`,
    },
  ],

  performance: [
    { fact: "FLOPs per token ≈ 2·N_params forward (each param one multiply-add); training ≈ 6·N per token (fwd + bwd + optimizer). A 7B model at 2T tokens ≈ 84k PF-days — why training runs are measured in H100-months." },
    { fact: "Decode is memory-bandwidth bound: bytes-per-token ≈ weights + KV-cache reads; one token needs the WHOLE model read once — A100 HBM 2TB/s ÷ 14GB (7B fp16) ≈ ~140 tok/s ceiling; batching amortizes the weight read." },
    { fact: "Prefill is compute-bound and sets TTFT; speculative decoding (small drafts + big verify) attacks the serial decode bottleneck — same outputs, 2-4x tokens/s." },
    { fact: "FlashAttention: exact math, 2-4x faster at long n, O(n) instead of O(n²) memory reads; enabled 32k→128k+ contexts as routine." },
    { fact: "KV-cache reduction ladder: GQA/MQA (4-8x fewer KV heads) → fp8/int8 KV (2x) → PagedAttention (fragmentation, higher batch) → sliding-window/hybrid (bounded cache); apply in that order." },
    { fact: "MoE economics: FLOPs per token stay ~dense-k-experts while capacity grows with E — the memory cost is ALL experts resident; routing overhead is small but the all-to-all comms need fast interconnect." },
    { fact: "Activation checkpointing: ~30% recompute for near-full activation-memory elimination — the default for long-context training where activations dominate." },
    { fact: "Quantization for serving: fp16 → fp8 → int4 (weights) with KV quantization: quality degrades gradually, gains 2-4x throughput/memory; the Q4_K_M-class sweet spot for local models." },
  ],

  ecosystem: [
    { tool: "PyTorch + torch.compile", purpose: "The training substrate; compile fuses attention/FFN kernels for 1.5-2x.", url: "https://pytorch.org/", category: "training" },
    { tool: "Transformer Lens", purpose: "Interpretability hooking library — inspect heads/blocks of HF models.", url: "https://github.com/TransformerLensOrg/TransformerLens", category: "research" },
    { tool: "HuggingFace transformers", purpose: "The model/paper ecosystem hub — standard loading and configs.", url: "https://huggingface.co/docs/transformers", category: "library" },
    { tool: "vLLM / SGLang", purpose: "Production serving: PagedAttention, continuous batching, prefix sharing.", url: "https://docs.vllm.ai/", category: "serving" },
    { tool: "DeepSpeed / FSDP", purpose: "Distributed sharded training (ZeRO stages) for multi-GPU runs.", url: "https://www.deepspeed.ai/", category: "distributed" },
    { tool: "FlashAttention (Dao)", purpose: "The IO-aware attention kernel — now standard inside all frameworks.", url: "https://github.com/Dao-AILab/flash-attention", category: "kernel" },
    { tool: "nanoGPT", purpose: "The minimal training repo — the fastest complete mental model.", url: "https://github.com/karpathy/nanoGPT", category: "learning" },
    { tool: "llama.cpp / Ollama", purpose: "Quantized local inference — GGUF formats, CPU/hybrid.", url: "https://github.com/ggml-org/llama.cpp", category: "serving" },
  ],

  versionHistory: [
    { version: "Pre-history", year: 2014, highlight: "Bahdanau attention over RNN encoder-decoders — 'attend while translating' (the idea's first appearance)." },
    { version: "The paper", year: 2017, highlight: "'Attention Is All You Need' — drops recurrence entirely; post-LN, APE, 6-block encoder-decoder." },
    { version: "BERT / GPT split", year: 2018, highlight: "Bidirectional encoder (BERT — understanding) vs autoregressive decoder (GPT — generation): the two pretraining regimes." },
    { version: "Scaling era", year: 2020, highlight: "GPT-3 (175B) — in-context learning emerges from scale; few-shot prompting as an interface." },
    { version: "Efficiency turn", year: 2022, highlight: "FlashAttention + Chinchilla: memory-traffic and token/param optimality become the design axes; PaLM lineage matures." },
    { version: "Open + sparse", year: 2023, highlight: "Llama-2 open weights mainstream it; Mixtral MoE shows sparse FFN economics; GQA standard for serving." },
    { version: "Long context + RoPE tricks", year: 2024, highlight: "YaRN/NTK context extension, 128k contexts routine; Mamba/SSM hybrid challenge pure attention at length." },
    { version: "Test-time compute", year: 2024, highlight: "Reasoning models spend decode-time on chain-of-thought — inference FLOPs become a quality axis, not just a cost." },
    { version: "Current state", year: 2026, highlight: "Sparse MoE frontier models, hybrid SSM-attention blocks, sub-quadratic research threads — the block-composition grammar stays intact." },
  ],

  interview: [
    { q: "Why does attention divide by the square root of d_k?", a: "Variance normalization: the dot product of two d_k-dimensional vectors of roughly unit-variance components has variance ∝ d_k — scores grow with dimension. Large-magnitude scores push softmax toward one-hot (saturation): near-zero gradients for everything except the argmax and numerical instability. Dividing by √d_k restores ~unit variance, keeping softmax in its responsive regime. Bonus depth: this is the same family of reasoning as cosine similarity's normalization — attention scores are unnormalized dots, and unscaled dots are dimension-dependent objects; the √d is the minimal fix that preserves the scaling law of the score distribution.", difficulty: "easy" },
    { q: "Why do transformers need positional encodings?", a: "Because self-attention is permutation-equivariant: shuffle the input tokens and the outputs shuffle identically — attention sees a BAG, not a sequence. Without position injection, 'dog bites man' and 'man bites dog' produce identical representations. Solutions: absolute learned/sinusoidal embeddings (original — added to token embeddings), or relative schemes (RoPE — rotates Q/K pairs by position-dependent angles so the q·k score depends on relative offset via cos(θ(m−n))). RoPE won the field because relative geometry extrapolates better to unseen distances and the angular structure gives context-extension tricks (NTK/YaRN rescaling) something to parameterize. Say the punchline: positions are not optional syntax sugar — they're the entire notion of order in the architecture.", difficulty: "easy" },
    { q: "Walk me through multi-head attention: why multiple heads?", a: "One attention with full d_model computes ONE similarity pattern per layer; multiple heads split d into h slices of d_k = d/h, each computing its own pattern in its subspace, then concatenate and project (W^O). Cost: identical FLOPs/params to one big head (4d² total) — heads are a RESHAPE, not an add. Value: different heads empirically learn different relations (previous-token head, induction head for in-context copying, syntactic heads, positional heads) — parallel specialized similarities instead of one averaged one, with no sequential cost. Limits: heads within the same layer can't exchange information (they're independent); information mixing across subspaces happens only via W^O and the next block. Follow-up to preempt: head-pruning works because many heads are redundant — evidence that the h capacity is often under-used.", difficulty: "medium" },
    { q: "Why do transformers beat RNNs?", a: "Not accuracy per parameter — the training dynamics: RNNs process tokens SEQUENTIALLY (step i needs state from i−1) — no parallelism across time, so long sequences mean serial GPU under-utilization and vanishing/exploding gradients through time (the LSTM/GRU mitigations only partially). Transformers compute all positions in one parallel pass (attention is a big matmul over the whole sequence), making them perfect for GPUs/TPUs — hence scaling laws could actually be exploited with compute. The costs they accepted: O(n²) attention and O(n) memory — the price that made context length the modern battleground. The one-liner: RNNs failed not on representation but on hardware economics — parallelism beat recurrence, and scale did the rest.", difficulty: "medium" },
    { q: "Explain the KV cache and why decode is memory-bound.", a: "Autoregressive generation adds one token per step; every step's attention needs K/V for ALL past positions — which don't change. So cache them: each step projects only the NEW token into K/V, appends to the cache, and the new query attends against the table. Prefill (prompt processing) is compute-bound — n tokens in one parallel pass, sets time-to-first-token. Decode is the opposite: ONE token's compute (small) but the ENTIRE cache (gigabytes at long context) must be READ from HBM per token — memory-bandwidth-bound: arithmetic intensity collapses to near-zero, GPUs idle waiting for bytes. This single fact drives the serving stack: batching (amortize cache reads across sequences), GQA/MQA (shrink the cache), quantized KV, PagedAttention (fragmentation/packing), and prefix sharing (system prompts). The interview metric: tokens/s/GPU at given context length is bandwidth arithmetic, not compute arithmetic.", difficulty: "hard" },
    { q: "What problem does FlashAttention solve, and how?", a: "Not an approximation — exact attention, reorganized around the memory hierarchy. The n×n attention matrix was materialized in HBM: n² writes+reads of intermediate memory traffic dominate the FLOP cost (GPUs have far more compute than bandwidth). FlashAttention tiles the computation: load Q/K/V blocks into SRAM, compute the block's partial softmax with the online/streaming softmax trick (running max & sum — numerically stable rescaling), never materialize the full matrix, write only the O(n·d) output. Result: O(n) HBM traffic instead of O(n²), 2-4x faster at long context, memory O(n) instead of O(n²) — the enabler of the 32k→128k+ era. The phrase that lands: 'FlashAttention made attention an IO problem, then solved the IO' — the compute was never the wall; the memory traffic was.", difficulty: "hard" },
    { q: "What's the FFN block's role — attention already mixes tokens?", a: "The division of labor: attention MIXES across positions (content-addressed retrieval of information from other tokens), FFN TRANSFORMS each token in isolation (no cross-token interaction at all — position-wise). The FFN (d→4d→d with nonlinearity) is where most parameters live (~2/3: 8d² of the 12d² per block) and the standard interpretation is a key-value memory: the first layer's neurons are 'keys' matching patterns, the second retrieves learned 'values' — the layer where factual knowledge is most stored (and where ROME-style editing edits facts). It's also the token-level compute: the retrieval is cheap, the processing of what's retrieved is the expensive part — and exactly why MoE replaces the FFN (sparsify the private per-token compute, keep attention dense). The interview tell: candidates who say 'attention does the learning' underweight the layer holding 2/3 of the parameters.", difficulty: "medium" },
    { q: "Why has basically every LLM since 2023 used GQA/MQA?", a: "The KV-cache economics: cache size ∝ KV heads; multi-head keeps H KV heads per layer (full redundancy), grouped-query shares k KV heads across h query heads (cache ÷ h/k), multi-query is the extreme (one KV head). Quality impact is small (the KV projections are the most redundant ones — keys/values mostly encode 'what's here' while queries encode 'what am I looking for'); the memory and bandwidth savings are large — 4-8x smaller cache means proportionally more concurrent sequences per GPU and faster decode at long context (less HBM traffic per token). This is why Llama-2-70B onward, Mistral, and every serving-oriented model adopted it. The framing to deliver: GQA is a production-economics decision — you trade a little representational redundancy for a lot of serving capacity, and the field judged the trade excellent.", difficulty: "medium" },
    { q: "Explain MoE: what's the point and what are the real costs?", a: "The point: decouple CAPACITY from per-token COMPUTE. Replace the FFN with E experts; a router reads the token and activates top-k (typically 2) — parameters scale with E (knowledge capacity), FLOPs per token stay ~constant (only k experts run). The real costs interviewers want named: (1) load balancing — without an auxiliary entropy/balance loss, routing collapses to a few experts (capacity advantage gone); (2) MEMORY — all E experts must be resident even though k run (a 8x7B-class model has ~47B parameters serving ~13B of FLOPs — you buy the memory of the capacity); (3) COMMS — expert-parallel all-to-all routing traffic needs fast interconnects; (4) training instabilities specific to routing. Economics: inference FLOPs/token like a small model, knowledge like a big one — the DeepSeek/Mixtral-class trade. One-liner: 'MoE buys parameters without buying per-token compute — but you still buy the RAM.'", difficulty: "hard" },
    { q: "Your from-scratch GPT's loss is flat at ~ln(vocab). What's wrong?", a: "Flat at ln(V) (e.g., 3.7 for a 40-char vocab... for word-level ~11.5) means the model predicts the unigram frequency distribution — it has learned the marginals but is NOT conditioning on input. Checklist in likelihood order: (1) positional signal broken — no/zeroed positional embedding, or RoPE applied to the wrong axis (attention without positions can't do much beyond frequency matching on most corpora); (2) input/target misalignment — the LM shift off (labels not ids shifted by one, or the shift both-ways); (3) gradient path broken — embedding requires_grad off, frozen blocks, or weight-tied head that's shared with a frozen embedding; (4) attention mask inverted (everything masked → softmax over nothing → NaN-ish or uniform); (5) catastrophic normalization (final norm before head with wrong dims zeroing signal). The diagnostic move: overfit ONE batch to ~0 loss — if it can't, the bug is structural (mask/shift/grad path), not hyperparameters.", difficulty: "hard" },
    { q: "How would you extend a model's context window from 8k to 128k?", a: "Ladder: (1) RoPE rescaling — positions are rotations; reparameterize the rotation rates (linear/NTK-aware scaling — interpolate θ so larger positions stay representable) — cheapest, some short-range degradation if crude; (2) progressive training — fine-tune at geometrically growing lengths so the model adapts to the rescaled positions (the position-embedding interpolation paper's recipe); (3) architectural — sliding-window attention (bounded cache), hybrid blocks (windowed + a few global layers), or SSM-hybrid layers for length generalization; (4) attention sinks / streaming attention for indefinite contexts. Engineering co-requisites (name them unprompted): KV-cache capacity (GQA + fp8 KV + PagedAttention), long-sequence training data quality (few good 100k docs > many truncated ones), and evals that actually test long-range retrieval (needle-in-haystack + its critics — synthetic tasks ≠ real long-context competence). The senior point: 'context window' is three problems — positional math, memory economics, and whether attention actually uses the length — solved in that order.", difficulty: "hard" },
    { q: "Attention weights — can you use them to explain a prediction?", a: "Cautiously — attention is 'necessary-but-not-sufficient' evidence: it shows where information COULD have flowed, not what the output used. The literature ('attention is not explanation' + follow-ups) showed models can route high attention to tokens that ablation proves unused — and alternative attention distributions can yield the same prediction. Better instruments: integrated gradients / SHAP (attribution over the actual gradient path), activation patching / interventions (swap activations and watch the output move — causal, the interpretability gold standard), and probing trained classifiers on intermediate states. Where attention IS legitimately informative: aggregate patterns across many inputs (induction heads, positional structure) — distributional evidence, not per-prediction proof. The crisp answer: 'for a single prediction, I'd trust an intervention over a heat map; attention tells you what the model looked at, interventions tell you what it used.'", difficulty: "medium" },
    { q: "Why is weight tying (embedding = output head) standard?", a: "The output projection (d→V) and input embedding (V→d) are transposed shapes sharing one semantic space — using one matrix for both: (1) saves V·d parameters (big at modern vocab sizes — ~100M for a 50k×2k model); (2) the learned geometry serves both directions — 'token↔meaning' consistency regularizes the space; (3) empirically improves loss slightly in most LM settings (the classic 'Using the Output Embedding' paper). When NOT to: cross-lingual/multi-space models where input/output spaces diverge, some MoE/multimodal setups, and when softmax training dynamics want the extra capacity of an untied head. It's also a nice whiteboard connection: the unembedding is just an embedding used in reverse — same d-dim space, same geometry, so the model's 'production' of tokens and 'consumption' of tokens share one dictionary.", difficulty: "easy" },
    {
      q: "Why are decoder-only models the default for generation when the original paper was encoder-decoder?",
      a: "History + economics: BERT (encoder) proved bidirectional pretraining wins UNDERSTANDING benchmarks; GPT-2/3 proved decoder-only + next-token scales into generation AND in-context learning — the surprise that a single objective (predict-next) yields few-shot learning made the decoder the research bet that paid. The technical reasons: (1) the SAME parameters serve both understanding and generation (an encoder stack is useless for producing tokens — decoder-only reuses everything); (2) the causal mask turns training into ONE forward pass per sequence with per-position losses (the parallelism economy: no encoder-decoder cross-attention plumbing); (3) the KV-cache decode trick fits the autoregressive serving shape. What encoder-decoder still owns: seq2seq with genuinely different input/output spaces (translation pairs, summarization with length compression — T5/BART-class), where the encoder's bidirectional view of the SOURCE is worth the extra machinery. Interview close: 'one objective, one stack, one cache — the decoder-only economy; encoder-decoder survives where the two sides are different sequences.'",
      difficulty: "medium",
    },
    {
      q: "Explain what people mean by 'emergent abilities' and the measurement controversy around them.",
      a: "The claim: abilities that appear discontinuously at scale (arithmetic, multi-step reasoning, instruction-following — 'not present at smaller scales, present at larger') — the 2022 'Emergent Abilities' paper canonized the framing. The controversy (worth knowing precisely): the emergence may be a METRIC ARTEFACT — discontinuous metrics (exact-match: 0 or 1) create threshold cliffs where underlying ability improves smoothly (the 'Mirage' paper's argument: accuracy-on-a-hard-metric looks emergent; token-perplexity-based/continuous metrics show gradual improvement — the 'an emergent-looking thing under exact-match is smooth under log-prob'). The practical stance: (1) metric choice changes the answer — check whether the 'cliff' is in the capability or in the scoring; (2) prompting interacts with scale (few-shot exemplars shift the threshold: a 'missing' ability at size N may appear at N with a better prompt — under-elicitation confound); (3) for product decisions: never plan on a cliff — plan on measured curves at YOUR task (the 'we'll get it when the model scales' bet needs evidence at your instruction-following quality, not headline benchmarks). Interview close: 'emergence as reported is often exact-match-metric discontinuity over smooth improvement — re-measure with continuous metrics and better prompts before betting the roadmap on a cliff.'",
      difficulty: "medium",
    },
    {
      q: "What actually determines context-window memory — why does 'it fits' not mean 'it works'?",
      a: "Three separate limits people conflate: (1) the HARD limit — the positional machinery's trained range (RoPE rotations/positions seen in training: beyond it, attention scores degrade to noise — the ' extrapolation cliff'); (2) the ATTENTION-QUALITY limit — within-range degradation: 'lost in the middle' (U-shaped recall: head/tail of the context retrieved well, the middle poorly — the positional prior + training distribution effect), attention dilution (softmax mass spread over more keys: any single token's influence shrinks — the needle-in-haystack difficulty growth), and instruction drift (more irrelevant context between instruction and relevant evidence); (3) the TASK-STRUCTURE limit — retrieval-style tasks survive long contexts better than reasoning-over-everything (the RAG-shaped needle queries vs 'summarize the argument across all 500 pages'). The engineering responses: context-ORDERING (critical content at the head/tail: the serial-position exploitation), the retrieval-instead-of-stuffing doctrine (get 10 relevant chunks not 100k tokens of 'maybe'), and context-compression (the summarization-of-history for long conversations). The eval honesty: needle-in-haystack as the QUICK sanity test (with its critics: synthetic-retrieval ≠ real-workload competence — pair it with real-task-long-context evals). Interview close: 'fits ≠ attends: hard limit (positions), soft limit (middle-recall + dilution), task limit (retrieve-vs-reason) — order the window, retrieve don't stuff, and test with real tasks.'",
      difficulty: "hard",
    },
    {
      q: "What's inference-time scaling — and how does it interact with the cost model?",
      a: "The idea: quality as a function of TEST-TIME compute (the o1-era finding: accuracy on hard tasks improves with more decode-time reasoning tokens / more samples / verification — the 'let it think longer' axis, orthogonal to parameter scale). The mechanisms: (1) longer chain-of-thought (the model spends tokens exploring before answering: the compute-to-quality curve — the log-linear-ish gains on math/code, saturating); (2) sampling-and-selection (self-consistency: n samples + majority vote: the variance-reduction view (errors decorrelate, correct answers cluster); (3) search/verification structures (best-of-n with a verifier, tree-search over reasoning steps: the verifier as the quality multiplier). The cost interaction (the interview economics): the scaling curve is PER-QUERY — the marginal token buys diminishing returns (the saturation knee: the '10x tokens for +5%' region), so production routes by difficulty (the easy-95% at baseline, the hard-5% escalated: the router + budget), and the latency becomes the compute (10k reasoning tokens = the seconds-per-answer tier: interactive-product constraints). The honest positioning: it trades money/latency for accuracy on verifiable tasks (math/code/parseable logic — the domains where it's proven); on fuzzy tasks the gains are weaker and unverifiable. Interview close: 'quality now has two dials — parameters (train-time) and tokens-per-answer (test-time): log-ish gains, real only on verifiable domains, and the production answer is difficulty routing with per-query budgets.'",
      difficulty: "hard",
    },
    {
      q: "How do you choose between serving a dense model and an MoE at your scale?",
      a: "The decision math: MoE gives capacity without per-token FLOPs (the params-vs-compute decoupling: 8x7B-class models serve ~13B-of-FLOPs with ~47B of knowledge) — the gains show at the KNOWLEDGE-heavy, moderate-traffic tier (the quality-per-active-FLOP win). The costs to name honestly: (1) MEMORY — all experts resident (the 47B×2-bytes regardless of the 13B running: the GPU-RAM floor that dominates small deployments: a 3-node serving cluster for a model whose compute needs 1 node); (2) the routing overhead + load-balance losses (the auxiliary-loss tax ~small but real, plus the expert-parallel all-to-all comms if you shard — the interconnect dependency); (3) the ops surface — expert imbalance under skewed traffic, expert-warmth/cache locality, the fine-tuning story (LoRA-per-expert vs dense: the tooling maturity gap). Decision tree: RAM-bound deployment (a single box, few concurrent) → dense smaller model (the MoE's RAM tax dominates: you pay for 47B of storage to use 13B of compute — bad trade); high-traffic, quality-critical, multi-node → MoE wins (the RAM amortizes across concurrency: the capacity-per-dollar curve crosses); on-device/edge → dense quantized, always. The honest 2026 market answer: open MoE models (DeepSeek/Mixtral lineage) made the economics available below the frontier labs — 'do the RAM×concurrency×quality math for YOUR traffic shape' is the whole answer. Interview close: 'MoE = knowledge-per-FLOP; dense = FLOP-per-RAM — the RAM/concurrency ratio picks the winner, and the crossover is on YOUR deployment math.'",
      difficulty: "medium",
    },
  ],

  comparisons: [
    { vs: "Self-attention vs convolution", whenThis: "Content-addressed, variable-receptive-field mixing: every position decides dynamically whom to attend — text, sets, graphs, long-range relations.", whenThat: "Fixed local receptive field with hard-coded translation invariance — great inductive bias for images (locality is real there); transformers swallowed vision by LEARNING locality at scale, paying O(n²) for the flexibility." },
    { vs: "RNN/LSTM vs transformer", whenThis: "O(1) memory per step, unbounded stream, tiny models for short sequences — the sequential state is a great fit for streaming/edge when it fits.", whenThat: "Full parallel training over time → the hardware economics that made scaling possible; O(n²) attention + KV cache at inference are the accepted price. The field's verdict at scale was decisive." },
    { vs: "MHA vs GQA vs MQA", whenThis: "Full per-head KV — maximal representational redundancy; fine for training and short-context serving.", whenThat: "Fewer KV heads = 4-8x smaller cache = more concurrent sequences and faster long-context decode, at negligible quality cost — the serving-optimized standard since 2023. MQA is the extreme point of the same trade." },
    { vs: "Dense FFN vs MoE", whenThis: "Every token pays for the full capacity — simpler, better per-param efficiency at small scale, no routing pathologies.", whenThat: "Top-k experts: capacity grows with E while per-token FLOPs stay k-sized — the frontier-model economics, paid in memory (all experts resident), balancing losses, and interconnect traffic." },
    { vs: "FlashAttention vs approximations (sliding/linear/sparse)", whenThis: "Exact attention with IO-aware tiling — the default; speedups without quality risk.", whenThat: "Sub-quadratic asymptotics for extreme lengths — at the cost of approximation error or bounded receptive fields; the hybrid pattern (mostly-windowed + few global layers) is how modern long-context models get much of both." },
  ],
};

export default sheet;
