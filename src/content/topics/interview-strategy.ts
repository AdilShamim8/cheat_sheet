import type { CheatSheet } from "@/lib/types";

const sheet: CheatSheet = {
  slug: "interview-strategy",
  name: "Interview Strategy",
  category: "topics",
  tier: "topic",
  tags: ["interview", "preparation", "negotiation", "behavioral", "system-design", "career", "meta"],
  tagline: "The meta-game — how preparation, communication protocol, and negotiation strategy determine outcomes that raw skill alone doesn't.",
  year: 2015,
  lastUpdated: "2026-12",
  readingTime: 25,
  author: "Field practice (interview loops at major tech cos; 'Decoding the Technical Interview' lineage)",

  tldr: [
    "Interviews are a scored, gameable format with their own rubric — the skill of demonstrating competence is separate from the competence itself, and candidates who treat the format as a craft systematically outperform equally-skilled peers who treat it as a test.",
    "The prep math that works: ~60-80 well-chosen problems covering the 20-25 patterns beat 400 random ones; STAR-format behavioral stories drafted for the 6 common question families; and mock interviews under real conditions (timer, out-loud, someone watching) as the only transfer-validated practice.",
    "The in-room protocol that scores: restate before solving, work an example by hand, state brute force + complexity aloud, narrate while coding, and treat clarifying questions as the actual test's first phase — interviewers grade process signals they can't get from the final code alone.",
    "Negotiation happens before you need it: track your market numbers from the start, never give the first number, always negotiate the full package with competing context, and understand that the written offer's economic value shifts by 20-50% based on the 30 minutes of conversation around it.",
  ],

  mentalModel: {
    title: "The interview is a signal-collection protocol, not an exam",
    body: "Every loop is interviewers trying to collect signals fast: problem-solving, coding fluency, communication, ownership, depth — sampled in 45-minute windows under stress. You aren't answering questions; you're GENERATING observable signals. Once you see it that way, everything follows: the protocol (narrate, check in, restate) exists because silent correct code generates ONE signal while narrated progress generates five; the 'trivial' clarifying questions are the highest-signal-per-second moves available; the behavioral stories are pre-manufactured signal payloads, not improvisations; and the follow-up email/negotiation is the protocol continuing past the room. The candidate who internalizes 'I'm the signal source' stops fearing the exam and starts operating the protocol.",
  },

  constructs: [
    { syntax: "The loop anatomy (screen → onsite → decision)", behavior: "Phone/online screen (1 problem, 45-60 min) → onsite (3-5 rounds: coding, system design, behavioral, domain) → debrief where each interviewer files independent written feedback.", when: "Plan preparation per STAGE: screens reward speed-of-recall on the top-25 patterns; onsites reward depth, design vocabulary, and stamina; the debrief rewards CONSISTENCY — one contradicting round is what kills borderline candidates." },
    { syntax: "The pattern inventory (20-25 core)", behavior: "The recurring problem archetypes: two-pointer, window, binary-search-on-answer, monotonic stack, BFS/DFS, DP families, heap-topk, backtracking, intervals, graphs, trie.", when: "The prep unit — drill patterns until recognition is reflex (constraints → pattern), not individual problems. Recognition is the skill; solving a recognized pattern is mechanics." },
    { syntax: "The constraint-decode habit", behavior: "Read the bounds FIRST: n ≤ 20 → exponential ok; n ≤ 10⁵ → needs O(n log n); 'sorted' → binary/two-pointer; 'k-th' → heap; 'count ways' → DP.", when: "The first 60 seconds of every problem — decode the complexity budget before any code. Interviewers watch for this as the senior signal." },
    { syntax: "STAR stories (behavioral unit)", behavior: "Situation → Task → Action (60% of the words) → Result (quantified) — a 2-minute payload with a measurable ending.", when: "Six prepared stories cover the question families: conflict, failure, deadline, leadership, ambiguity, impact — mapped and reusable across questions." },
    { syntax: "The trade-off conversation (system design)", behavior: "Requirements → estimates → high-level → deep-dive → bottlenecks — where each choice names alternatives and JUSTIFIES with the requirement it serves.", when: "The design interview's engine: 'X vs Y: given the latency requirement, X' — the interviewer is grading the justification chain, not the architecture finale." },
    { syntax: "The question ledger", behavior: "A growing list of questions to ASK interviewers, calibrated to round type — team-specific, process, growth-path.", when: "The final 5 minutes of every round: candidates-with-zero-questions read as unengaged; the questions themselves are signals about seniority and what you care about." },
    { syntax: "Interview rubric axes", behavior: "What loops actually grade: problem-solving, coding quality, communication, autonomy/ownership, depth vs. bluff, culture/behavioral signals.", when: "Prep allocation: most candidates over-invest in one axis (algorithms) and zero-invest communication — the axis that's graded EVERY minute of every round." },
    { syntax: "The negotiation stack", behavior: "Market bands (levels.fyi/comp friends), competing offer as leverage, the full package (base, equity, bonus, sign-on, refresh, level), the always-negotiable assumption.", when: "Post-offer: the 20-50% swing window. The counter's core mechanics — enthusiasm + evidence + a specific number, never the first number given." },
    { syntax: "Recovery protocol (the stuck move)", behavior: "The scripted sequence when stuck: restate constraints → test a smaller case → state the brute force explicitly → ask about the resource trade you're missing.", when: "The differentiator under stress: interviewers grade stuck-behavior heavily — a candidate who degrades gracefully (asks, simplifies, iterates) often outscores one who silently produces a wrong solution." },
    { syntax: "The consistent-narrative spine", behavior: "One career story with 3-4 supporting projects, told identically in every round with consistent numbers and dates.", when: "The debrief cross-check: inconsistencies between rounds read as exaggeration; the spine pre-aligns every storyteller (you) across rooms." },
  ],

  patterns: [
    {
      lang: "text",
      caption: "The coding-round protocol — the 45 minutes, scripted",
      code: `MINUTE 0-5  | CLARIFY (the actual first phase, not a formality)
              "Let me restate... two-pointer example: [walk one]. 
               Constraints? Edge cases: empty? negatives? duplicates?"
              → tests are being graded here: you asking 2-3 sharp 
                questions IS the first scored move.
MINUTE 5-8  | WORK AN EXAMPLE BY HAND (never skip)
              "Input [1,3,7,9], target 10 — trace: ..." 
              → shows method; catches 60% of bugs before they exist.
MINUTE 8-12 | BRUTE FORCE + COMPLEXITY ALOUD
              "Naive: nested loops, O(n²), works for n ≤ 10³. The n 
               ≤ 10⁵ bound means I need O(n log n) or O(n)..."
              → the target is now DERIVED, not guessed.
MINUTE 12-35| CODE, NARRATING
              "Building the seen-map as I go... invariant: ..."
              → say the invariant; write the 2-element trace as a test.
MINUTE 35-40| TEST with the worked example + edge cases
              "Run [1,3,7,9]... now empty, single, all-dup..."
MINUTE 40-45| OPTIMIZE / DISCUSS
              "If memory mattered: sorted-input two-pointer, O(1) space"
              
# The protocol IS what's graded: silent candidates forfeit 3 of 5
// axes. "Thinking out loud" is not a personality trait; it's a 
// scoring strategy you rehearse until it's automatic.`,
    },
    {
      lang: "text",
      caption: "The STAR story template — one story, reusable",
      code: `S (2 sentences): "Payments reconciliation, 3-days/quarter of manual 
   work, and a regulator deadline we were going to miss."
T (1 sentence): "I owned automating it within the quarter."
A (THE BODY — 60% of words, first-person, decisions not activities):
   "The data had 4 sources with no join key. I proposed matching on 
    (amount, timestamp-window) with a confidence score — the team 
    pushed for exact-match only; I built both, showed 92% vs 61% 
    coverage on historical data, and we shipped the hybrid."
R (quantified + the lesson): "Reconciliation went to 20 minutes, 
   audit passed with zero findings, and the matcher became the 
   template for two other pipelines. What I took from it: [lesson]."

# Six of these, indexed by family (conflict/failure/deadline/
// leadership/ambiguity/impact), cover ~90% of behavioral rounds.
// The R must contain a NUMBER and the A must contain a DISAGREEMENT
// you navigated — stories without friction are filler.`,
    },
    {
      lang: "text",
      caption: "The stuck-recovery script (memorize this one)",
      code: `WHEN STUCK, in order, out loud:

1. "Let me restate the constraint I'm working against..." 
   (often the stuck-ness is misremembered constraints)
2. "Let me try a much smaller example..." 
   (n=3 by hand reveals structure the abstract hides)
3. "The brute force is [X]. What specifically makes it too slow?" 
   (names the exact resource — time? memory? — that must improve;
    the improvement often falls out of naming it)
4. "I see two directions: A trades memory for time, B needs sorted 
   input. Which is closer to what you'd expect here?" 
   (COLLABORATE — the interviewer wants to help; letting them is 
    a signal, not a weakness)
5. If still stuck: "I'll implement the brute force first so we have 
   something correct, then optimize." 
   (a working O(n²) + an optimization discussion outscores a 
    blank page with an O(n) idea that never materializes)

# Interviewers deliberately watch stuck-behavior: graceful degradation
// — asking, simplifying, building the fallback — is a top-3 senior 
// signal. Silent thrash is the most common disqualifier.`,
    },
    {
      lang: "text",
      caption: "The system-design round — the opening 10 minutes that decide it",
      code: `1. FUNCTIONAL REQUIRES (3-4, from the prompt): "URL shortener: 
   create short, redirect, optional analytics. Anything else critical?"
2. NON-FUNCTIONAL (drive these OUT): scale ("100M URLs? 10k QPS 
   read?"), latency, consistency ("eventually ok, or read-after-write?"), 
   durability — NUMBERS make these real.
3. ESTIMATE with the numbers: "10k QPS read, 99% → ~120k req/s peak; 
   storage: 100M URLs × ~500B ≈ 50GB + index..."
4. API + data model: "POST /urls → {code}; GET /{code} → 301; table: 
   hash, long_url, owner, expires_at."
5. THE HIGH-LEVEL BOXES (load balancer, app, DB, cache) — THEN 
   the trade-off conversations:
   "Cache: 80% traffic hits ~1% of URLs — read-through LRU, ~99% 
    hit rate... but what about the redirect tail?..."
6. DEEP-DIVE where THEY steer — each component choice framed as 
   "A vs B, given requirement X, A — because..."

# The grading rubric is communication-under-ambiguity: requirements 
// first, numbers early, every choice justified against a stated 
// requirement. Jumping to boxes without requirements is the #1 
// mistake — it reads as reciting a memorized architecture.`,
    },
    {
      lang: "text",
      caption: "The negotiation script — post-offer, verbatim mechanics",
      code: `THE SETUP (before any offer): know your numbers — market band for 
   level/city (levels.fyi + 2-3 real data points from friends), your 
   walk-away, and your target package.

THE FIRST CONTACT (recruiter asks expectations):
   "I'd rather learn about the role first — comp is a later 
    conversation for me. Where is the band for this level?" 
   (NEVER the first number; bands leak 60% of the time.)

THE OFFER CALL: enthusiasm, then specifics:
   "I'm genuinely excited about this team — that's real. To commit, 
    I need to look at total picture: base, equity (vesting + refresh 
    policy), sign-on. I have [other process] at [stage] — can we 
    align on a package that makes this an easy yes?"

THE COUNTER (specific, evidenced, once):
   "For the level and the market — [competitor process] is at X — 
    base $A + sign-on $B gets me to sign this week. Can you get 
    there or near it?"

THE CLOSE: "What's revivable? Sign-on and level are usually more 
   flexible than base." — then SILENCE (let them respond).

# Mechanics that carry all the value: the competing CONTEXT (even a 
// first-round-not-final counts as process), the specific number 
// (not 'can you do better?'), the package view, and never an 
// ultimatum you won't execute. Recruiters expect this; politeness 
// and firmness coexist fine.`,
    },
  ],

  pitfalls: [
    { title: "Grinding volume instead of patterns", symptom: "400 problems solved, new problems still stump — each problem met as a stranger; three months of work, no recognition reflex.", fix: "Pattern-based study: 20-25 archetypes, 3-4 problems each, tagged by CONSTRAINT signal not topic. Test yourself on recognition: read a fresh problem, 60 seconds, name the pattern and its complexity budget — that drill, not more solving, is what generalizes." },
    { title: "Silent coding", symptom: "Technically complete solution, weak feedback: 'hard to tell how they think.' The debrief has no evidence — silence forfeits the communication axis entirely.", fix: "Narrate as protocol: restate, example, brute-force, complexity, invariant-while-coding. Rehearse out loud ALONE until it's automatic — the skill is articulation while typing, which is trainable but never spontaneous." },
    { title: "Skipping the example-by-hand step", symptom: "Code written from the abstract idea; off-by-one and boundary bugs found at review, eating the optimization window; interviewer watches debugging instead of design.", fix: "60-120 seconds on a small example BEFORE coding — it catches most bugs pre-natal and demonstrates method. The trade is 2 minutes of tracing for 10 minutes of not debugging under observation." },
    { title: "Blank-page panic when the pattern isn't recognized", symptom: "Unknown problem → freeze → 20 minutes of silent thrash → a wrong solution rushed at minute 40; loop ends in the candidate's head, not the room.", fix: "The recovery script (restate → smaller case → brute force → ask). The interview grades the degrade, not just the solve: a correct O(n²) plus a well-articulated optimization path consistently outscores the blank page or the panic answer." },
    { title: "Behavioral rounds improvised", symptom: "STAR-shaped rambling, no numbers, no friction in the story; 'tell me about a conflict' answered with a team-level 'we did' with no first-person decisions.", fix: "Six pre-drafted stories (conflict, failure, deadline, leadership, ambiguity, impact), each 2 minutes, quantified result, a navigated disagreement in the middle. Draft → trim → rehearse aloud → keep them in a doc. 90% of behavioral questions are rephrasings of these six." },
    { title: "First number given (the comp anchor trap)", symptom: "Recruiter's early 'what are you expecting?' answered with a number; the entire negotiation anchors there, typically 10-20% under what the band would have borne.", fix: "Deflect politely and reverse: 'I'd rather understand the role first — where is the band for this level?' You lose nothing by asking; bands leak; if pressed, give a process ('in final rounds at X') not a number." },
    { title: "The 'strongly held' mistake in design rounds", symptom: "Architecture defended without trade-offs; interviewer's probes met with repetition instead of re-scoping; reads as recitation under pressure.", fix: "Every claim carries its trade: 'this buys X at the cost of Y; given requirement Z I'd take it — if Z changes, flip.' When probed hard: 'fair — let me re-scope: if the requirement is actually A, then B.' Flexibility-with-reasons IS the design skill being graded." },
    { title: "Zero questions for interviewers", symptom: "'Any questions?' met with 'no, all answered'; reads as unengaged or passive — in debriefs this surfaces as 'unclear on motivation.'", fix: "The question ledger: 3-5 per round type, team-specific ('what broke last quarter and how did the team respond?'), growth-path, decision-making ('how does a design idea become shipped here?'). Questions are free signals — spend them." },
  ],

  quickReference: [
    { fact: "Pattern coverage beats volume: ~60-80 problems across the 20-25 core archetypes, drilled by CONSTRAINT-recognition, outperforms 400 random problems — recognition is the generalizing skill." },
    { fact: "The complexity budget decode: n ≤ 20 → O(2ⁿ)/backtracking ok; n ≤ 10³ → O(n²); n ≤ 10⁵ → O(n log n)/O(n); n ≤ 10⁷ → O(n) tight; per-query problems → precompute. Say it in the first minute of every round." },
    { fact: "The graded axes across ALL rounds: problem-solving, coding quality, communication, ownership, depth — communication is the only one sampled every minute; most candidates train exactly one." },
    { fact: "STAR discipline: A is 60% of the words, first-person singular, and must contain a disagreement you navigated; R must contain a number. Stories without friction are filler." },
    { fact: "The recovery ladder when stuck: restate constraints → smaller example → state brute force + name the resource that must improve → ask a direction question → implement fallback. Graceful degradation outscores silent thrash." },
    { fact: "System design's first 10 minutes decide it: requirements (functional + non-functional with NUMBERS) → estimates → API/data model → then boxes. Jumping to boxes reads as memorized architecture." },
    { fact: "Interviewers are instructed to help — 'shall I give a hint?' refusal thrash is a negative signal; taking a hint and running is a positive one. Collaboration is scored, not penalized." },
    { fact: "The debrief cross-check: your narrative must be consistent across rounds (same projects, same numbers) — one contradicting room kills borderline candidates; prep the one career spine." },
    { fact: "Negotiation mechanics: never the first number; the specific counter ('base $X + sign-on $Y') beats 'can you do better?'; full package (base/equity/sign-on/refresh/LEVEL) — level moves everything else." },
    { fact: "Market data sources: levels.fyi bands, ~2-3 real comps from friends/Blind, your walk-away — walk in with all three; 'what am I worth?' improvisation loses 10-20% by default." },
    { fact: "The post-round email (24-48h, short): one specific thing from the conversation + the question it left you with — a real signal, remembered in debriefs more often than candidates think." },
    { fact: "Timing the market: apply when you have 6+ months of runway, interview in parallel batches (2-3 concurrent processes), create the competing-offer CONTEXT (even mid-process) that does the negotiating for you." },
    { fact: "Rejection data: a loop loss to ONE axis is recoverable — companies re-interview failed-but-liked candidates in 3-6 months; ask the recruiter for the specific weak signal, fix exactly that, and re-apply. Most people never ask, so they never fix the right thing." },
  ],

  goDeeper: [
    { title: "Tech Interview Pro / NeetCode roadmap", url: "https://neetcode.io/roadmap", note: "The pattern-ordered problem set — the practical prep structure this sheet's advice assumes." },
    { title: "Blind / levels.fyi", url: "https://www.levels.fyi/", note: "Comp bands by company/level/city — the negotiation data layer; calibrate with real conversations, not just site numbers." },
    { title: "'Cracking the Coding Interview' (McDowell)", url: "https://www.crackingthecodinginterview.com/", note: "The classic book; the 'interview as game' framing + the big-O review chapters remain the best starting mental model." },
    { title: "interviewing.io blog — real interview writeups", url: "https://interviewing.io/blog", note: "Anonymized real interview transcripts with what-actually-works analysis; the behavioral-round section pairs well with STAR discipline." },
    { title: "'System Design Interview' (Alex Xu)", url: "https://bytebytego.com/", note: "The design-round script in book form: requirements → estimates → trade-offs, per chapter; the vocabulary interviewers expect." },
    { title: " interviewing.io — mock interviews", url: "https://interviewing.io/", note: "Real mocks with real interviewers + recorded playback; the only practice that transfers (real conditions, real feedback, real nerves)." },
    { title: "'Ten Rules for Negotiating a Job Offer' (Haseeb Qureshi)", url: "https://haseebq.com/my-ten-rules-for-negotiating-a-job-offer/", note: "The canonical negotiation writeup: the psychology, the mechanics, the multi-offer orchestration — read twice." },
    { title: "Tech Lead Journal / manager-perspective posts", url: "https://www.techinterviewhandbook.org/", note: "Interview Handbook: the candidate-side prep pipeline (resume → screen → onsite) with debrief-side explanations of what's actually graded." },
  ],

  dataTypes: {
    primitives: [
      { syntax: "The scored signal", behavior: "Any observable behavior an interviewer can file: a clarifying question, a narrated invariant, a graceful stuck-recovery, a quantified story.", when: "The unit of interview value — your prep is signal-manufacturing: which behaviors do I reliably exhibit under stress?" },
      { syntax: "The prepared story (STAR payload)", behavior: "A 2-minute quantified narrative with a navigated disagreement, indexed by question family.", when: "Behavioral rounds: 6 stories cover ~90% of questions; each gets 2-3 rehearsals aloud, not memorization (rigid delivery reads as memorized)." },
      { syntax: "Market number (band point)", behavior: "A real comp data point for level/company/city — from levels.fyi, friends, or recruiter leaks.", when: "Negotiation's evidence base; walk-in with 3+ points so the 'is that realistic?' probe never lands clean." },
      { syntax: "The walk-away (reservation value)", behavior: "The minimum package you'd actually decline — known before the first recruiter call.", when: "The negotiation floor; without it, every counter is a bluff-check you can lose; with it, every conversation has a spine." },
    ],
    collections: [
      { syntax: "Pattern inventory (20-25)", behavior: "The core problem archetypes + their constraint-tells + complexity budgets + canonical implementations.", when: "The prep curriculum: drill until 60-second recognition on fresh problems; the recognition drill generalizes, volume-grinding doesn't." },
      { syntax: "Question ledger", behavior: "3-5 questions per round type (team, process, growth, decision-making), maintained across processes.", when: "The 'any questions?' window — free signals; also genuine screening: you're interviewing them too (the reciprocity is real and reads as seniority)." },
      { syntax: "Story matrix (family × project)", behavior: "The 6 behavioral families mapped to your 3-4 strongest projects — each project yielding 2+ stories.", when: "Coverage insurance: whatever they ask, a prepared payload exists; also consistency insurance across rooms (same projects, same numbers)." },
      { syntax: "Offer/comp tracker", behavior: "Running table across processes: base/equity/sign-on/level + process stage + recruiter contact + deadlines.", when: "Multi-process orchestration: align timelines (ask to extend — normal), stage competing contexts honestly, and never let one deadline force an unraveled decision." },
    ],
    custom: [
      { syntax: "The career spine", behavior: "One coherent narrative arc with 3-4 supporting projects, consistent numbers, and a 'why this company' ending that references its actual work.", when: "Told identically across rounds — the debrief cross-checks consistency; the spine also generates 'tell me about yourself' in 90 seconds, every time, well." },
      { syntax: "The prep pipeline (12-week plan)", behavior: "Weeks 1-4 patterns+reviews, 5-8 timed mocks (interviewing.io-class), 9-10 system-design + behavioral drafting, 11-12 company-specific + logistics.", when: "The schedule that beats cramming: mocks in the middle (not the end) because they reveal which prep weeks 1-4 actually needed." },
      { syntax: "The interview journal", behavior: "Post-round log: questions asked, what stumped, signals sent, recruiter intel — across processes and years.", when: "The compounding asset: your personal question corpus and failure map — rounds repeat across companies far more than candidates expect." },
    ],
  },

  operators: [
    { syntax: "restatement op: 'So the problem is...'", behavior: "Verbatimize the problem in your own words + one worked micro-example + the boundary questions.", when: "First 5 minutes, every round — the cheapest signal available and the #1 misread-preventer (solving the wrong problem is the classic screen failure)." },
    { syntax: "trade-off op: 'A buys X, costs Y'", behavior: "Every architectural/algebraic claim paired with what it gives up + the requirement that justifies the pick.", when: "Design rounds (the grading core) and coding optimization phases; the operator that separates 'recites' from 'decides'." },
    { syntax: "Silence (negotiation operator)", behavior: "After the counter or the offer number: say nothing and wait — the next-utterance burden shifts to the recruiter.", when: "The highest-leverage 5 seconds in the process; the reflexive filler ('...but whatever you think is fine') is where candidates donate 10% of the package." },
    { syntax: "The specific counter: '$X base + $Y sign-on'", behavior: "A single exact package number with evidence, once — versus vague 'can you improve it?' probes.", when: "The negotiation's center: specificity signals seriousness and research; vagueness gets sympathy bumps, not real moves." },
    { syntax: "Timing op: parallel processes", behavior: "2-3 concurrent interview processes, timelines deliberately staggered, extension requests normalized.", when: "Creating the competing CONTEXT that does the negotiating for you: a first-round-not-final at a comparable company is real leverage; serial processes have none." },
    { syntax: "Recovery op: 'let me try n=3'", behavior: "On stuck: shrink to a tiny case, trace it by hand, state what the pattern reveals.", when: "The stuck-breaker that also scores (method under stress); abstract thrash reveals nothing, a traced example reveals structure both to you and to the observer." },
  ],

  inputOutput: [
    {
      lang: "text",
      caption: "Input: 'tell me about yourself' — Output: the 90-second spine",
      code: `STRUCTURE: present → past → why-here. ~4 sentences, timed.

"I'm a backend engineer, strongest in distributed systems — most 
recently at [Co], where I owned the payments-reconciliation pipeline 
[took it from 3 days to 20 minutes / a number, always a number].

Before that I built [second project] — that's where I got deep into 
[kafka/postgres/whatever is TRUE and RELEVANT to this role].

What draws me here specifically: you're building [the actual thing 
their team does — name it], and that's the scale of problem I want 
to be solving for the next few years."

# Rules: one number minimum; the 'why here' references THEIR actual
// work (read the team's blog post/launch first); never a life story; 
// 90 seconds hard cap — the interviewer has questions queued, and 
// overrunning the opener eats YOUR problem time later.`,
    },
    {
      lang: "text",
      caption: "Output of the loop: the debrief-safe follow-up email",
      code: `To: [interviewer who discussed X most deeply]  (within 24-48h)
Subject: thanks — [one specific thing]

"Thanks for the time today — especially the discussion about 
[specific technical thing THEY brought up]. It left me thinking 
about [the question it raised]; my instinct is [one-line take], 
but I'd be curious how the team resolved that in practice.

Looking forward to next steps either way."

# Three sentences, one specific reference (proves attention, not 
// template), one genuine question, zero desperation, zero demands. 
// Interviewers mention these in debriefs more than candidates 
// believe; the marginal cost is two minutes.`,
    },
  ],

  loops: [
    {
      lang: "text",
      caption: "The prep loop — weekly cadence over 12 weeks",
      code: `WEEKLY RHYTHM (the loop that compounds):
  Mon-Wed: 2 pattern-problems/day, TIMED (35 min), tagged by 
           constraint-tell; post-mortem each miss in the journal
  Thu:     1 mock (peer/interviewing.io/recorded self) under FULL 
           interview conditions — out loud, timer, someone watching
  Fri:     the mock post-mortem: which axis lost the points? 
           (communication? recognition? speed?) — next week's problems 
           chosen to hit THAT axis
  Weekend: system-design writeup (1 prompt, 45 min, the script) OR 
           1 STAR story drafted + rehearsed aloud

# The loop's engine is the post-mortem→re-plan: most prep programs 
// grind volume with no diagnosis — 12 weeks of that fixes nothing 
// specific. One diagnosed weakness per week, addressed, compounds 
// into loop-readiness; volume alone compounds into burnout.`,
    },
  ],

  functions: [
    {
      lang: "text",
      caption: "The reusable story-builder — one project → many stories",
      code: `def build_stories(project):
    for family in (conflict, failure, deadline, leadership, 
                   ambiguity, impact):
        frame = FIND_IN(project, family)   # every real project has all six
        yield STAR(
            situation = project.context (2 sentences, same every time),
            task      = "I owned [specific scope]",
            action    = THE DISAGREEMENT + first-person decisions,
            result    = NUMBER + what you'd do differently)

# The insight: 3-4 deep projects × 6 families = 18-24 story-slots 
// from ONE consistent narrative — which simultaneously solves the 
// consistency problem (same numbers in every room) and the coverage 
// problem (any question has a prepared slot). One project, honestly 
// mined, beats ten shallow anecdotes; the friction and the numbers 
// are what make it true.`,
    },
  ],

  errorHandling: [
    {
      lang: "text",
      caption: "Failure handling — the loop outcomes that aren't offers",
      code: `NO-OFFER PROTOCOL:
  1. Within a week: politely ask the recruiter for the specific 
     signal that was weak ("was it problem-solving, communication, 
     experience depth?") — ~40% will say something real.
  2. Log it in the journal: the question that stumped you, the 
     round it happened in, the pattern-gap it exposed.
  3. Fix THAT (not everything): one signal, 3-4 weeks, targeted.
  4. Re-apply after 3-6 months — 'close calls' re-interview 
     well; the re-application with a fixed weakness is a strong 
     narrative in itself ("last time my X was weak; here's what 
     I did about it").

OFFER-BUT-RENEGE / TIMELINE CRASH:
  - The exploding offer vs pending-process: ask for the extension 
    ("I have a final round Tuesday; can you hold until Friday?") — 
    asked EARLY and politely, extensions are granted far more often 
    than candidates assume. Never accept-then-renege unless the 
    alternative is catastrophic: the industry is small and 
    remembering.

# The meta-rule: every loop produces data — the candidates who 
// compound are the ones who collect it.`,
    },
  ],

  concurrency: [
    {
      lang: "text",
      caption: "Parallel interview processes — the orchestration rules",
      code: `RULES FOR RUNNING 2-3 PROCESSES AT ONCE:

1. STAGGER: start them 1-2 weeks apart so final rounds land in the 
   same fortnight, not the same day.
2. SEQUENCE ENERGY: your strongest-fit process LAST (momentum + 
   freshest pattern-recognition when it counts most).
3. ALIGN TIMELINES EARLY: tell recruiter A "I'm mid-process with 
   [B], final round [date] — can we plan accordingly?" Honesty as 
   orchestration, not confession: this is normal adult behavior 
   that recruiters respect and it creates the context that 
   negotiates for you.
4. THE ETHICAL LINE: process in companies you'd actually join; 
   fake interest for pure leverage wastes everyone's time and 
   burns names you may need later.

# The payoff: the phrase 'I have a final round elsewhere this week' 
// does more negotiation work than any counter-argument — leverage 
// is CONTEXT, and parallel processes manufacture it honestly.`,
    },
  ],

  testing: [
    {
      lang: "text",
      caption: "Mock-interview protocol — the conditions that make practice transfer",
      code: `A REAL MOCK (not 'studying with a friend'):
  - Timer running, VISIBLE. Whiteboard/doc, not an IDE.
  - An interviewer present (peer, family member counts, 
    interviewing.io ideal) — OBSERVATION changes everything; 
    solo practice does not produce interview conditions.
  - Narrating out loud, start to finish — the failure mode of 
    mocks is silently doing the problem 'just this once.'
  - Random pattern draw, not a comfortable one.
  - Post-mortem within 24h, three fields: where time went, which 
    axis scored weakest, ONE change for next mock.

FREQUENCY: 1/week for 8+ weeks before the real loop. The first 
three will be worse than you expect — that's the point: you're 
calibrating to the conditions before they cost anything.

# Transfer rule: practice transfers only under matching conditions
// (specificity of training); untimed solo solving produces untimed 
// solo skill — the interview buys neither.`,
    },
  ],

  performance: [
    { fact: "Prep ROI curve: the first 12 well-chosen weeks capture ~80% of achievable loop improvement; the next 12 capture the last 20% — know which part of the curve you're on before you 'grind harder.'" },
    { fact: "Recognition speed is the scarce resource in screens: 60-second pattern-naming drills (read → name → complexity budget) buy more than full solves; do them on walks, in lines." },
    { fact: "Mock under observation > volume: one real-condition mock/week for 8 weeks outperforms 100 more solo problems — the conditions, not the content, are what's being trained." },
    { fact: "The interview-day logistics matter measurably: slept, fed, 15-minute buffer, tested mic/collaborative-editor BEFORE the call — the silent-fail story (editor didn't load) costs 5 minutes of composure, which is 10% of the round." },
    { fact: "Communication practice compounds: narrating solutions aloud while alone for 10 minutes/day for two weeks converts the highest-leverage axis from liability to default." },
    { fact: "Negotiation time budget: 30 minutes of prep (bands, walk-away, script) protects 20-50% of package value; it is the highest hourly rate you will ever earn." },
  ],

  ecosystem: [
    { tool: "NeetCode roadmap", purpose: "Pattern-ordered problem set + videos — the prep spine.", url: "https://neetcode.io/roadmap", category: "practice" },
    { tool: "LeetCode (company-tagged)", purpose: "The question pool; company tags for the final 2 weeks.", url: "https://leetcode.com/", category: "practice" },
    { tool: "interviewing.io", purpose: "Real mocks with real interviewers, recorded — the transfer layer.", url: "https://interviewing.io/", category: "mock" },
    { tool: "Pramp / peers", purpose: "Free peer-to-peer mocks — the budget alternative.", url: "https://www.pramp.com/", category: "mock" },
    { tool: "Tech Interview Handbook", purpose: "The full pipeline guide: resume → screen → onsite, with rubric-side notes.", url: "https://www.techinterviewhandbook.org/", category: "guide" },
    { tool: "ByteByteGo (Alex Xu)", purpose: "System design newsletter/books — the design-round script + vocabulary.", url: "https://bytebytego.com/", category: "design" },
    { tool: "levels.fyi + Blind", purpose: "Comp bands + unfiltered culture data — the negotiation evidence layer.", url: "https://www.levels.fyi/", category: "comp" },
    { tool: "Haseeb Qureshi — negotiation essay", purpose: "The canonical offer-negotiation mechanics writeup.", url: "https://haseebq.com/my-ten-rules-for-negotiating-a-job-offer/", category: "negotiation" },
    { tool: "STAR method worksheets", purpose: "Behavioral story drafting templates.", url: "https://www.themuse.com/advice/star-interview-method", category: "behavioral" },
  ],

  versionHistory: [
    { version: "Pre-web era", year: 1990, highlight: "Puzzle-style interviews (brainteasers); 'how would you move Mt Fuji' — the era Microsoft made famous." },
    { version: "Algorithmic turn", year: 2005, highlight: "Google institutionalizes DS&A screens at scale; 'Cracking the Coding Interview' (2008) codifies the prep format." },
    { version: "Online judges", year: 2010, highlight: "HackerRank/LeetCode industrialize practice; volume-grinding culture forms (and its diminishing-returns problem)." },
    { version: "Pattern-based counter-culture", year: 2018, highlight: "Pattern-ordered roadmaps (NeetCode/Blind-75 lineage) displace random grinding as the known-better method." },
    { version: "Remote-everything", year: 2020, highlight: "Virtual loops + collaborative editors become standard; whiteboard anxiety replaced by editor logistics; take-homes rise briefly." },
    { version: "AI-assisted era", year: 2023, highlight: "ChatGPT-era cheating forces live tools/proctoring; AI-assisted coding accepted at some shops — but live DSA verification strengthens in response." },
    { version: "Current state", year: 2026, highlight: "Hybrid reality: DSA still the screen, applied/practical rounds growing at senior levels; AI tools permitted-but-verified increasingly the norm — fundamentals verified live, tools used openly." },
  ],

  interview: [
    { q: "How do you actually prepare for interviews at different stages of your career?", a: "Calibrate to what the loop grades at your level: early-career screens are ~70% pattern-recognition DSA — 12 weeks of pattern-drilled problems (60-80, tagged by constraint-tell) plus weekly real-condition mocks covers it; senior loops shift to ~50% system design + behavioral depth — the prep reallocates to design scripts (one 45-minute writeup/week against real prompts) and the story-matrix (6 STAR payloads mined from 3-4 deep projects). The constant across levels: the communication axis — narrating solutions aloud while working, trained daily for two weeks, converts the only axis sampled every minute from liability to default. The anti-pattern to name: senior candidates prepping like juniors (grinding LeetCode volume) while their actual risk is the design round and the 'tell me about a time you disagreed' round.", difficulty: "easy" },
    { q: "What do you do when you're completely stuck on a problem in an interview?", a: "The scripted ladder, out loud: (1) restate the constraints — misremembered constraints cause half of stuck-ness; (2) shrink to n=3 and trace it by hand — tiny cases reveal structure the abstract hides; (3) state the brute force explicitly and name WHICH resource makes it too slow — the required improvement often falls out of naming it; (4) offer two directions and ask which is closer to expected — interviewers are instructed to help, and taking a hint and running is a positive signal; (5) if still stuck, implement the brute force so there's something correct, then optimize. What you must NOT do: silent thrash (the #1 disqualifier — the interviewer can't distinguish thinking from drowning) or defending a wrong answer when probed. The frame that scores: graceful degradation is a top-3 seniority signal — production engineering IS being stuck with incomplete information and making progress anyway.", difficulty: "easy" },
    { q: "How do you handle a behavioral question you don't have a good story for?", a: "Bridge, never fabricate: 'I haven't hit that exactly — the closest was [adjacent real story], and here's what I'd take from it into that situation' — a true adjacent story with a transferable lesson outscores an invented perfect one (fabricated stories lack friction-detail and collapse under the follow-up probe 'what did the other person say next?'). Second option: the honest-not-yet answer for growth-questions ('leading a team' when you haven't): 'I haven't formally led, but I drove [X] across 3 teams — here's the leadership-shaped piece I actually did.' The fatal move is the bluffer's generalities ('I'm a natural leader who communicates well') — zero signal, and the interviewer marks it as evasive. Interviewers probe stories for detail because detail is the authenticity test; real stories survive probing, invented ones don't.", difficulty: "medium" },
    { q: "How do you negotiate an offer when you don't have a competing offer?", a: "Competing CONTEXT, not necessarily a competing offer: a live process at a comparable company (even mid-rounds) is legitimate leverage — 'I'm in final rounds elsewhere' honestly stated. Beyond that, the package mechanics: never give the first number ('I'd rather understand the role — where's the band?'); when pressed, give a process not a figure; with the offer in hand, respond with enthusiasm + evidence + one specific counter ('base $X + sign-on $Y makes this an easy yes this week') — the specific number signals research and seriousness where 'can you do better?' gets a sympathy bump; negotiate the LEVEL too (it moves everything after it: refresh, future bands); and know your walk-away so no counter is a bluff. The non-offer leverage people forget: timing (teams have quarterly headcount — 'I can start immediately' is worth real money) and the competing constraint of your CURRENT role's retention counter (get one before you resign if you're valued — it's market data even if you'd decline it). Haseeb's rule to quote: 'everything is negotiable; not everything is worth negotiating — but the first number is never it.'", difficulty: "hard" },
    { q: "What questions should you ask the interviewers?", a: "Questions that carry signal both directions: per-team ('what broke last quarter and how did the team respond?' — reveals incident culture and honesty), per-work ('what does a shipped design look like here — how does an idea become production?' — reveals process maturity), per-growth ('what did the last two engineers promoted from this level do?' — reveals whether the path is real), per-people ('what made you decide to stay?' — reveals retention truth), per-you ('what would make you say in six months that hiring me was obviously right?' — sets the success criteria as shared understanding). The rules: 3-5 in the ledger per round type, never salary/PTO in technical rounds (recruiter territory), never questions the last interviewer already answered (listen — re-asking is a negative signal), and zero-questions is the real crime — it reads as unengaged in debriefs. And remember the reciprocity is genuine: you are interviewing them too; your questions are your screening instrument.", difficulty: "easy" },
    { q: "How do you handle being asked something you flat-out don't know?", a: "The structured honesty move: 'I haven't worked with that — here's how I'd reason toward it' and then actually reason (analogize to the nearest thing you DO know, state the questions you'd ask, describe how you'd learn it fast). Interviewers are explicitly grading calibration — knowing the boundary of your knowledge and reasoning beyond it — which is precisely why bluffing is the worst available move (a confident wrong answer read as Dunning-Kruger kills an otherwise-good debrief, while an honest 'don't know + here's my approach' scores on the meta-axis). Domain depth rounds have this pattern by design: they push until you hit your edge deliberately. One nuance: don't disclaim preemptively ('I'm probably wrong but...') — state things at your actual confidence level and let probes calibrate further; under-claiming is also a calibration failure, just a subtler one.", difficulty: "medium" },
    { q: "The interviewer suggests an approach you think is wrong. What do you do?", a: "Treat it as a design conversation, not an obedience test or an ego contest: first steel-man it — 'let me make sure I follow: [restate their approach]' (you may have misread it, or it's a hint you're not seeing); then, if you still disagree, disagree WITH a trade-off frame: 'that works — I was weighing it against [X]; my concern is [specific failure mode], given [stated requirement]. If [condition] holds I'm wrong and yours is better.' The probes that matter: is the disagreement about a REQUIREMENT (ask — 'is latency or memory the primary constraint here?' resolves it) or about a mechanism (demonstrate: 'let me trace their behavior on [example]'). NEVER: silently comply while visibly disagreeing (reads as spineless — debriefs note it), or dig in on your answer without engaging their reasoning (reads as rigid under feedback — the collaboration axis fails). The actual skill being tested in that moment: how you handle technical disagreement with a person who has power over you — which is what every workday contains.", difficulty: "medium" },
    { q: "How do you approach a system design question — what's the process?", a: "The script in order: (1) functional requirements — 3-4, pulled from the prompt, confirmed aloud; (2) non-functional with NUMBERS — scale, latency, consistency ('read-after-write? or eventually-ok?'), durability — numbers make these real and derive the architecture; (3) estimates from those numbers (QPS, storage, cache sizing — the arithmetic that justifies every box); (4) API + data model (the contract: endpoints, table shapes); (5) THEN the high-level boxes — load balancer, app tier, DB, cache; (6) deep-dive where they steer, every choice framed as 'A vs B, given requirement X, A — because...' with the failure mode named. The rubric being graded: communication under ambiguity (requirements-first reads as senior), quantitative reasoning (estimates), and trade-off articulation (the justification chains). The classic failure: jumping to boxes without requirements — it reads as reciting a memorized architecture, and the first follow-up question ('why this cache?') exposes that no requirement ever justified it.", difficulty: "hard" },
    { q: "You got a no after an onsite you thought went well. What now?", a: "Within a week, ask the recruiter for the specific weak signal ('was it problem-solving, communication, experience-depth?') — ~40% will say something real, and that data is the only lever: log it in the journal, fix THAT ONE signal specifically (3-4 weeks targeted — a communication problem gets narration drills, a patterns problem gets the recognition deck), and re-apply in 3-6 months — close calls re-interview well, and 'last time X was weak; here's what I did about it' is itself a strong narrative. Also check the honest alternatives: fit/momentum signals (consistency across rooms — one contradicting round kills borderline candidates), level mis-calibration (you interviewed one level up), and headcount reality (sometimes the req died — nothing you did). The discipline that separates people who eventually land from people who quit: treating every loop as data collection — the questions that stumped you, the round it happened in, the pattern-gap exposed — because rounds repeat across companies far more than candidates expect, and the journal is the compounding asset. What you must NOT do: decide the process is unfair and stop diagnosing — that converts a fixable gap into a fixed identity.", difficulty: "medium" },
    { q: "How do you decide between offers when they're close?", a: "Score the things the offer letter can't show: (1) the WORK — which team builds the thing you'd be proud to explain at a party in two years; ask to meet the actual team (a company that refuses is answering); (2) the GROWTH — the 'last two engineers promoted from this level' question, and the manager (your manager determines more of your daily experience than the company does); (3) the CULTURE SIGNALS observed DURING the process — how they treated scheduling, how interviewers behaved under pressure, how the recruiter handled your questions — the process IS the culture's opening act; (4) the comp as FOUR-year view, not year-one — equity growth, refresh policy, and level (level compounds; a 10% base difference does not). Then run the regret test both ways ('offer A declined — how does that feel in a month?') and the one-variable test: if comp were equal, which do you pick? That answer is your real preference — and it's usually the right one to follow. The trap to name: over-weighting the sign-on (one-time money) against team quality (compounding daily experience); candidates consistently over-pay for the first and under-pay for the second.", difficulty: "medium" },
    { q: "How do you handle interview anxiety?", a: "Reframe + rehearse + logistics: physiologically, name the arousal accurately (anxiety and excitement are the same arousal state with different labels — 'I'm excited' relabeling measurably improves performance); protocol-wise, anxiety spikes in UNCERTAINTY, so scripted openings (your 90-second spine, your first-three-moves script) convert the highest-anxiety minutes into autopilot; rehearsal-wise, real-condition mocks reduce novelty — most interview anxiety is novelty + stakes, and mocks burn off the novelty half permanently. Logistics that measurably matter: sleep, buffer time (15 minutes of nothing before), tested equipment, and a physical reset between onsite rounds (walk, water, three slow breaths — the round starts with YOUR composure as the first datapoint). The deepest reframe: from 'judged on outcomes' to 'operating the protocol' — the candidate executing a known protocol (clarify, example, narrate, recover, ask) experiences a familiar procedure rather than a verdict on their worth; the performance IS the protocol, and you've rehearsed the protocol. Also: anxiety that persists across mocks is diagnostic data — it's pointing at a real preparation gap (usually 'what if I'm stuck'), which the recovery script directly addresses; fix the gap, not the feeling.", difficulty: "medium" },
    { q: "What's the biggest mistake candidates make in technical interviews?", a: "The communication-void: solving silently. The interview grades 4-5 axes — problem-solving, coding, communication, ownership, depth — and silent-but-correct code forfeits every axis except the two the code can show, while narrated PROGRESS (restate, worked example, brute force aloud, invariant while coding, trade-off at optimization) generates signals on all of them continuously. It's the highest-ROI fix in the entire interview skill stack: 10 minutes/day of narrating solutions aloud for two weeks converts the most-continuously-graded axis from liability to default — and most candidates never train it once. The runner-up mistake worth naming: treating clarifying questions as delays instead of the scored first phase — the 60 seconds of 'what's the input range? can it be empty?' is the highest signal-per-second available, yet candidates rush past it to code. Both mistakes share one root: treating the interview as an exam to survive rather than a protocol to operate.", difficulty: "easy" },
    {
      q: "How do you prepare for a specific company's loop in the final two weeks?",
      a: "The two-week protocol: (1) DECODE THE LOOP (the research tier: levels.fyi for the comp-bands + the Blind/teams-matching for the actual-round-structure (the 'this company does 2-coding-1-design-1-behavioral' specifics (the company-specifics matter (the 'this team loves-concurrency-questions' intel — the engineer-you-met-on-LinkedIn's 20-minute-conversation (the specific-intel tier))), the interview-history sites' question-pools for the company (the 'the last-3-months' reports (the actual-questions-seen tier))); (2) the PATTERN-GAP analysis (the journal-Δ: your-weak-axes × their-round-shapes (the 'they-heavy-on-graphs + your-graphs-weak' → the targeted-two-weeks (the specific-archetypes drill (the 3-problems-per-weak-pattern concentration (the 80/20 of the final-fortnight)))); (3) the SYSTEM-DESIGN company-fit (the 'what-does-this-company-actually-build' framing (the 'the interview-will-look-like-their-product' heuristic (the shortener-design vs the-newsfeed-design by company-type (the one-relevant-design-practice-per-week))); (4) the BEHAVIORAL company-vocabulary (the values-page → the story-mapping (the 'their-leadership-principles × your-STAR-matrix (the 'map-each-principle-to-a-story' preparation for the-principle-explicit-companies' (the 'tell-me-about-a-time-you-disagreed-and-committed' family — the pre-mapped story per principle))); (5) the LOGISTICS tier (the interview-day-geometry (the schedule-stamina-plan (the 4-round-days-need-the-lunch/energy strategy (the between-rounds-reset-ritual (the 3-minutes-of-breathing-tier)))). Interview close: 'decode-the-loop-then-drill-your-gaps × their-round-shapes + map-their-values-to-your-stories — two weeks is enough when it's TARGETED, wasted when it's generic.'",
      difficulty: "medium",
    },
    {
      q: "How do you handle a take-home assignment professionally?",
      a: "The take-home as a SIGNAL-GENERATION opportunity (the extended-protocol: the take-home is graded on everything the live-round grades PLUS judgment-under-freedom): (1) the CLARIFYING-QUESTIONS email first (the senior-1 (the 'the-2-3-questions-before-starting' (the 'what's-the-production-readiness-expectation vs a-simplified-sketch' — the scope-negotiation move (the take-home's-equivalent-of-the-clarify-phase)))); (2) the ENGINEERING-JUDGMENT display (the deliberate-simplifications-with-comments (the 'the-ORM-instead-of-raw-SQL (the-time-trade acknowledged (the 'this-would-be-X-in-production' notes (the 'the-readme's-decisions-section (the 'why-I-did-what' documentation: THE grading-surface-people-forget (the reviewer-reads-the-readme-first (the 'the-code-is-evidence; the-readme-is-the-interview'))))); (3) the COMPLETENESS contract (the run-instructions-that-actually-work (the 'clone-and-run-in-5-minutes' bar (the reviewer-won't-debug-your-setup (the tests-that-pass + the-seed-data + the-README's-quickstart))), (4) the SCOPE-honesty (the 'the-core-in-2-hours; the-extras-flagged (the 'what-I'd-do-with-more-time' section (the missing-as-acknowledged-vs-silent (the 'the-reviewer-wonders-why-no-X' vs the 'I-deprioritized-X-because-Y' framing)))); (5) the FOLLOW-UP (the post-submission-email (the 'the-one-thing-I'd-refactor' note (the continued-engagement signal)) + the code-review-readiness (the 'they'll-discuss-it-in-the-onsite: KNOW your choices (the 'why-this-structure' prepared-answers (the take-home-is-the-ONSITE's-fuel (the defense-of-your-own-trade-offs round)))). Interview close: 'clarify-first, decisions-documented-in-README, runs-in-5-minutes, scope-gaps-acknowledged — the take-home is graded as your-engineering-portrait, not just the code.'",
      difficulty: "medium",
    },
    {
      q: "What's the right way to handle compensation discussions when they ask early?",
      a: "The sequence discipline: (1) the DEFLECT-with-reversal (the recruiter's-early-screen-question ('what-are-you-looking-for?') — the 'I'd-rather-understand-the-role-first; where's-the-band-for-this-level?' (the band-leak-rate: ~60% of-recruiters-answer (the information-asymmetry-flip (the 'their-answer-is-the-first-real-data-point'))); the pressed-again-case: the-process-not-a-number ('I'm in final rounds at a comparable company — I'd expect this process to land in that neighborhood' (the evidence-not-a-number)); (2) the NEVER-first-specific-number rationale (the anchoring mathematics (the first number either caps-you (the 'you-said-120 → they-were-at-140's) or anchors-high-and-reads-as-inflexible (the 'you-said-180 → the-160's-haggling-starts (the 'the-specific-but-unknowable band' problem (the 'your-number-without-their-band = a coin-flip-on-tens-of-thousands'))); (3) the CURRENT-COMP question (the legally-varied (the 'where-banned: the-redirect-to-the-target ('my-target-for-this-move-is-X' (the 'the-current-comp ≠ the value' framing (the 'the-target-based-on-market-and-role' answer))))); (4) the TIMING (the 'the-specifics-after-the-offer' rule (the 'the numbers-when-you-have-leverage (the post-offer-negotiation's-math (the 'the-pre-offer-specifics = pre-leverage-speculation (the 'the-band-reveal + the-interest-reveal + THEN the negotiation' sequencing)))). Interview close: 'reverse-the-question-early, process-not-numbers-when-pressed, specifics-after-the-offer — the first specific number you give should be the counter, never the target.'",
      difficulty: "medium",
    },
    {
      q: "How do you evaluate a company's engineering culture from the outside during interviews?",
      a: "The instruments: (1) the-ROUND-as-culture-sample (the 'how-they-interview = how-they-work' heuristic (the prepared-interviewers vs the-thrown-together (the 'your-interviewer-was-late-and-reading-your-resume-live' data (the disorganized-loop = the disorganized-team (the respect-for-your-time = the respect-for-each-other's)))); (2) the-QUESTIONS-that-extract-evidence (the 'what-broke-last-quarter-and-how-did-the-team-respond?' (the-blame-culture-vs-the-learning-culture tell (the 'we-had-an-incident-and-the-postmortem-changed-X' vs the 'someone-was-reprimanded' answers)); the 'what-does-a-shipped-design-look-like' (the design-review-culture evidence (the 'the-RFC-then-review' vs the 'the-senior-decides' (the docs-culture proxy)); the 'how-does-an-idea-become-production' (the path's-length (the 'a-PR-and-a-week' vs 'a-quarter-and-3-committees' (the autonomy/velocity read)); the 'why-do-you-stay' (the retention-truth (the 'the-people-and-the-problems' honest answer vs the-evasive)); the 'what-happened-to-the-last-person-in-this-role' (the role's-stability + the manager-quality proxy)); (3) the-ARTIFACTS (the-public-technical-blog (the 'we-write-because-we-think' evidence (the depth-of-the-posts (the postmortems-public = the rarest-maturity signal))), the-open-source-contribution-shape (the 'we-upstream' vs the 'we-fork-and-die')); (4) the-OFFER-stage-evidence (the-compensation-honesty (the 'the-equity-explained' vs the 'trust-us' (the details-offered-unprompted = the-transparency), the 'the-PIP/renewal' questions (the 'what-does-success-look-like-in-6-months' (the role-clarity + the-expectations-honesty))). Interview close: 'the-loop-is-a-sample + five-evidence-questions (broke-what / shipped-how / idea-to-prod / why-stay / last-person) — culture is observable if you ask about SPECIFICS and listen to whether the answers contain events or adjectives.'",
      difficulty: "hard",
    },
    {
      q: "How do you turn a rejection into the next offer?",
      a: "The post-rejection protocol: (1) the-FEEDBACK-extraction (the 'the-what-specifically-was-weak' ask (the 'was-it-problem-solving/communication/experience-depth' — the ~40%-answer-rate (the real-signal-when-given (the 'your-system-design-showed-good-structure-but-the-deep-dive-was-shallow' — the actionable-specificity vs the polite-noise (the 'we-went-with-someone-closer-to-the-domain' = the fit-not-the-skill (the different-fix-entirely)))); (2) the-JOURNAL-entry (the incident-postmortem discipline (the questions-that-stumped (the pattern-gaps (the 'the-graph-problem-I'd-never-seen' → the-week-of-graphs (the concrete-gap-removal))); (3) the-3-6-month-reapplication (the 'the-liked-you-candidates-reinterview-well' reality (the 'the-fixed-weakness + the-return' narrative ('last-time-my-X-was-weak; here's-what-I-did' — the improvement-as-the-story (the strongest-possible-reapplication framing)))); (4) the TIMING-craft (the 'the-3-month-minimum (the 'the-same-quarter-reapplication = the-same-outcome' (the enough-time-to-actually-fix-it rule (the 'the-6-months-with-the-promotion-or-project = the-different-candidate' tier))); (5) the PARALLEL-processes-discipline (the 'the-never-one-process (the single-employer-bet (the 'the-rejection-stings-more-alone' psychology (the 2-3-concurrent-loops (the rejection-as-one-of-N (the emotional-resilience-engineering (the 'the-next-interview-is-in-3-days' as the antidote-to-the-rumination')))); (6) the REFERENCE-CLASS honesty (the 'the rejection-rate-at-good-companies-is-high' math (the 'the 85%-of-strong-candidates-rejected-at-Google-tier (the normalization (the 'it's-a-noisy-small-sample-not-a-verdict' (the one-round's-bad-day ≠ the ability-measurement))). Interview close: 'extract-the-specific-signal, fix-that-one-thing, journal-the-questions, reapply-in-3-6-with-the-improvement-story, and never run one process alone.'",
      difficulty: "medium",
    },
  ],

  comparisons: [
    { vs: "Pattern prep vs volume grinding", whenThis: "60-80 problems across 20-25 archetypes, drilled for 60-second constraint-recognition — the method that generalizes to unseen problems.", whenThat: "400 problems solved as strangers — memorizes solutions without building the recognition reflex; new problems still stump. Volume feels productive; it transfers poorly." },
    { vs: "Solo practice vs real-condition mocks", whenThis: "Cheap, repeatable, fits any evening — maintains skills, explores problems.", whenThat: "Timer + observer + narration out loud — the only practice under the conditions being tested (specificity of training); the first three mocks are worse than expected, which is the calibration point." },
    { vs: "Taking a hint vs refusing help", whenThis: "'Yes — that unblocks me; here's how I use it' and runs: collaboration signal, recovers the round.", whenThat: "Refusing to 'prove independence' and thrashing: burns clock, and the debrief notes 'couldn't accept input' — the independence myth is a junior-candidate superstition; interviewers are TOLD to help." },
    { vs: "Silent correct code vs narrated in-progress code", whenThis: "Clean final artifact, two axes signaled — the 'strong but unreadable' debrief.", whenThat: "Restatement, examples, invariants, trade-offs aloud — five axes continuously sampled; the debrief writes itself. Same skill, twice the evaluation, from talking." },
    { vs: "First number given vs band extracted", whenThis: "You anchor: the negotiation now centers on your (typically conservative) figure — a 10-20% structural loss.", whenThat: "'Where's the band for this level?' — the company's real range anchors the conversation; costs nothing, leaks the band more often than not, and reverses who's anchored." },
  ],
};

export default sheet;
