# Algorithms & Data Structures

**Category:** Systems & Architecture · **Tier:** Systems · **Tags:** dsa, big-o, graph, dynamic-programming, sorting, interview, complexity, patterns · **First released:** 1960 · **Author:** Classical computer science (Knuth, CLRS, Sedgewick lineages) · **Last updated:** 2026-12

> The interview canon — complexity analysis, core data structures, algorithm families, and the pattern-matching that turns unknown problems into known ones.

---

## TL;DR

- Interview DSA is a compressed canon: ~15 data structures, ~10 algorithm families, and the skill of recognizing which family a problem belongs to from its tell-tale constraints.
- Complexity analysis is table stakes — but the differentiator is recognizing the constraint-to-pattern mapping: 'sorted' → binary search/two pointers, 'k-largest' → heap, 'all subsets' → backtracking, 'shortest path' → BFS/Dijkstra, 'count ways' → DP.
- The interview meta-skill: restate the problem, work a small example BY HAND before coding, state brute force + complexity first, then optimize one axis — this protocol matters more than memorizing exotic structures.
- Reach for this in interviews and library design; in daily app code, the working subset is tiny (hash map, sort, binary search, heap, BFS/DFS) — knowing when you're reinventing a stdlib structure is the real-world payoff.

## Core Mental Model

**Constraints are the algorithm.** The problem statement hides the answer in its numbers: n ≤ 20 screams exponential/backtracking; n ≤ 10⁵ forbids O(n²) and demands O(n log n) or O(n); 'sorted' on the input is a gift worth a binary search; 'k' apart from n usually means a heap or counting; 'tree/DAG' means DP or traversal; 'topologically dependent' means Kahn's or Tarjan's. You don't pick algorithms from a menu — you decode the constraints into a complexity budget, and only 2-3 structures typically fit that budget. That decode, plus clean implementation of ~25 canonical patterns, is the entire game.

## Must-Know Constructs

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Array / string + two pointers | Converging or parallel pointers on a linear structure — O(n) time, O(1) space, replaces nested loops when order/monotonicity exists. | Sorted array pair-sum, in-place dedup/removal (leet 26/27/283), palindrome checks, container-with-most-water. The #1 pattern when the input is sorted or answers are monotone with pointer movement. |
| Sliding window | Maintain a contiguous substring/subarray satisfying an invariant; expand right, shrink left when broken — each index enters/leaves once. | Longest/shortest substring with condition (min-window-substring, longest-no-repeat), fixed-size rolling aggregates. If a brute force is 'for each start, scan forward', window it to O(n). |
| Hash map — index/seen/count | O(1) average membership, counting, and grouping-by-key; the universal 'make it O(n)' lever. | Two-sum (the canonical example), frequency counting, grouping anagrams, detecting cycles via visited-set, memoization. The default optimization step in 40% of easy problems. |
| Prefix sums | Precompute cumulative array so any range sum is O(1) via subtraction; 2D variant for matrix blocks. | Repeated range-sum queries, subarray-sum-equals-k (prefix + hash map), histograms. Whenever a problem repeatedly sums overlapping ranges. |
| Binary search + answer-space search | Search a monotone predicate over sorted data or over the ANSWER itself — 'min capacity to ship in D days' searches [max(items), sum(items)]. | Sorted arrays (obvious), rotated arrays, median-of-two-sorted (search partition), and the disguised form: 'min/max X such that condition(X) holds' — the most-missed interview pattern (Koko-eating, ship-packages). |
| Stack — monotonic | Keep a stack increasing/decreasing; pop when violated — popped elements pair with the violator. | Next-greater-element, largest-rectangle-in-histogram, daily-temperatures, valid-parentheses. Whenever a question is 'nearest element to the left/right bigger/smaller than me'. |
| Linked list — fast/slow pointers | Two speeds on a chain: meeting proves a cycle; midpoint found when fast hits the end. | Cycle detect (Floyd), find midpoint, find k-th from end (or reverse in place), merge-two-sorted-lists. The standard for 'no extra memory' list problems. |
| Heap / priority queue | O(log n) insert/extract of the extreme element; top-k maintained in O(n log k) with a bounded heap. | k-largest/smallest, k-way merge (merge-k-lists), scheduling with deadlines, Dijkstra/A* frontier, streaming median (two heaps). Whenever 'k' appears with n large. |
| Binary tree traversal + BFS/DFS | DFS (stack/recursion) for path/depth/subtree problems; BFS (queue) for level-order and shortest-unweighted-path. | Tree: depth, diameter, LCA, serialize, 'flatten'. Graph: BFS is THE shortest path for unweighted edges; DFS for connectivity, cycles, topological order. |
| Backtracking — choose/explore/unchoose | Systematic exhaustive search with pruning: build candidates, recurse, undo the choice. O(2^n) or O(n!) worst case — fine for n ≤ 20. | Subsets/permutations/combinations, N-queens, sudoku, word-search, palindrome partitioning. Any 'enumerate ALL valid arrangements' requirement. |
| Dynamic programming | Overlapping subproblems + optimal substructure: define state, write recurrence, memoize (top-down) or tabulate (bottom-up). | 'Count the number of ways', 'min/max cost to reach', 'is it possible' — with choices at each step. The largest interview family: knapsack, LIS/LCS/Levenshtein, stock-trades, coin-change, grid paths. |
| Graph modeling + Dijkstra/Bellman-Ford | Weighted shortest paths: Dijkstra (greedy + heap, non-negative, O(E log V)), Bellman-Ford (relax V-1 times, handles negatives, detects cycles). | Dijkstra is the default for weighted-shortest-path; BF when negatives or you need cycle detection via relaxation. Networks, routing, scheduling with costs. |
| Topological sort (Kahn's) | BFS over in-degrees in a DAG — vertices emerge in dependency order; a leftover cycle is detected for free. | Build systems, course schedules, dependency resolution, 'tasks with prerequisites'. The moment a problem says 'dependencies' or 'must come before', it's Kahn's. |
| Union-Find (DSU) | Amortized ~O(1) (inverse-Ackermann) merge + query of disjoint sets, with path compression + union by rank. | Connectivity queries, Kruskal MST, 'merge accounts', counting islands under mutations, redundant-connection. The structure for 'are these connected NOW' vs BFS's 'reachable'. |
| Trie (prefix tree) | Character-indexed tree storing strings by shared prefixes; O(L) insert/search/prefix query. | Autocomplete/prefix search, word-dictionary with wildcards, IP routing, word-search-II (prune board walk), multi-pattern matching. |

## Idiomatic Patterns

**Two pointers + hash — the canonical interview opener (Two Sum, sorted)**

```python
def two_sum_sorted(nums: list[int], target: int) -> tuple[int, int] | None:
    lo, hi = 0, len(nums) - 1
    while lo < hi:                              # convergence invariant
    # (sorted: sum too big -> move hi down; too small -> move lo up)
        s = nums[lo] + nums[hi]
        if s == target:
            return lo, hi
        if s < target:
            lo += 1
        else:
            hi -= 1
    return None

# Contrast the unsorted version: hash map of value->index, O(n) time
# O(n) space. Saying BOTH out loud, with the trade, is the interview
# point: sorted input buys O(1) space; unsorted buys nothing unless
# you pay in memory.
```

**Sliding window — the invariant is the whole algorithm**

```python
def longest_unique_substring(s: str) -> int:
    seen: dict[str, int] = {}   # last index of each char
    best = left = 0
    for right, ch in enumerate(s):
        if ch in seen and seen[ch] >= left:   # dup inside window
            left = seen[ch] + 1                # shrink past the dup
        seen[ch] = right                       # expand
        best = max(best, right - left + 1)
    return best

# Structure of every window problem: (1) state that the window must
# satisfy, (2) expand right unconditionally, (3) restore the state by
# moving left, (4) record at each step. Get the invariant sentence
# right and the code writes itself; get it wrong and you patch
# edge cases forever.
```

**Binary search on the ANSWER — the pattern people miss**

```python
def min_eating_speed(piles: list[int], hours: int) -> int:
    def feasible(k: int) -> bool:        # monotone predicate in k
        return sum(-(-p // k) for p in piles) <= hours   # ceil

    lo, hi = 1, max(piles)               # search space: the ANSWER
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid                     # keep mid; try smaller
        else:
            lo = mid + 1                 # infeasible; go bigger
    return lo

# The tell: 'minimize X such that a condition on X holds'. When you
# see it, you are not searching an array — you are searching the
# answer space, which is sorted by the predicate's monotonicity.
# Same skeleton: ship-packages, split-array-largest-sum, painters.
```

**Monotonic stack — next greater element, in one pass**

```python
def next_greater(nums: list[int]) -> list[int]:
    res = [-1] * len(nums)
    stack: list[int] = []                    # indices, values decreasing
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:  # x resolves them
            res[stack.pop()] = x
        stack.append(i)
    return res

# Why it's O(n): every index is pushed once and popped once — the
# amortization argument IS the complexity proof interviewers want
# you to state. Histogram-largest-rectangle and daily-temperatures
# are this exact algorithm with different 'resolve' actions.
```

**Backtracking with pruning — subsets template**

```python
def subsets(nums: list[int]) -> list[list[int]]:
    out: list[list[int]] = []
    def backtrack(start: int, path: list[int]) -> None:
        out.append(path[:])               # record every node, not just leaves
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue                   # prune: skip dup branches
            path.append(nums[i])           # choose
            backtrack(i + 1, path)         # explore
            path.pop()                     # UNCHOOSE — the contract
    backtrack(0, [])
    return out

# The three-line choose/explore/unchoose rhythm is identical across
# permutations, combinations, N-queens, sudoku. Interviewers check the
# undo step: a missing unchoose leaks state across branches and
// produces subtly-wrong enumerations that pass half the tests.
```

**DP — state, recurrence, base, order. Coin change shown in 4 lines of thinking**

```python
def coin_change(coins: list[int], amount: int) -> int:
    INF = float("inf")
    dp = [0] + [INF] * amount          # dp[x]: min coins to make x
    for c in coins:                    # order: coin-outer for
        for x in range(c, amount + 1):   # combinations (order-free)
            dp[x] = min(dp[x], dp[x - c] + 1)
    return dp[amount] if dp[amount] != INF else -1

# The 4-step framing to narrate: (1) STATE — 'min coins for amount x'
# (the thing that varies), (2) RECURRENCE — dp[x] = dp[x-c] + 1 for
# each coin, (3) BASE — dp[0]=0, (4) ORDER — iterate x so deps are
# done first. Note the loop-order subtlety: coin-outer counts
# combinations; index-outer counts permutations (322 vs 377's cousin
# — the classic follow-up trap).
```

**Graph shortest path — BFS (unweighted) vs Dijkstra (weighted)**

```python
import heapq

def bfs_shortest(adj: dict[int, list[int]], src: int) -> dict[int, int]:
    dist = {src: 0}
    q = [src]
    while q:
        u = q.pop(0)
        for v in adj[u]:
            if v not in dist:            # first visit = shortest (unweighted)
                dist[v] = dist[u] + 1
                q.append(v)
    return dist

def dijkstra(adj: dict[int, list[tuple[int, int]]], src: int) -> dict[int, int]:
    dist = {src: 0}
    pq = [(0, src)]                      # (cost, node)
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, float("inf")):    # stale entry: skip
            continue                          # the lazy-deletion idiom
        for v, w in adj[u]:
            nd = d + w
            if nd < dist.get(v, float("inf")):
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist

# The one-line difference worth saying: BFS deque-order guarantees
# first-touch = optimal ONLY when all edges weigh the same; the
# moment weights differ you need the heap. And Dijkstra's greedy
# settle-in order is exactly why negative edges break it (settled
# nodes never re-open) — which is Bellman-Ford's reason to exist.
```

**Union-Find with the two optimizations — write it once, reuse forever**

```python
class DSU:
    def __init__(self, n: int):
        self.parent = list(range(n))
        self.rank = [0] * n
        self.components = n          # free cycle/island counting

    def find(self, x: int) -> int:
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:   # path compression (2nd pass)
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a: int, b: int) -> bool:  # returns False if already joined
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra              # union by rank
        self.parent[rb] = ra
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        self.components -= 1
        return True

# Amortized O(α(n)) ≈ O(1) per op — cite inverse-Ackermann and note
# 'amortized' matters: a single find CAN be O(n) before compression
# does its work. Use it when connectivity is queried BETWEEN merges
# (BFS answers it once per snapshot, DSU answers it continuously).
```

## Common Pitfalls

1. **Coding before working an example** — *Symptom:* Solution 'looks right', fails edge cases (empty, single-element, all-duplicates), and you discover the off-by-one while the interviewer watches. *Fix:* The protocol: restate → example by hand → brute force + complexity aloud → optimize → code → test with the worked example. The example-by-hand step catches half of all bugs before they exist.
2. **Confusing average and worst case (or forgetting the word 'amortized')** — *Symptom:* You call a hash map 'O(1)' and the interviewer asks about adversarial inputs; or you call quicksort 'O(n log n)' without 'average'. *Fix:* Precision: hash ops are O(1) AVERAGE, O(n) worst (collisions); quicksort is O(n log n) average, O(n²) worst — hence introsort's heapsort fallback in stdlibs. Amortized = averaged over a sequence of ops (DSU, dynamic array append), not per-op.
3. **Off-by-one in binary search boundaries** — *Symptom:* Infinite loop on two-element ranges or missing the answer at an endpoint; you patch with random <= vs < and hope. *Fix:* One canonical form, never improvised: while lo < hi, mid = (lo+hi)//2, feasible → hi = mid else lo = mid + 1, answer = lo. The invariant: answer ∈ [lo, hi]; termination because the range strictly shrinks. Also: 2-element ranges are THE test case to trace.
4. **Forgetting the unchoose step in backtracking** — *Symptom:* Path state leaks between branches: subsets contain items from sibling branches; results are duplicated or nonsense-union. *Fix:* Every choose has a matching undo immediately after recursion returns: path.append() … path.pop(). Symmetry is the invariant; if you mutate anything else (a counter, a used[] flag), un-mutate it too.
5. **DP loop order silently changing the problem** — *Symptom:* Coin-change with loop orders swapped counts permutations as combinations (or vice versa); 'ways' answers are subtly wrong by a factor. *Fix:* State the semantic you need: order-free → iterate items outer, capacity inner; order matters → capacity outer, items inner. For knapsack 0/1, iterate capacity DOWNWARD so each item is used at most once. This one loop-order fact is the most common hard-to-see bug in DP interviews.
6. **Recursion without a memo (or stack overflow without a note)** — *Symptom:* Fibonacci/LIS written with plain recursion — O(2^n); interviewer asks 'what's the complexity?' and the honest answer indicts the code. *Fix:* Two options: @lru_cache/memo dict (top-down; the quick fix) or tabulation (bottom-up; the production form). Mention Python's recursion limit (~1000 default) and convert to iterative when depth can exceed it. Overlapping subproblems is the reason you memoize at all — say that phrase.
7. **Using BFS on weighted graphs (or Dijkstra with negatives)** — *Symptom:* Shortest-path answers are wrong but plausible-looking; or Dijkstra loops forever / gives wrong answers with negative edges. *Fix:* Unweighted → BFS. Non-negative weights → Dijkstra. Negative edges → Bellman-Ford (and detect negative cycles: V-th relaxation still improves). If all edges are equal you don't need a heap — say the simplification explicitly.
8. **Rediscovering stdlib structures in production code** — *Symptom:* A hand-rolled trie/balanced-tree in app code — 300 lines with bugs, replacing a 1-line stdlib call or an index that the DB already maintains. *Fix:* Interview != production: in real code, hash maps, sorts, binary search, and heaps cover ~95% of needs — reach for the language/DB's built-ins first. The DSA skill pays off as knowing when you're BEYOND the stdlib, not as license to rebuild it.

## Production / Interview Quick Reference

- Complexity budget by constraint: n ≤ 20 → O(2ⁿ) ok (backtracking); n ≤ 10³ → O(n²); n ≤ 10⁵ → O(n log n) or O(n); n ≤ 10⁷ → O(n); beyond → O(n) with tight constants or O(log n)/O(1) per query (precompute).
- Big-O of the canon: hash map O(1)ᵃᵛᵍ lookup; balanced BST/sorted+bs O(log n); heap push/pop O(log n), peek O(1); sort comparison O(n log n) (and that's a lower bound for general sorting); DSU ~O(α(n)) amortized.
- Stable sorts preserve equal-key order: mergesort (stable) vs quicksort/heapsort (unstable). Timsort = mergesort+insertion hybrids — Python/Java's default; stdlib 'introsort' = quicksort falling back to heapsort at depth.
- The graph canon in one line each: BFS = unweighted shortest; DFS = connectivity/cycles/articulation; Dijkstra = weighted non-negative shortest; Bellman-Ford = negative edges + cycle detection; Floyd-Warshall = all-pairs O(V³); Kruskal+DSU / Prim = MST.
- DP families by problem phrase: 'count ways' → combinatorial DP; 'min cost' → optimal path DP; 'can you reach' → boolean DP; 'longest common/substring' → 2D LCS; 'pick items under capacity' → knapsack; 'sequence with property' → LIS-family.
- Two-heap trick for streaming median: max-heap of lower half, min-heap of upper half, rebalance so sizes differ ≤ 1 — median at the roots in O(log n) per insert.
- Fast/slow pointer: meets inside L nodes of cycle start after μ steps; meeting point advanced with one reset to head meets at cycle start (Floyd's cycle-finding, the 'why' most can't give).
- Prefix-sum trick: subarray-sum-k = count of (prefix[j] − k) seen before → hash map of prefix counts. Turns O(n²) scans into O(n).
- Top-k: bounded heap of size k gives O(n log k) and O(k) memory — strictly better than sort-then-slice O(n log n) when k << n; quickselect gives average O(n) if you only need the k-th element, unordered.
- Amortized ≠ average: dynamic array append is amortized O(1) (doubling spreads cost over the sequence); quicksort is average O(n log n) over input order. Interviewers test whether you know the difference.
- Recursion → stack: every call is a frame; depth O(tree height) space — 'O(1) space' recursive DFS claims are WRONG, it's O(h). Only explicit-stack BFS/DFS is O(1) auxiliary beyond the structures themselves.
- Bit manipulation staples: x & (x−1) drops lowest set bit (popcount, power-of-two check: x > 0 and x & (x−1) == 0); XOR is its own inverse — find-the-unique-number among pairs.
- The 'interview math' to keep loaded: log₂(10⁶) ≈ 20; 2²⁰ ≈ 10⁶; 10! ≈ 3.6M; 2ⁿ vs n! crossover ~n=10-ish for feasibility; n log n for n=10⁵ ≈ 1.7M ops — 'fits in a second comfortably'.

## Go Deeper

- [CLRS (Cormen, Leiserson, Rivest, Stein)](https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/) — The canonical reference — proofs, invariants, and the DP/graph chapters interviewers draw from.
- [Grokking Algorithms (Bhargava)](https://www.manning.com/books/grokking-algorithms) — The gentlest correct introduction; ideal refresh before interviews, with the Big-O mental model done right.
- [Algorithm Design Manual (Skiena)](https://www.algorist.com/) — The best 'which algorithm do I pick' catalog — the war-stories sections teach pattern recognition by constraint.
- [NeetCode roadmap](https://neetcode.io/roadmap) — The curated pattern-ordered problem set — two-pointer through DP — with video explainers; the de facto interview syllabus.
- [LeetCode Top Interview Questions](https://leetcode.com/studyplan/top-interview-150/) — The actual interview pool, tagged by company frequency; practice on the frequency-sorted list, not random problems.
- [Visualgo](https://visualgo.net/en) — Visual, step-by-step animations of every core algorithm — the fastest way to internalize heap/Dijkstra/DSU mechanics.
- [USACO Guide](https://usaco.guide/) — Competition-grade depth in free text: segment trees, sparse tables, and the amortization proofs beyond interview level.
- [CP-algorithms](https://cp-algorithms.com/) — The reference for the beyond-interview canon: BIT/Fenwick, segment trees, string hashing, KMP, suffix structures — precise and proof-linked.

## Data Types Deep Dive

### Primitives

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Dynamic array (list/vec) | Amortized O(1) append via geometric doubling; O(1) index; O(n) middle insert/delete. | Default container everywhere. The doubling amortization is the textbook amortized-analysis example. |
| Singly/doubly linked list | O(1) insert/delete GIVEN a node reference; O(n) access by index; doubly adds backlinks and prev-iteration. | LRU caches (hash + list hybrid), queues/deques, O(1) removal of known elements. Rarely the right answer vs dynamic arrays — say why you chose it. |
| Hash map/set | O(1) average insert/lookup/delete by hash; no order guarantees; O(n) worst-case collisions. | The universal accelerator: membership, counting, grouping, memo tables, seen-sets. |
| Balanced BST / ordered map | O(log n) insert/delete/rank/range; keys stay ordered — floor/ceiling/predecessor queries. | Ordered data with mutations: leaderboards, time-windowed events, interval endpoints. 'I need sorted AND dynamic' is the trigger phrase. |
| Heap (priority queue) | O(log n) push/pop of extreme, O(1) peek; NO efficient arbitrary search or ordered iteration. | Top-k, k-way merge, Dijkstra/A* frontier, schedulers, streaming median (two-heap trick). |

### Collections

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Stack (LIFO) | O(1) push/pop at one end; reverses order naturally; recursion's explicit form. | Matching brackets, monotonic-next-greater, DFS, undo histories, expression evaluation (RPN). |
| Queue (FIFO) / deque | O(1) at both ends (deque); BFS frontier; sliding-window maxima with a monotonic deque. | BFS, level-order, rate-limiters, work queues, the deque-monotonic window trick. |
| Trie | Shared-prefix tree over strings; O(L) ops; walks all keys with a common prefix. | Autocomplete, dictionaries with wildcard search, multi-pattern matching, IP routing tables. |
| Graph (adjacency list/matrix) | List: O(V+E) space, iterate neighbors O(deg); matrix: O(V²) space, O(1) edge query. | List is the default for sparse (most real graphs); matrix for dense or when you need O(1) edge tests (Floyd-Warshall). |
| Disjoint set (DSU) | Near-O(1) amortized union/find with compression+rank; counts components as a byproduct. | Incremental connectivity, Kruskal, merging accounts, island-counting under mutations. |

### Custom types

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Segment tree / BIT (Fenwick) | O(log n) range query + point update over an array; lazy propagation for range UPDATES. | Beyond-interview but production-relevant: dynamic range sums/mins under updates (analytics, computational geometry, DB indexes are cousins). |
| LRU cache (hash + doubly-linked list) | O(1) get/put with eviction of least-recently-used — the canonical hybrid-structure design question. | The single most-asked 'design a data structure' interview question; also the real shape of memo caches and CDNs. |
| Bloom filter | Probabilistic membership: never false-negative, tunable false-positive rate k/m ratios; no deletion in the base form. | Pre-cache filters, 'have I seen this' at scale; the standard answer to 'reduce lookups on a hot path' in system-design follow-ups. |

## Operators & Expressions

| Syntax | Behavior | When to use |
| --- | --- | --- |
| O(·) / Θ(·) / Ω(·) | Upper / tight / lower asymptotic bounds — growth as n → ∞, constants dropped. | Say Θ when you can prove it (both bounds); 'O(n log n) average' for quicksort-style caveats. Mixing O with Θ casually is a small red flag. |
| Master theorem: T(n)=aT(n/b)+f(n) | Splits + combine cost → closed form: compare f with n^(log_b a) for the three cases. | Merge/divide recurrences (mergesort T(n)=2T(n/2)+O(n) → Θ(n log n)); interviewers occasionally ask for it by name. |
| Amortized analysis (aggregate / potential) | Cost averaged over a worst-case SEQUENCE, not a single op — doubling arrays, DSU, monotonic stack. | Justifying 'O(1) append' or 'O(n) total pops': every element pushed once and popped once, so the loop's total is linear. |
| Invariants | A property that holds before/after every iteration — the correctness argument you state while coding. | Binary search (answer ∈ [lo,hi]), sliding window (window valid), two pointers (sum between pointers bounds the answer), DP (dp[x] = optimal for x). Say the invariant out loud; it's the senior signal. |
| Exchange argument | Proof that any optimal solution can be transformed into the greedy's choice without loss — the why behind greedy correctness. | Interval scheduling, Huffman, Dijkstra: 'if a better solution disagreed with greedy, swap the first difference — no worse.' The proof greedy interviews actually want. |
| Pigeonhole / counting arguments | n+1 items in n boxes → a repeated item; constraints force collisions. | Cycle detection in O(1) space (Floyd), finding duplicates, the n+1-ints-in-range-n family, hashing worst-case bounds. |

## Input / Output

**Fast input parsing — competitive/interview boilerplate that actually matters**

```python
import sys

def read_ints() -> list[int]:
    # 10x faster than input() line-by-line at scale; fine at interview size
    return list(map(int, sys.stdin.buffer.read().split()))

def solve() -> None:
    data = read_ints()
    n, m = data[0], data[1]
    edges = zip(data[2::2], data[3::2])   # pairwise adjacency
    adj: dict[int, list[int]] = {i: [] for i in range(1, n + 1)}
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    # ... algorithm here

# The real interview lesson is the one below, not the parsing:
def echo_answer(res) -> None:
    sys.stdout.write("\n".join(map(str, res)) + "\n")  # ONE write, not N prints

# I/O is rarely the point in interviews, but in code-timed platforms
// it decides TLE vs AC on the same algorithm — worth 30 seconds of
// your toolkit, and a nice detail to mention unprompted.
```

**Serialize/deserialize a binary tree — the traversal-pair round-trip**

```python
def serialize(root) -> str:
    out: list[str] = []
    def walk(node) -> None:
        if node is None:
            out.append("#")
        else:
            out.append(str(node.val))
            walk(node.left)
            walk(node.right)
    walk(root)
    return " ".join(out)

def deserialize(data: str):
    tokens = iter(data.split())
    def build():
        tok = next(tokens)
        if tok == "#":
            return None
        node = TreeNode(int(tok))
        node.left = build()
        node.right = build()
        return node
    return build()

# The interview point: preorder alone + null markers is UNAMBIGUOUS
// (the exact claim you must be able to defend); inorder alone is NOT
// (two trees share an inorder). DFS with explicit nulls beats BFS-
// level serialization for code simplicity and for this argument.
```

## Loops & Iteration

**Iterative DFS with explicit stack — when recursion depth is a risk**

```python
def dfs_iterative(adj: dict[int, list[int]], src: int) -> list[int]:
    seen = {src}
    stack = [src]
    order = []
    while stack:
        u = stack.pop()
        order.append(u)
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return order

# Two facts to state: (1) this visits in a DIFFERENT order than
# recursive DFS (stack reverses children) — fine for connectivity,
// wrong if the problem is order-sensitive (use index-ordered pushes);
// (2) recursion depth is O(V) stack frames — the silent reason
// 'recursive DFS on a 10⁵-node path' fails with RecursionError in
// Python (default limit ~1000).
```

**Multi-source BFS — the pattern hiding in 'rot' and 'escape' problems**

```python
from collections import deque

def rotting_oranges(grid: list[list[int]]) -> int:
    R, C = len(grid), len(grid[0])
    q = deque((r, c) for r in range(R) for c in range(C) if grid[r][c] == 2)
    dist = {(r, c): 0 for (r, c) in q}
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1:
                grid[nr][nc] = 2
                dist[(nr, nc)] = dist[(r, c)] + 1
                q.append((nr, nc))
    return max(dist.values(), default=0) if all(
        v != 1 for row in grid for v in row) else -1

# The tell: 'start from EVERY X simultaneously' → seed the queue with
// all sources at distance 0 instead of running BFS n times and
// min-ing results. One BFS, all sources — O(mn) once, not n times.
```

## Functions & Callables

**comparator / key functions — sort anything by your own rule**

```python
from functools import cmp_to_key

# Stable multi-key sort with mixed directions: by freq desc, then len asc
def rank_words(words: list[str]) -> list[str]:
    freq = Counter(words)
    return sorted(words, key=lambda w: (-freq[w], len(w), w))

# When keys can't be expressed as tuples (pairwise comparison logic):
def interval_cmp(a: tuple[int, int], b: tuple[int, int]) -> int:
    return a[1] - b[1] if a[1] != b[1] else a[0] - b[0]   # -1/0/+1

intervals = sorted(intervals, key=cmp_to_key(interval_cmp))

# Three facts: (1) Python sorts ascending with ties stable — exploit
// stability by sorting on secondary keys FIRST (radix-sort trick);
// (2) functools.cmp_to_key adapts old-style comparators — the bridge
// when tuple keys don't express your rule; (3) an invalid comparator
// (inconsistent ordering) crashes modern runtimes (Timsort detects
// it) — don't hand-roll sloppy cmps.
```

**memoize properly — hashable keys, or the idempotent cache**

```python
from functools import lru_cache

def lattice_paths(m: int, n: int) -> int:
    @lru_cache(maxsize=None)          # args must be hashable (they are)
    def paths(r: int, c: int) -> int:
        if r == 0 or c == 0:
            return 1                    # edge: single path along border
        return paths(r - 1, c) + paths(r, c - 1)
    return paths(m, n)

# Watch-outs worth voicing: (1) unhashable args (lists) need tuples
// or manual dict-memo keyed on converted args; (2) recursion depth
// still applies — for m,n up to 10³ tabulate instead; (3) lru_cache
// on methods pins self, a memory leak pattern in long-lived objects
// (use a module-level function with explicit state args).
```

## Error Handling

**Boundary conditions — the checklist that catches the bugs before submission**

```python
def binary_search_edge(a: list[int], target: int) -> int:
    # find LEFTMOST index of target (or insertion point) — canonical form
    lo, hi = 0, len(a)               # note: hi = len, half-open [lo, hi)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo                          # first index with a[i] >= target

# Trace these on ANY boundary bug — they are the full failure atlas:
# empty a: lo=hi=0, return 0. Single element hit/miss. Target smaller
# than all: return 0. Target larger than all: return len(a). Duplicates
# of target: leftmost (because '==' folds into hi=mid). The 2-element
// range is the loop-termination check: mid=(0+1)//2=0, either branch
// shrinks — no infinite loop. Trace it aloud in the interview; it's
// 60 seconds that buys total credibility.
```

## Concurrency Model

**Parallel-friendly algorithms — why mergesort parallelizes and quicksort resists**

```python
from concurrent.futures import ProcessPoolExecutor

def parallel_mergesort(xs: list[int], depth: int = 0) -> list[int]:
    if len(xs) <= 1:
        return xs
    mid = len(xs) // 2
    if depth < 2:                      # fork only near the top
        with ProcessPoolExecutor() as ex:
            left = ex.submit(parallel_mergesort, xs[:mid], depth + 1)
            right = ex.submit(parallel_mergesort, xs[mid:], depth + 1)
            return merge(left.result(), right.result())
    # leaf level: sequential fast path
    return merge(parallel_mergesort(xs[:mid]), parallel_mergesort(xs[mid:]))

# The interview point is structural, not this code: mergesort's split
// is data-independent (perfect balanced fork — Θ(n log n) with easy
// span O(log² n)); quicksort's partition is sequential per level
// (the pivot serializes) — hence its parallel variants switch to
// sample/3-way partitions. 'Which canonical algorithms parallelize
// well' = divide-independence of the subproblems, and that's also why
// parallel reduction (sum/max) is trivial and graph DP is not.
```

## Testing Patterns

**Testing an algorithm implementation — properties over examples**

```python
import random, pytest

def test_binary_search_against_linear(a: list[int], target: int) -> None:
    # PROPERTY: matches the naive reference on every case
    expected = next((i for i, x in enumerate(a) if x >= target), len(a))
    assert binary_search_edge(a, target) == expected

@given(st.lists(st.integers(), min_size=0, max_size=50),
       st.integers())
def test_bsearch_prop(list_, t):
    a = sorted(list_)
    test_binary_search_against_linear(a, t)

# The testing pyramid for algorithms: (1) hand examples including the
// boundary atlas (empty/one/dup/ends), (2) property tests against a
// naive reference — the strongest form for pure functions, (3) edge
// generators for structures (degenerate trees = linked lists: 1k
// nodes = stack overflow = found by test, not by prod). Property-
// based testing IS the amortized debugging of algorithm code.
```

## Performance Tuning

- Python constant factors: dict/list ops ~50-100ns; a tight 10⁷-op loop ~1-3s — Python is ~30-100x slower than C for the same algorithm; re-derive feasibility (n log n at n=10⁵ is fine; O(n²) at 10⁵ = 10¹⁰ ops = minutes, dead).
- PyPy vs CPython: JIT closes most of the 30-100x for numeric loops — the pragmatic switch before rewriting in C/C++/Rust.
- Data layout beats micro-optimization: array-of-structs vs struct-of-arrays changes cache behavior — the real reason row-major iteration on 2D arrays (i outer, j inner) is 2-10x faster than column-major in naive languages.
- Avoid O(n) hidden costs in loops: string concatenation in a loop (use join), list.pop(0) (use deque), `in` on lists (use sets), sum() in inner loops (prefix sums).
- Memoization trade: memory O(states) — coin-change amount 10⁶ with table is 8MB (fine), LCS on two 10k strings is 10⁸ cells (dead: use O(min) rolling rows — the classic DP space optimization).
- Rolling-row DP: any DP whose transition only reads the previous row compresses O(nm) memory to O(min(n,m)) — know it, apply it unprompted, and mention it as the standard LCS/Levenshtein memory fix.

## Ecosystem & Tooling

| Tool | Purpose | Category |
| --- | --- | --- |
| [Python bisect](https://docs.python.org/3/library/bisect.html) | Binary search on sorted lists (insort/left/right) — never hand-roll in production. | stdlib |
| [Python heapq](https://docs.python.org/3/library/heapq.html) | Min-heap with nlargest/nsmallest for top-k — the O(n log k) primitive. | stdlib |
| [collections (deque/Counter)](https://docs.python.org/3/library/collections.html) | O(1) queues and counting — BFS and frequency patterns in one import. | stdlib |
| [functools.lru_cache](https://docs.python.org/3/library/functools.html) | Memoization decorator — top-down DP in one line. | stdlib |
| [itertools](https://docs.python.org/3/library/itertools.html) | Combinatoric enumeration (product, permutations, combinations) — backtracking's declarative cousins. | stdlib |
| [networkx](https://networkx.org/) | Graph algorithms library — Dijkstra, centrality, flows for real code, not interviews. | graph |
| [LeetCode / NeetCode](https://leetcode.com/) | The interview practice standard — pattern-ordered problem sets. | practice |
| [Visualgo](https://visualgo.net/en) | Animated algorithm visualizations — fastest way to cement mechanics. | learning |

## Version History

| Version | Year | Highlight |
| --- | --- | --- |
| Foundations | 1950 | Quicksort/mergesort lineages begin; Turing/Knuth formalize analysis. |
| CLRS canon | 1990 | CLRS 1st edition sets the academic syllabus — the DP/graph chapters still structure modern interviews. |
| Skiena's war stories | 1998 | Algorithm Design Manual reframes the field as practical pattern-selection, not proofs. |
| Online judges | 2000 | Online judges (Topcoder/spoj) industrialize problem practice — LeetCode inherits this model. |
| FAANG interview standardization | 2010 | DSA screens become the norm; Cracking the Coding Interview codifies the 20-question canon. |
| Pattern-based learning | 2018 | NeetCode/Blind-75-style pattern grouping replaces random grinding — 'the 25 patterns' era. |
| Post-LLM interviews | 2025 | Companies shift toward applied problem-solving and debugging; DSA remains the first-round gate — now with AI-assisted coding accepted at some shops, basics still verified live. |
| Current state | 2026 | Hybrid reality: pattern fluency still opens doors; system design + practical coding weight grows at senior levels. |

## Interview Hot Questions

1. **How do you approach a problem you've never seen before?** *(easy)*

   Constraint decode first: read the bounds — n ≤ 20 permits exponential; n ≤ 10⁵ forbids O(n²) — that's a complexity budget, and usually only 2-3 structures fit it. Then: restate the problem, work a small example by hand, state brute force + complexity aloud, and only then optimize one axis (time or space). Pattern tells: sorted → binary/two-pointer; k-th/top-k → heap; 'count ways'/'min cost' → DP; dependencies → topological sort; 'nearest bigger' → monotonic stack. The protocol is what's being evaluated as much as the answer.

2. **What's the time complexity of hash map operations, and when do they degrade?** *(easy)*

   O(1) average insert/lookup/delete; O(n) worst case when adversarial keys collide into one bucket (mitigations: randomized/seeded hashing, tree-ified buckets in Java 8+ making worst case O(log n)). Amortized resizing: occasional O(n) rehash spread over the sequence. The senior detail: 'average' here is over hash-quality, not input distribution — and a hostile client CAN engineer collisions unless the hash is keyed per-process. In complexity answers, attach the caveat word (average/worst/amortized) every time; interviewers listen for it.

3. **When would you use a heap vs a balanced BST vs a sorted array?** *(medium)*

   Sorted array: static data — O(log n) search, O(n) inserts (mutation is the dealbreaker). Balanced BST / ordered map: dynamic data needing order queries — floor/ceiling/range/k-th, O(log n) for everything including rank. Heap: when you only ever need the extreme — top-k, schedulers, Dijkstra frontier — O(log n) push/pop, O(1) peek, and smaller constants than trees. The differentiator question to ask back: 'do you need ORDER queries or just the MIN/MAX?' — just-the-extreme always favors the heap; ordered middle-queries force the tree; static everything favors the sorted array plus bisect.

4. **Solve 'minimum eating speed' type problems — what's the pattern?** *(medium)*

   Binary search on the ANSWER, not on the array: 'min X such that feasible(X)' where feasibility is monotone (if speed X finishes in time, any faster does too). Search the answer's domain [1, max(piles)]: lo=1, hi=max, mid → check feasible → hi=mid else lo=mid+1. Complexity O(n log(max)). The tell is the phrase 'minimize the smallest X such that condition holds' — ship-packages, split-array, gas-station distance, painters all share this exact skeleton. The insight to narrate: the predicate's monotonicity is what makes an unsorted concept (speeds) searchable — the answer space is sorted even when the data isn't.

5. **Explain dynamic programming to a junior engineer.** *(medium)*

   DP = recursion + memory when two conditions hold: overlapping subproblems (same state computed repeatedly) and optimal substructure (the best answer to a state is built from best answers to smaller states). Method: (1) define STATE precisely — the minimal tuple of decisions that determines the future ('min coins to reach amount x', 'LCS of suffixes i,j'); (2) recurrence — how a state relates to smaller ones; (3) base cases; (4) evaluation order so dependencies are ready. Then choose top-down (memoized recursion — write fast, easy to verify) vs bottom-up (table — no recursion limit, easier space optimizations like rolling rows). The final line for juniors: if you can write the brute-force recursion, memoizing it is already DP.

6. **Why does Dijkstra fail with negative weights, and what do you use instead?** *(hard)*

   Dijkstra settles nodes greedily — popped = final, never reopened. With a negative edge, a later path through an unsettled node can retroactively beat a settled one; the invariant ('when popped, dist is optimal') requires non-negative weights precisely because paths only ever get longer as you extend them. Negative edges → Bellman-Ford: relax all edges V-1 times (any shortest path has ≤ V-1 edges; a V-th improving relaxation proves a negative cycle). Also usable for cycle detection. All-pairs with negatives → Floyd-Warshall / Johnson. Bonus point: a common real bug is hidden negative edges in cost models (discounts, refunds) quietly corrupting Dijkstra outputs.

7. **Design an LRU cache — walk me through the structure and the operations.** *(hard)*

   Requirements: O(1) get and put, evict least-recently-used. Structure: hash map (key → node) + doubly-linked list ordered by recency, both ends O(1). get: hash lookup, splice node out, re-insert at head (most-recent side); miss → -1. put: present → update + move-to-front; absent → insert at head; if size > capacity → unlink and delete the TAIL node from the map. Total: O(1) everything. Traps to mention: on eviction you must remove from BOTH structures (map leak); thread-safety needs a lock around the splice pair (or make it lock-free-adjacent with a mutex per shard); and the follow-up they always ask — LRU → LFU swap = recency list becomes frequency buckets, still hash + list skeleton. Bonus: name real users (Redis近似LRU采样, memcached, CPU caches with true-LRU variants).

8. **Two sorted arrays, find the k-th smallest element in their union in O(log k).** *(hard)*

   Binary search on the PARTITION: pick i from A and j = k - i from B such that i + j = k and A[i-1] ≤ B[j], B[j-1] ≤ A[i] — then the k-th is max(A[i-1], B[j-1]). Adjust: if A[i-1] > B[j] the i-cut is too far right; else too far left; range [max(0, k - len(B)), min(len(A), k)] on i, log(k) steps. Edge cases (i=0, j=0, i=len(A)) return sentinels -∞/+∞. This is the same partition logic as median-of-two-sorted-arrays (the famous O(log(m+n)) LC-hard) — one skeleton, both problems. If blocked, the fallback ladder: O(k) merge-scan (two pointers, stop at k) — say it first as the baseline, then optimize.

9. **How would you detect a cycle in a directed graph, and in an undirected one?** *(medium)*

   Directed: DFS with three colors (white/gray/black) — a back-edge to a GRAY ancestor is the cycle; equivalently Kahn's topological sort finishes < V nodes iff a cycle exists. Undirected: DFS with parent-tracking (an edge to a visited non-parent node = cycle), or Union-Find — when union(a,b) finds a and b already connected, that edge closes a cycle (O(α(n)) amortized). The distinction that matters: undirected cycle = 'already connected'; directed cycle = 'back edge in the current recursion path' — the same 'visited' set is NOT reusable across the two, and conflating them is the classic bug (directed needs on-path vs ever-visited separation, undirected needs the parent exception).

10. **What's the amortized complexity of dynamic array append, and why?** *(medium)*

   Amortized O(1) — not average, not worst: a single append can be O(n) during a doubling (copy), but the TOTAL over any sequence of n appends is O(n) since total copy work across doublings is 1+2+4+…+n/2 < n. That's aggregate amortized analysis; the potential-method version assigns each element 'credit' to pre-pay its future move. Two details worth adding: shrinking needs the same treatment (shrinking at half-full with hysteresis — 1/4, not 1/2 — or thrashing creates O(n) per-op worst case at the boundary), and the same argument style justifies DSU's α(n) and monotonic-stack linearity — amortized arguments are the general tool, append is just the tutorial example.

11. **When is a greedy algorithm correct, and how do you argue it?** *(hard)*

   Greedy is correct when the problem has the greedy-choice property (a locally optimal choice is compatible with SOME global optimum) plus optimal substructure — proven via the exchange argument: take any optimal solution; if it disagrees with greedy's first choice, swap the optimal's choice for greedy's without degrading the outcome; repeat — the optimal transforms into greedy's solution without loss, so greedy achieves optimum. Examples with the proof shape: interval scheduling by earliest finish time, Huffman coding, Dijkstra, matroid-family problems (the theory that characterizes many provably-greedy settings). The counterexample discipline: when greedy FAILS (coin change with arbitrary denominations like {1,3,4} for 6), show the concrete instance where local choice forecloses the optimum — that flip (exhibit vs proof) is exactly what interviews grade.

12. **What questions do you ask about scale before choosing a data structure in production (not interview) code?** *(medium)*

   Volume and access pattern first: read-heavy-static → sorted array + bisect/DB index; hot key lookups → hash map (and if adversarial keys are possible, ask about DoS via hash collisions); top-k over streams → bounded heap; ordered-with-mutations → balanced tree (usually 'let the DB do it'). Mutation frequency flips the answer: O(n) inserts into a sorted structure is a trap at n > 10⁴ per batch. Concurrency: shared structure → lock granularity or sharding, or pick an immutable/persistent variant. Memory: cache-line behavior at 10⁷+ entries matters (array vs pointer-chasing can be 10x). And the meta-answer interviewers reward: the stdlib/database already implements 95% of what you need — the skill is recognizing the 5% where you actually roll your own (and then you own its tests).

13. **Design the data structures for a leaderboard with dense ranking.** *(hard)*

   Requirements decode: score-updates + top-k queries + rank queries around THE moving element (the 'what rank am I' for the player). Structures: (1) the ordered structure — a balanced BST/skip-list keyed by score (update: O(log n), rank-by-position: O(log n) with the subtree-count augmentation — the order-statistics tree: rank = the count of nodes with key > mine); (2) the bucket approach for game-scale: scores bounded (0-10⁶?) → an array of counts per score (update: O(1), rank: prefix-sum — the Fenwick tree over the score axis: update O(log S), rank O(log S) — the domain-bounded classic: the 'rank = sum of counts above my score' prefix computation); (3) the Redis-tier reality: ZSET (the skip-list + dict underneath: ZADD/ZRANK/ZREVRANGE — the ops discipline: the atomic ZINCRBY for the update, the O(log n) everything else) — the production answer for leaderboards; (4) the tiered/segmented design for 100M players (the too-big-for-one-structure problem: shard by score-band + the approximated top-k (the 'top 100 globally' = the union of per-shard top-100s: the k-way merge tier), approximate ranks for the middle of the pack (the ±1% rank estimate that's fine for UX); (5) the anti-patterns to name: re-sorting on every update (the O(n log n) per update), the DB ORDER-BY-per-request (the naive 'SELECT * ORDER BY score LIMIT 10' at traffic), and the missing 'rank-around-me' case (the dense-rank UX: the top-100 + the user's neighborhood slice — the two-query UX that makes leaderboards feel instant). Interview close: 'bounded scores → Fenwick, unbounded → order-statistics tree, production → ZSET, 100M → shard by band with approximated middles.'

14. **How would you implement an LRU cache in an environment without collections libraries?** *(medium)*

   From primitives: the structure = hash table (for O(1) lookup) + doubly-linked list (for O(1) reordering): the hash maps key → list-node; the list orders by recency (head = most recent: the eviction candidate lives at the tail). The operations: GET — hash lookup → on hit, splice the node out (prev.next = node.next; node.next.prev = node.prev — the O(1) unlink) and re-insert at head → return value; on miss → -1/the fallback. PUT — hash lookup: on hit → update value + move-to-head; on miss → insert at head + hash-write; if size > capacity → evict the TAIL node (unlink + hash-delete: the ONLY eviction point: the 'the tail is the LRU by construction' invariant — say the invariant). The from-scratch details that get probed: (1) the sentinel-head/tail trick (dummy nodes: no null-checks in the splice logic — the bug-surface eliminator); (2) the deletion-from-hash on eviction (forgetting it = the memory leak: the map grows with dead nodes); (3) thread-safety (the whole op under one lock for correctness-first: coarse but correct; the sharded refinement: N caches of capacity/N for contention); (4) the amortization claim: every op touches O(1) pointers — the 'O(1) guaranteed, not amortized' precision (vs hash's amortized-O(1)). Interview close: 'hash for the where, list for the when, sentinel nodes, delete-both-on-evict — and recite the invariant: the list order IS the recency; the tail IS the eviction candidate.'

15. **Given a stream of events, find the top-k heavy hitters with bounded memory. What's the approach?** *(hard)*

   The exact-then-approximate ladder: (1) the exact: a count-hash (key → count) + a size-k heap (the bounded top-k: count-hash O(1) update; the heap maintained lazily — the 'current top-k by count': the heap of size k with the min-count evictions: O(log k) per update) — memory O(distinct keys): FINE when cardinality is moderate (the honest first answer: if distinct keys ≤ 10⁸ and updates ≤ 10⁹, the exact hash+heap at a few GB is just correct — don't approximate a solvable problem); (2) the approximate for unbounded streams: Count-Min sketch (the (1/ε, δ) guarantee: the 2D array of counters hashed by d independent functions: the estimate = MIN across rows (the min-of-noisy-counters: over-counting only (never under), bounded ε·N error: the add-only negatives discipline) + a heap for the top-k (the candidates whose sketches exceed threshold: the sketch itself can't enumerate keys — pair it with a heap fed by the stream); (3) the misra-gries / Space-Saving family (the heavy-hitters specialty: k counters, decrement-all-on-full: the guarantee that every true-freq > N/(k+1) item survives — the small-memory exact-for-threshold case); (4) the sliding-window variants (the expiry problem: the heavy hitter of the last hour, not all-time: the exponential-histogram / windowed-sketch tier). The comparison notes: CMS overestimates only (one-sided error: good for the 'is it above threshold' alarms), Space-Saving bounds the frequency error AND keeps the actual top-k candidates; the exact+heap is O(distinct) memory — always compute whether that's actually a problem first. Interview close: 'exact hash+heap when memory allows; Count-Min (min-of-rows, over-counts bounded) or Space-Saving (k counters, threshold-exact) when cardinality is unbounded — and state the guarantee you need before picking.'

16. **You need to detect duplicate documents at billion scale. Walk through the approach.** *(hard)*

   The ladder from exact to near-duplicate: (1) EXACT duplicates — a content hash (SHA-1/256 of the normalized text: the dedup key: the O(N) single-pass into a hash-set/distributed-set: the trivial tier — normalize first (whitespace/case/Unicode) or 'exact' misses the real dupes); (2) NEAR-duplicates (the real billion-scale problem: the boilerplate/punctuation/reformatting variations): MinHash — the signature construction (k random hash functions → the k minima as the document's sketch: the Jaccard-similarity preservation property (P(two docs share a min) = their Jaccard) → signatures of k=100 ints approximate Jaccard with ~1/√k std) + LSH for the bucketing (the b bands of r rows: the (b, r) tuning = the similarity-threshold curve — similar docs collide into the same bucket with high probability, dissimilar rarely: the candidate-pair generation that avoids all-pairs (the 10¹⁸ pairwise problem → the bucketed candidate set); (3) the SimHash alternative (the cosine-similarity fingerprint: the single 64-bit fingerprint with near-duplicate = Hamming-distance < k: the quick-candidate via the 64-bit split into blocks (the pigeonhole search: k+1 blocks, one must match exactly) — the 'single-fingerprint simplicity vs MinHash's better recall tuning'); (4) the engineering around it: the pipeline (shingle → hash → signature → LSH-bucket → candidate-pairs → exact-Jaccard verification (the verification step: the sketch is the FILTER, the exact check on candidates kills false positives), the distributed tier (the buckets sharded by band-hash: the map-reduce shape: signature-generation embarrassingly parallel, the bucket-join the shuffle step), and the blocklist/dedup-registry persistence (the 'seen-before' service: new-doc → signature-check → the registry lookup). Interview close: 'SHA for exact, MinHash+LSH (bands×rows = the threshold dial) or SimHash (Hamming) for near-dupes, exact-verify on candidates — and shingling choice (word-5-grams) matters as much as the sketch.'

17. **How do the skip-list and B-tree compare, and why do databases use B-trees?** *(hard)*

   Skip-list: the probabilistic layered linked list (each node promoted to level L+1 with p=0.5: the expected O(log n) search via the tower-hopping; the insert/delete = the local pointer surgery with NO rebalancing (the 'no rotation discipline': the property that makes them the lock-friendly structure — CAS-based concurrent skip-lists are the practical reason they exist) + the O(1) expected-space overhead (the level-geometric tower sizes). B-tree: the high-fanout (100-500 children/node) page-shaped tree (the disk-layout-native structure: node = a page: the search depth = 3-4 for billions of rows (the 4-5 IOs-per-lookup story: THE reason) — the tree height IS the disk-IO count), the range-scan superiority (the leaf-chain traversal: the sequential IO pattern databases love), and the rebalancing-locality discipline (the split/merge as the page-level ops). Why databases chose B-trees: (1) the fanout×height = the IO-minimization (a skip list's nodes-per-level hit random pages: the pointer-chasing cache/IO pattern vs the packed-page locality — the 'one page = one node' amortization); (2) the range queries (the leaf chains = the ordered-scan express lane); (3) the mature-concurrency machinery (the latch-coupling/B-link protocols: decades of engineering). Where skip-lists WON: the in-memory concurrent structures (Redis ZSET: the lock-free-friendly pointer ops vs the B-tree's rebalancing) and LSM-adjacent designs. Interview close: 'B-tree = disk-shaped (pages, fanout, leaf-chains), skip-list = memory-shaped (lock-free-friendly, no rebalancing) — the storage medium chose the winner, not the asymptotics (both O(log n)).'

## When to Choose This

- **vs DP vs greedy:** use this — Choices interact: a local choice affects future options — needs state + recurrence; 'count ways/min cost' phrasing.; use that — Provable greedy-choice property: local optimum is always safe (Huffman, interval scheduling, Dijkstra); no state needed. If you can exhibit a counterexample, it was never greedy-eligible.
- **vs BFS vs Dijkstra vs A*:** use this — Unweighted edges — first touch is optimal; deque only, no heap overhead.; use that — Dijkstra: weighted, non-negative, explores by frontier cost. A*: same plus an admissible heuristic steering the frontier — dramatically fewer expansions when a good lower-bound exists (pathfinding, puzzle-solving).
- **vs DFS vs BFS on graphs:** use this — Path existence, connectivity, cycle/back-edge detection, topological sort, anything about structure of one branch — lighter memory on wide graphs.; use that — Shortest path in unweighted graphs, level-order, nearest-X queries — BFS is optimal-distance by construction. Memory: O(depth) vs O(breadth) — deep vs wide graphs flip the cost.
- **vs Memoization vs tabulation:** use this — Top-down: natural recursion + cache; only computes reachable states; easy to write and verify; recursion-limit risk.; use that — Bottom-up: fills a table in dependency order; no recursion-depth issue, amenable to rolling-row space optimization, but computes ALL states (including unreachable) and needs the order derived up front.
- **vs Union-Find vs DFS for connectivity:** use this — Incremental merges with between-merge queries — near-O(1) each, no re-scan.; use that — Static graph, full traversal OK — DFS marks all components in one pass; deletions or edge-removal queries break both (DSU can't un-merge; offline tricks or link-cut territory).

