import type { CheatSheet } from "@/lib/types";

const sheet: CheatSheet = {
  slug: "cybersecurity",
  name: "Cybersecurity",
  category: "topics",
  tier: "topic",
  tags: ["appsec", "owasp", "authn", "crypto", "threat-modeling", "incident-response", "zero-trust", "interview"],
  tagline: "Building and breaking systems safely — threat modeling, the exploit canon, authentication/crypto done right, and incident response as engineering.",
  year: 1970,
  lastUpdated: "2026-12",
  readingTime: 35,
  author: "Field practice (OWASP, NIST, SANS lineages)",

  tldr: [
    "Security engineering = assuming your system WILL be attacked and designing so that the failure you get is bounded, logged, and recoverable — not absent.",
    "The interview canon: threat modeling before controls, OWASP Top 10 fluency (injection, broken auth, SSRF, access control), authentication vs authorization precision, crypto hygiene (what to never hand-roll), and defense in depth as a design principle.",
    "The 2024-26 landscape reshaped the priorities: supply-chain (SBOM, dependency provenance) is now a board topic, secret sprawl and identity are the #1 breach vectors, and zero-trust architecture replaced perimeter trust as the default design answer.",
    "Reach for this discipline when your code faces untrusted input, holds secrets, or when regulators and auditors ask how you'd answer 'prove it's secure' — the answer is a documented threat model plus layered controls, not a single scan.",
  ],

  mentalModel: {
    title: "Attack surface × attacker economics",
    body: "Every system has an attack surface: the sum of every place untrusted data enters, crosses a trust boundary, or triggers privileged behavior. Attackers are economic actors — they walk the cheapest path to the payoff (stolen credentials before a 0-day, phishing before network exploitation, an exposed S3 bucket before a buffer overflow). So your design job is two multiplications: shrink the surface (fewer endpoints, least privilege, no standing secrets) and raise the cost of every remaining path (MFA, rate limits, detection). Defense in depth is not a slogan — it's the acknowledgment that any single control will eventually fail, so the incident you get must be small, observable, and recoverable. When you evaluate any 'secure' design, ask: which single failure turns this into a breach, and what does layer two do about it?",
  },

  constructs: [
    { syntax: "Threat model (STRIDE/LINDDUN)", behavior: "Systematic enumeration of threats by category: Spoofing, Tampering, Repudiation, Info disclosure, DoS, Elevation — mapped to assets and trust boundaries.", when: "The START of every secure design: before controls, know who attacks what via which entry. 'Show me your threat model' is the security-interview equivalent of 'show me your tests.'" },
    { syntax: "CIA triad + trade-offs", behavior: "Confidentiality, Integrity, Availability — the classic objective set; every control optimizes some at the cost of others (encryption helps C, costs A; backups help I/A, risk C if unencrypted).", when: "Framing any requirement ('secure' = WHICH of the three, against WHOM, at what cost?). The question 'what are you protecting from whom' is the discipline interviewers probe." },
    { syntax: "Authentication (AuthN) factors", behavior: "Proving identity: knowledge (password), possession (token/keys), inherence (biometrics) — MFA combines independent factors.", when: "Design: passwordless/WebAuthn where possible; NEVER SMS as the second factor (SIM swaps); TOTP/hardware keys. Session management is authn's neglected half (token rotation, absolute timeouts)." },
    { syntax: "Authorization (AuthZ) — deny by default", behavior: "Deciding what an authenticated identity may do: RBAC/ABAC/ReBAC; per-request checks at the resource, not in the route.", when: "The #1 web vuln class (broken access control) is missing/absent AuthZ checks — every endpoint that touches an object re-verifies ownership. IDOR = AuthZ delegated to client-side IDs." },
    { syntax: "Injection family (SQLi/XSS/CMDi)", behavior: "Untrusted data crosses into an interpreter's grammar and becomes code — SQL, HTML/JS, shell, template, XPath, NoSQL.", when: "The eternal canon. Fix by grammar separation: parameterized queries, output encoding per context, allowlisted subprocess argv — never string-concatenation into an interpreter." },
    { syntax: "SSRF (server-side request forgery)", behavior: "Coerced server makes requests to attacker-chosen URLs — target is internal metadata services, admin panels, cloud instance APIs.", when: "Any feature that fetches a user-supplied URL (webhooks, importers, previews). Fix: destination allowlists, egress proxies, block link-local/metadata IPs (169.254.169.254 is the classic cloud payload)." },
    { syntax: "Secrets management", behavior: "Short-lived, scoped credentials from a vault/KMS instead of long-lived embedded keys; rotation as routine.", when: "The most common real breach vector (commits, CI logs, bucket env vars). Fix: vault + dynamic secrets + scanning (gitleaks/trufflehog) + no secrets in CI variables." },
    { syntax: "Crypto primitives — use, don't build", behavior: "AES-GCM for symmetric, RSA-OAEP/ECDH+HKDF for key exchange, Ed25519/ECDSA signatures, Argon2id/bcrypt for passwords, TLS 1.3 for transport.", when: "The hygiene rule: never hand-roll crypto, never ECB mode, never MD5/SHA1, unique nonce per GCM message (reuse = catastrophic), constant-time comparisons for MACs/tokens." },
    { syntax: "Zero trust architecture", behavior: "No implicit trust by network position: every request authenticated+authorized, microsegmentation, device posture, mTLS everywhere.", when: "The default modern architecture answer — NIST SP 800-207 is the reference. Kills the 'internal network is safe' assumption that flat VPNs embody." },
    { syntax: "Supply chain (SBOM, provenance)", behavior: "Knowing exactly what you run: dependency inventory (SBOM in CycloneDX/SPDX), signature verification (Sigstore), lockfile integrity, pinned actions.", when: "The 2020s' board-level topic (SolarWinds, xz, typosquatting). CI is the crown-jewel attack surface: pin third-party actions by SHA, isolate runners, protect the publish pipeline." },
    { syntax: "Detection + incident response (IR)", behavior: "Assume compromise: logs as sensor net, alerts with playbooks, the six-phase NIST cycle (prepare/detect/contain/eradicate/recover/follow-up).", when: "The difference between a bad day and a dead company: detection latency is the metric (median dwell time is weeks without it). 'How would you know?' is the question every control must answer." },
    { syntax: "Security testing (SAST/DAST/IAST/fuzz)", behavior: "Static analysis of source, dynamic testing of running endpoints, interactive instrumentation, fuzzing for malformed-input crashes.", when: "Pipeline-integrated: SAST on PRs, DAST on staging, dependency scanning (SCA) with severity gates. Tools find the shallow 80% — threat models find the deep 20%." },
  ],

  patterns: [
    {
      lang: "python",
      caption: "The access-control check that kills IDOR — at the resource, every time",
      code: `from fastapi import HTTPException, Depends

def get_owned_order(order_id: int, user=Depends(current_user), db=Depends(sess)) -> Order:
    # the ONLY safe shape: fetch AND authorize in one query
    order = db.query(Order).filter_by(id=order_id, org_id=user.org_id).one_or_none()
    if order is None:
        raise HTTPException(404)      # 404, not 403: don't leak existence
    return order

# Anti-patterns this replaces (all real, all breached):
#   order = get(order_id)              # fetch by ID only
#   if order.org_id != user.org: ...   # check after the fact (races, misses)
#   route-level 'user is authenticated' treated as authorization
# The rule interviewers want: authorization decisions bind to the
# RESOURCE in the data layer — a scoped query — not to the route or
# to an ID the client sent. One endpoint missed = IDOR = the most
# common finding in every bug bounty report.`,
    },
    {
      lang: "python",
      caption: "Safe subprocess + SQL — grammar separation in two languages",
      code: `import shlex, sqlite3

# SHELL: never build command strings; argv arrays + no shell=True
subprocess.run(["/usr/bin/ffmpeg", "-i", src, "-vf", user_filter, out],
               check=True)              # user_filter is DATA (one argv
                                    # element), never parsed as grammar

# SQL: parameters are bound, not interpolated
def orders_for(db: sqlite3.Connection, email: str, status: str):
    return db.execute(
        "SELECT id, total FROM orders WHERE email = ? AND status = ?",
        (email, status),               # placeholders = values, not SQL
    ).fetchall()

# INJECTABLE versions for contrast (say them, then say why they fail):
#   run(f"ffmpeg -i {src} -vf {f} {out}", shell=True)  → ;rm -rf
#   f"SELECT ... WHERE email = '{email}'"  → ' OR '1'='1
# The one idea behind every injection fix: keep DATA out of the
# interpreter's grammar — argv list, prepared statements, context-aware
# output encoding. Escaping is the fallback when binding is impossible.`,
    },
    {
      lang: "python",
      caption: "Session tokens — generate, store, rotate, invalidate",
      code: `import secrets, hashlib, time

class SessionStore:
    def issue(self, user_id: int) -> str:
        tok = secrets.token_urlsafe(32)          # 256-bit CSPRNG, base64url
        self._db[tok] = (user_id, time.time())   # server-side state
        return tok

    def rotate(self, tok: str) -> str:
        if not self.valid(tok):
            raise InvalidSession()
        del self._db[tok]                        # one-time use
        return self.issue(self._db_missing_ok(tok))

    def valid(self, tok: str, idle=1800, absolute=43200) -> bool:
        rec = self._db.get(tok)
        if not rec:
            return False
        _, issued = rec
        return time.time() - issued < absolute   # + per-request idle check

# Facts to narrate: (1) tokens from secrets.* (CSPRNG) — never uuid4()
# for secrets is fine for IDs, weak for tokens is a myth, but random
# module is ALWAYS wrong (Mersenne Twister is predictable);
# (2) rotate on privilege change (post-login) — kills session-fixation;
# (3) absolute lifetime cap, not just idle timeout;
# (4) store hashed server-side if DB-backed (treat like passwords);
# (5) SameSite=Lax + HttpOnly + Secure cookie attributes — the trio
# that blunts CSRF and XSS exfiltration.`,
    },
    {
      lang: "python",
      caption: "Password storage — the modern Argon2id parameters",
      code: `from argon2 import PasswordHasher

ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4,
                     salt_len=16, hash_len=32)   # ~64MB, ~100ms — 2026-ish

def register(user, password: str) -> None:
    user.pw_hash = ph.hash(password)             # salt embedded, PHC format

def login(user, password: str) -> bool:
    try:
        return ph.verify(user.pw_hash, password)  # constant-time inside
    except VerificationError:
        burn_equal_time()                         # equal-work either way
        return False

# Rules to recite: per-user random salt (embedded in the hash string),
# memory-HARD function (Argon2id > bcrypt > PBKDF2; scrypt between),
# ~100-250ms target, upgrade-on-login when params age, and NEVER
# invent (ROT13, base64, unsalted MD5/SHA1 — the hall of shame on
# every 'password leak postmortem' you'll be asked to analyze).`,
    },
    {
      lang: "python",
      caption: "Constant-time comparison — why it exists, written once",
      code: `def ct_equal(a: bytes, b: bytes) -> bool:
    if len(a) != len(b):
        return False
    acc = 0
    for x, y in zip(a, b):
        acc |= x ^ y            # accumulate diffs, no early exit
    return acc == 0

# The attack this kills: timing side-channels on MAC/tag comparison —
# compare byte-by-byte with early return leaks how many bytes matched,
# and an attacker extends a forged tag byte-by-byte over requests.
# Use hmac.compare_digest() in production (this is the demonstrative
# form). Same reasoning applies to DB logins (timing oracle on
# user-exists) — burn equal time on 'no such user' vs 'bad password'.`,
    },
    {
      lang: "python",
      caption: "Rate limiting + account lockout without creating a DoS primitive",
      code: `def login_attempt(user, password, redis, limit=5, window=900) -> str:
    fails = redis.incr(f"login:fails:{user.id}", window)
    if fails > limit:
        return "locked"                 # notify user — transparency
    if not verify(user, password):
        return "bad-credentials"        # uniform message, uniform timing
    redis.delete(f"login:fails:{user.id}")
    return "ok"

# The subtlety interviews test: per-IP lockout lets an attacker LOCK
# OUT victims (DoS primitive) and per-user limits allow password
# spraying across many users. Production: per-account progressive
# delays + device/IP heuristics + CAPTCHA/step-up MFA rather than
# hard locks, and always distinguish 'locked' messaging policy
# (silent vs notify) as a deliberate decision, not an accident.`,
    },
  ],

  pitfalls: [
    { title: "Security by obscurity as the primary control", symptom: "Undocumented endpoints, obfuscated JS, 'they'd never guess the URL' — breached within a week of a scanner or a leak.", fix: "Obscurity may be a LAYER, never a control: assume attackers have your source (they do — leaked repos, decompiled apps, ex-employees). AuthN/AuthZ must hold with full knowledge of every route. If you find an 'internal-only' API with no auth because 'firewall blocks it' — that's the finding, not the mitigation." },
    { title: "Client-side validation as the only validation", symptom: " Beautiful forms reject bad input — attacker bypasses the UI entirely (curl, modified requests); server trusts what arrives.", fix: "Client validation is UX; server validation is the contract. Every field re-validated server-side (type, range, business rules) with an allowlist (schema) not a denylist. Same rule for 'hidden' fields, prices in forms, and admin toggles: any client-controlled value is attacker-controlled." },
    { title: "Rolling your own crypto/protocols", symptom: "A clever XOR 'encryption', custom MAC, homemade token scheme — works in the demo, breaks under a real cryptographer in hours.", fix: "Use vetted primitives through vetted libraries: libsodium, TLS, JOSE (carefully), Argon2id. Nonce reuse in GCM, ECB-mode leaks, non-constant-time compares are the classic homemade failures. If your design starts 'it's like HMAC but faster', stop — that's the vulnerability." },
    { title: "Secrets in the repo/CI/images", symptom: "AWS keys in git history, service creds in Docker ENV baked into public images, tokens pasted in Slack and CI logs.", fix: "Vault/KMS with short-lived dynamic secrets; scanning pre-commit and in CI (gitleaks/trufflehog) as a gate; secret rotation as routine (not an incident-only event). Git history is forever: a leaked key means rotate — deleting the commit is not remediation." },
    { title: "Confusing authentication with authorization", symptom: "'The user is logged in' treated as permission — API returns other users' records when IDs are poked (IDOR); admin endpoints gated only by UI visibility.", fix: "AuthN answers 'who', AuthZ answers 'may they' — per-resource, per-action, deny-by-default. Centralize the policy check (middleware/DB-scoped queries) and audit by asking per endpoint: 'what happens if I call this with another user's object ID?' That question IS the penetration test." },
    { title: "Logs that don't answer 'how would you know?'", symptom: "Incident discovered by a customer or external researcher three weeks in; logs exist but lack auth events, source IPs, or correlation IDs; nothing alerted.", fix: "Log the security events (logins, failures, permission changes, admin actions) with request IDs; alert on the signatures (failed-login bursts, impossible travel, new-device admin). Detection latency is the metric — an unobserved control is a control that failed silently." },
    { title: "Treat scanners as the security program", symptom: "Green SAST/dependency dashboard, followed by a logic-level breach (broken access control, business-logic abuse — none of which scan).", fix: "Scanners catch the shallow, known-signature 80% — necessary, not sufficient. The remaining 20% (access control, logic, trust-boundary) comes from threat modeling + manual design review + pentests. Order matters: model threats first, then pick controls, then scan to verify implementation." },
    { title: "Security requirements bolted on at launch", symptom: "Threat model written AFTER the audit, controls contradict the architecture, security review is a launch-blocking gate everyone resents.", fix: "Threat model at design time (it changes architecture cheaply then); security user stories with acceptance criteria like any requirement; review gates at design and pre-launch; and an explicit risk sign-off (someone senior accepts residual risk knowingly). Retrofit security is 10x cost and half the coverage." },
  ],

  quickReference: [
    { fact: "OWASP Top 10 (2021, still the 2026 reference set): broken access control, cryptographic failures, injection, insecure design, security misconfiguration, vulnerable components, auth failures, integrity failures, logging failures, SSRF." },
    { fact: "Broken access control is the #1 category two editions running — per-object authorization checks (IDOR defense) are the single highest-value habit." },
    { fact: "AuthN vs AuthZ: 'who are you' vs 'may you'. Session fixation → rotate token at login; CSRF → SameSite cookies + token-per-request for state changes; XSS → output-encode by context (HTML/attr/JS/URL differ)." },
    { fact: "Password hashing ladder: Argon2id (memory-hard, modern default) > scrypt > bcrypt > PBKDF2 (acceptable with high iterations); salt per-user embedded; target 100-250ms." },
    { fact: "Symmetric: AES-256-GCM (AEAD — integrity+confidentiality), unique nonce REQUIRED (GCM nonce reuse leaks everything); never ECB (patterns leak, penguin diagram)." },
    { fact: "Asymmetric: RSA-2048+ (OAEP, PSS for signatures) or the modern prefs — Ed25519/X25519; key exchange: TLS 1.3's ephemeral Diffie-Hellman (forward secrecy by construction)." },
    { fact: "Forward secrecy: ephemeral keys per session — past traffic stays safe when the long-term key later leaks; the property that made 'record now, decrypt later' largely obsolete." },
    { fact: "JWT discipline: verify signature AND alg allowlist (reject 'none'/alg-confusion), short exp, check iss/aud — JWTs are signed, NOT encrypted: anything sensitive inside is public." },
    { fact: "CSP + Trusted Types are the actual XSS mitigation stack in browsers; HttpOnly/Secure/SameSite cookie flags and CORS (NOT CSRF defenses — the confusion is an interview trap)." },
    { fact: "NIST 800-207 zero trust: authenticate+authorize every request (mTLS/spiffe), micro-segment, device posture; 'inside the network' is no longer a trust signal." },
    { fact: "Supply chain: SBOM (CycloneDX/SPDX) + Sigstore signing + lockfile integrity hashes + actions pinned by SHA; CI is the crown jewel — the xz/SolarWinds lessons." },
    { fact: "NIST IR lifecycle: Prepare → Detect & Analyze → Contain, Eradicate, Recover → Post-Incident; containment decision (kill vs monitor) is the highest-stakes judgment call." },
    { fact: "Pentest triage wisdom: CVSS scores risk, exploitability decides priority — an 8.0 requiring admin access outranks a 6.0 pre-auth RCE on nothing; fix order follows reachability × impact." },
    { fact: "Legal/privacy stack to know exists: GDPR (EU personal data, breach notification 72h), SOC 2 (controls attestation for B2B sales), ISO 27001 (ISMS), HIPAA (US health) — know which applies before promising 'compliance'." },
  ],

  goDeeper: [
    { title: "OWASP Top 10 + cheat sheets", url: "https://owasp.org/www-project-top-ten/", note: "The canonical web risk categories + per-topic fix cheat sheets (SQL injection prevention, auth, session mgmt)." },
    { title: "OWASP ASVS", url: "https://owasp.org/www-project-application-security-verification-standard/", note: "The verification checklist — what 'secure enough' concretely means per level; the basis for most security review checklists." },
    { title: "NIST SP 800-207 — Zero Trust Architecture", url: "https://csrc.nist.gov/pubs/sp/800/207/final", note: "The zero-trust reference; read it before using the term in an interview." },
    { title: "NIST SP 800-61 — Incident Handling Guide", url: "https://csrc.nist.gov/pubs/sp/800/61/rev2/final", note: "The IR lifecycle source; the playbook structure most SOC runbooks inherit." },
    { title: "PortSwigger Web Security Academy", url: "https://portswigger.net/web-security", note: "Free, hands-on labs for the entire injection/auth/access-control canon — the best interview prep that exists." },
    { title: "Cryptopals challenges", url: "https://cryptopals.com/", note: "Crypto attacks implemented by hand — the fastest way to understand WHY the primitives have rules." },
    { title: "Hacker News / LiveOverflow / MTB security", url: "https://www.youtube.com/@LiveOverflow", note: "Real exploit walkthroughs; the intuition pump for how attackers think economically." },
    { title: "Sigstore / SLSA", url: "https://www.slsa.dev/", note: "Supply-chain integrity frameworks: provenance levels, signing, verification — the 2024-26 CI hardening vocabulary." },
    { title: "MITRE ATT&CK", url: "https://attack.mitre.org/", note: "The adversary tactics/techniques knowledge base — the shared language of detection engineering." },
  ],

  dataTypes: {
    primitives: [
      { syntax: "Asset (the thing protected)", behavior: "Data, service, credentials, capability — anything whose loss violates CIA; ranked by blast radius.", when: "Step one of any threat model: inventory assets and their value — an unranked asset list produces unranked (useless) controls." },
      { syntax: "Threat actor profile", behavior: "Who: script-kiddie / opportunist bot / organized crime / insider / nation-state — capability and motivation bounds.", when: "Calibrates defense: anti-bot ≠ anti-nation-state; design for the actor you actually face (and say which)." },
      { syntax: "Trust boundary", behavior: "The line where data changes privilege/ownership: internet→app, parser→executor, tenant→shared infra.", when: "Threat modeling's unit of analysis: every crossing is where validation, authz, and encoding must occur — and where most vulns live." },
      { syntax: "Control (preventive/detective/corrective)", behavior: "A mechanism affecting a threat: WAF (prevent), log alert (detect), restore (correct).", when: "Layering: every threat gets at least one preventive AND one detective control — the pair, not either alone, is defense in depth." },
    ],
    collections: [
      { syntax: "Attack surface inventory", behavior: "All inputs, endpoints, pipelines, interfaces, and privileges exposed to untrusted actors.", when: "The shrink-this list: fewer endpoints, minimal ports, no debug routes in prod — surface reduction precedes hardening." },
      { syntax: "RBAC / policy set (deny-default)", behavior: "Role→permission mapping, or ABAC rules (subject+resource+env→decision); policy-as-code versioned and testable.", when: "Authorization design: RBAC for coarse, ABAC/ReBAC for multi-tenant; both enforce at the resource with deny-by-default." },
      { syntax: "SBOM (dependency tree)", behavior: "Formal inventory of components + versions + hashes (CycloneDX/SPDX).", when: "The supply-chain map: next CVE drops, the SBOM answers 'are we exposed and where' in minutes — without it you're guessing for days." },
      { syntax: "Detection rules (SIEM content)", behavior: "Log queries/alerts mapping observed events to known techniques (ATT&CK-tagged).", when: "The 'how would you know' layer: coverage = the matrix of techniques × sensors you actually monitor; gaps are silent." },
    ],
    custom: [
      { syntax: "Threat model document", behavior: "Assets, actors, boundaries, enumerated threats (STRIDE), mapped controls, accepted residual risks with named owner.", when: "The design-time artifact security reviews consume; versioned with the architecture — it IS the security architecture's source code." },
      { syntax: "Incident runbook", behavior: "Pre-written per-incident-class procedures: detect signature, containment options, escalation tree, comms/legal triggers.", when: "Written in peacetime; the difference between a calm 2am execution and improvised damage. Update after every incident." },
      { syntax: "Risk register", behavior: "Live list: risk, likelihood, impact, controls, residual, owner, review date.", when: "Governance instrument: makes 'accepted risk' explicit and reviewable — the artifact auditors and boards actually consume." },
    ],
  },

  operators: [
    { syntax: "Risk = likelihood × impact", behavior: "The ranking function for control prioritization; qualitative (low/med/high) or quantitative (ALE = SLE × ARO).", when: "Deciding what to fix first; resist precision theater — a coarse honest ranking beats a fake number, but name the axes." },
    { syntax: "CVSS base score", behavior: "0-10 composite of exploitability × impact metrics; environmental/temporal modifiers adjust per context.", when: "Triage language in scanners and bug bounty tables — but exploitability-in-YOUR-context decides actual priority (see: auth requirements)." },
    { syntax: "Least privilege (operationally)", behavior: "Permissions minimal for the function, scoped in time (short-lived) and space (this resource); deny default.", when: "Applied to humans, services, tokens, CI jobs, containers: IAM roles per function, not per team; per-token scopes, not wildcard." },
    { syntax: "Hash-then-verify (passwords, integrity)", behavior: "Argon2id/bcrypt for secrets (slow+memory-hard); SHA-256+ for data integrity (fast); HMAC for authenticated integrity (keyed).", when: "The confusion to avoid: password hashing and integrity hashing have OPPOSITE requirements (slow vs fast) — using SHA-256 for passwords is the classic mistake." },
    { syntax: "Challenge-response / proof-of-possession", behavior: "Prove holding a secret without revealing it (nonce + MAC/signature); binds freshness (replay defense).", when: "WebAuthn, mTLS, JWT nonce patterns — the anti-replay primitive family; any 'are you still the holder' protocol question." },
    { syntax: "Rate limit (token bucket)", behavior: "Burst-tolerant limiter: capacity + refill rate; per-key (user/IP/API-token) dimensions.", when: "Brute-force damping, scraping control, DoS-lite; per-account + per-IP together (each alone creates an attack on the other)." },
  ],

  inputOutput: [
    {
      lang: "python",
      caption: "Validate at the boundary — allowlist, typed, once",
      code: `from pydantic import BaseModel, Field, field_validator

class OrderIn(BaseModel):
    quantity: int = Field(gt=0, le=10_000)
    sku: str = Field(pattern=r"^[A-Z0-9-]{4,16}$")
    note: str = Field(max_length=500)

    @field_validator("note")
    @classmethod
    def no_control_chars(cls, v: str) -> str:
        if any(ord(c) < 32 for c in v):
            raise ValueError("control characters")
        return v

# Boundary-validation doctrine: parse-don't-validate at the edge —
# one typed schema, allowlist patterns, range checks. Everything
# downstream code receives is then WELL-FORMED by construction, so
# inner code stops re-checking (and stops forgetting to). The
# unvalidated-route is where injection, mass-assignment ('client
# sent is_admin: true'), and integer-overflow bugs breed.`,
    },
    {
      lang: "python",
      caption: "Logging the security-relevant event — enough to answer the IR questions",
      code: `import logging, time

log = logging.getLogger("security")

def log_auth_event(event: str, user: str | None, req_id: str, ip: str) -> None:
    log.info(
        "auth event=%s user=%s req_id=%s ip=%s ts=%d",
        event, user or "-", req_id, ip, time.time(),
    )
    # events: login_success, login_fail, lockout, mfa_stepup,
    #         token_rotate, password_change, permission_denied

# The IR questions logs must answer later: WHO did WHAT from WHERE
# WHEN and WITH WHAT context (request id → correlate across services).
# Anti-patterns: logging passwords/tokens 'for debugging' (that's the
# next leak), no correlation ids (untraceable multi-hop), PII beyond
# need (GDPR collision), and security events at DEBUG level (invisible
# in prod). Log the events, not the payloads.`,
    },
  ],

  loops: [
    {
      lang: "python",
      caption: "The vuln-management loop scanners feed",
      code: `while True:
    findings = ingest(sast_prs, sca_daily, dast_staging, pentest_reports)
    for f in dedupe(findings):
        eff = reachability(f)          # is the path actually exposed?
        priority = f.cvss * (2 if eff else 0.5) * asset_weight(f)
        if priority > FIX_NOW:
            ticket(f, sla=7 if f.exploit_public else 30)
        elif priority > FIX_SOON:
            ticket(f, sla=90)
        else:
            accept(f, owner=tech_lead, reason="unreachable / accepted")
    sleep(days=1)

# The loop's real content is the decisions: dedupe (same root cause),
# reachability-adjust CVSS (the number lies without context), SLA by
# exploitability, and EXPLICIT acceptance with an owner. A backlog
# with silent aging and no named accept-er is how 'known issue' and
# 'breach' become the same sentence in the postmortem.`,
    },
    {
      lang: "python",
      caption: "Key rotation loop — routine, not heroic",
      code: `for key in vault.managed_keys():
    age = vault.age_days(key)
    if age > key.max_ttl:                # e.g. 90d app keys, 24h tokens
        if key.type == "dynamic":        # short-lived by design: just expire
            continue
        vault.rotate(key, overlap_hours=4)   # dual-valid window
        for svc in key.consumers:
            deploy_refresh(svc)               # pick up new key, no outage
    if key.leaked_in_scanner_alerts:
        vault.revoke(key, immediate=True) + page_oncall()

# The practice interviewers reward: rotation as CI-scheduled routine
# with overlap windows (no big-bang cutover), dynamic/ephemeral creds
# wherever the pattern allows, and instant-revoke + blast-radius map
# ready. The anti-pattern: one 3-year-old master key, unknown
# consumers, rotated 'urgently' during an incident.`,
    },
  ],

  functions: [
    {
      lang: "python",
      caption: "AuthN/AuthZ middleware — the one enforcement point, everywhere",
      code: `from functools import wraps

def require_session(fn):
    @wraps(fn)
    def inner(req, *a, **kw):
        sess = load_session(req)             # AuthN: who
        if not sess or sess.expired():
            raise HTTP(401)
        return fn(req, sess, *a, **kw)
    return inner

def require_scope(scope: str):
    def dec(fn):
        @wraps(fn)
        def inner(req, sess, *a, **kw):      # AuthZ: may they
            if scope not in sess.scopes:
                raise HTTP(403)
            return fn(req, sess, *a, **kw)
        return inner
    return dec

@require_session
@require_scope("orders:read")
def get_order(req, sess, order_id):
    return fetch_scoped(order_id, sess.org_id)   # resource-level check

# The architecture point: centralize enforcement (decorators/policy
# engine) so no endpoint 'forgot' it — and still bind the final
# decision to the resource (fetch_scoped). Two layers, one policy,
# every path covered; the 'some endpoints check' pattern is exactly
# how IDOR fleets happen.`,
    },
  ],

  errorHandling: [
    {
      lang: "python",
      caption: "Fail closed — and don't leak through errors",
      code: `def guarded_handler(req):
    try:
        return do_work(req)
    except AuthzDenied:
        return HTTP(403)                       # no stack, no internals
    except Exception:
        log.exception(req_id=req.id)           # FULL detail inside
        return HTTP(500, body={"error": "internal",
                               "req_id": req.id})   # opaque outside

# Two disciplines in one place: (1) FAIL CLOSED on the security path —
# if the auth middleware errors, deny, don't 'let it through to be
# safe for uptime'. (2) Error surfaces are data-exfil channels:
# stack traces leak paths/versions (targeted follow-up), timing leaks
# user-existence, verbose field errors map your schema. Log richly
# INSIDE, return opaquely OUTSIDE, and keep the request id so users
# can reference the exact log line.`,
    },
  ],

  concurrency: [
    {
      lang: "python",
      caption: "TOCTOU — the concurrency bug class security cares about",
      code: `# Time-of-check to time-of-use: the check and the use race
def transfer(from_acct, to_acct, amt):
    if from_acct.balance >= amt:          # CHECK (stale by now)
        from_acct.balance -= amt           # USE — maybe negative now

# The fixes, in order of correctness:
def transfer_safe(from_acct, to_acct, amt, db):
    with db.transaction(isolation="serializable"):   # or SELECT ... FOR UPDATE
        row = db.execute("SELECT balance FROM accounts "
                         "WHERE id=%s FOR UPDATE", (from_acct,)).one()
        if row.balance < amt:
            raise InsufficientFunds()
        db.execute("UPDATE accounts SET balance = balance - %s "
                   "WHERE id = %s", (amt, from_acct))
        db.execute("UPDATE accounts SET balance = balance + %s "
                   "WHERE id = %s", (amt, to_acct))

# TOCTOU is the general form of many vulns: file checks (lstat→open
# symlink swap), privilege checks then use, price checks then charge.
# Every check-then-act on shared state needs atomicity (row locks,
# transactions, or single-statement conditional updates) — otherwise
# 'double-spend by racing the check' is a profitable attack.`,
    },
  ],

  testing: [
    {
      lang: "python",
      caption: "Security regression tests — the IDOR suite as executable memory",
      code: `import pytest, requests

@pytest.mark.parametrize("path,other_user_object", [
    ("/api/orders/123", "order_bob"),
    ("/api/invoices/45", "invoice_alice"),
    ("/api/notes/9", "note_carol"),
])
def test_idor(base_url, alice_headers, path, other_user_object):
    # object belongs to ANOTHER user → must be 404/403, never 200
    r = requests.get(base_url + path, headers=alice_headers)
    assert r.status_code in (403, 404), f"IDOR: {path} leaked"

def test_admin_endpoint_not_guessable(client):
    for verb in ("get", "post", "put", "delete"):
        assert client.open("/admin/drop", method=verb).status_code in (401, 403, 404)

def test_no_leaked_headers(client):
    h = client.get("/").headers
    assert not any("x-powered" in k.lower() or k.lower() == "server" for k in h)

# Security regression tests are the only durable form of pentest
# findings: every finding from every pentest becomes one of these.
# The suite encodes the attack grammar (IDOR grid, verb matrix,
# info-leak headers) so a refactor that re-opens an old hole fails
# CI instead of waiting for next year's pentest to rediscover it.`,
    },
  ],

  performance: [
    { fact: "Security overhead is real and budgeted: TLS handshake ~ms (session resumption cuts it), WAF inline latency ~1-5ms, Argon2id ~100-250ms per login (only at login — never per request), mTLS handshake amortized via connection reuse." },
    { fact: "Rate limiter cost: token bucket in Redis ~1ms; keep the limiter on the hot path OUTSIDE heavier auth where possible (cheap DoS damping before expensive password hashing — order controls cheap-first)." },
    { fact: "Crypto throughput: AES-GCM is hardware-accelerated (AES-NI) — GB/s, negligible; asymmetric ops (RSA verify) are the expensive ones — that's why session tickets/resumption and symmetric session keys exist." },
    { fact: "Log volume discipline: security events are high-signal low-volume (auth, authz, admin); request logs are low-signal high-volume — separate sinks, different retention, or cost makes you quietly turn off the sensors." },
    { fact: "Scanning latency budget: SAST incremental on PR ~minutes; full SCA ~seconds (manifest-based); keep both under the 10min CI mark or devs will bypass — a security gate devs route around is negative security." },
    { fact: "Cache timing side-channels exist in perf-sensitive code: attacker-measurable time differences leak secrets (branch on secret = Spectre family); the fix is constant-time patterns — the reason crypto libraries look 'slow and weird'." },
  ],

  ecosystem: [
    { tool: "Burp Suite", purpose: "The web-app pentest/interception standard (Community edition free for learning).", url: "https://portswigger.net/burp", category: "test" },
    { tool: "OWASP ZAP", purpose: "Open-source DAST + intercepting proxy — CI-able baseline scanning.", url: "https://www.zaproxy.org/", category: "test" },
    { tool: "Semgrep", purpose: "Fast, rule-based SAST — readable rules, PR-friendly annotations.", url: "https://semgrep.dev/", category: "sast" },
    { tool: "gitleaks / trufflehog", purpose: "Secret scanning for repos, history, and CI.", url: "https://github.com/gitleaks/gitleaks", category: "secrets" },
    { tool: "HashiCorp Vault", purpose: "Secrets management + dynamic short-lived credentials + encryption-as-a-service.", url: "https://developer.hashicorp.com/vault", category: "secrets" },
    { tool: "Sigstore / cosign", purpose: "Sign and verify artifacts and provenance — supply-chain integrity.", url: "https://www.sigstore.dev/", category: "supply" },
    { tool: "Metasploit", purpose: "Exploitation framework — the offensive lab for understanding attack mechanics.", url: "https://www.metasploit.com/", category: "offense" },
    { tool: "Wireshark / tcpdump", purpose: "Packet-level visibility — the ground truth of any network security claim.", url: "https://www.wireshark.org/", category: "detect" },
    { tool: "Suricata / Zeek", purpose: "Network detection engines: IDS/IPS + rich flow metadata.", url: "https://suricata.io/", category: "detect" },
    { tool: "Argon2 / libsodium", purpose: "The vetted crypto implementations — password hashing and modern primitives without foot-guns.", url: "https://libsodium.org/", category: "crypto" },
    { tool: "Kyverno / OPA", purpose: "Policy-as-code for clusters and services — versioned, testable authorization rules.", url: "https://www.openpolicyagent.org/", category: "policy" },
    { tool: "MITRE ATT&CK navigator", url: "https://mitre-attack.github.io/attack-navigator/", purpose: "Coverage mapping of techniques vs detections — the detection-gap visualizer.", category: "detect" },
  ],

  versionHistory: [
    { version: "Origins", year: 1970, highlight: "Anderson's 'security controls' memo names the field; salted-password era (Morris-Worm 1988 industrializes the lesson)." },
    { version: "Crypto standardization", year: 1990, highlight: "Public-key crypto matures (RSA/PGP); SSL 1994-5 opens secure web commerce; buffer-overflow era (Morris, Code Red) begins." },
    { version: "OWASP founding", year: 2001, highlight: "OWASP founded; the Top-10 project begins codifying web risk categories — the vocabulary interviews still use." },
    { version: "Applied-crypto moderns", year: 2004, highlight: " bcrypt (1999)/scrypt lineage lands; SSL→TLS transition (TLS 1.2) after BEAST-era attacks; SHA-1 begins its long decline." },
    { version: "Post-Snowden era", year: 2013, highlight: "Mass surveillance disclosed; forward secrecy becomes the default web property; Heartbleed (2014) makes OpenSSL criticality visible to boards." },
    { version: "Supply-chain awakening", year: 2020, highlight: "SolarWinds — build-system compromise as strategic attack; SBOM mandates follow (US EO 14028)." },
    { version: "Argon2 + post-quantum era", year: 2015, highlight: "Argon2 wins the password-hashing competition (wide adoption follows); NIST standardizes post-quantum KEMs/signatures 2022-24 — migration planning starts now." },
    { version: "Zero-trust + AI-attack surface", year: 2023, highlight: "Zero trust becomes procurement language; AI systems themselves become an attack surface (prompt injection as the new injection class)." },
    { version: "Current state", year: 2026, highlight: "Secrets/identity remain the top breach vector; memory-safe languages mandated in government code guidance; SBOM signing is mainstream CI practice." },
  ],

  interview: [
    { q: "Walk me through securing a new web application from scratch.", a: "Start with the threat model, not controls: what are the assets (user data, auth tokens, integrity of actions), who are the actors (opportunistic bots, targeted attackers, insiders), where are the trust boundaries (internet→app, app→DB, tenant→tenant)? Then layer: (1) AuthN — passwordless/WebAuthn or password+TOTP, Argon2id storage, session rotation at login, absolute timeouts; (2) AuthZ — deny-by-default, resource-level checks (scoped queries), one central enforcement point; (3) Input — typed schema validation at the boundary, parameterized queries, context-aware output encoding; (4) Config — headers (CSP, HSTS), SameSite cookies, no debug routes, least-privilege service accounts, no standing secrets (vault); (5) Pipeline — SAST/SCA gates, secret scanning, pinned dependencies/SBOM; (6) Detection — security event logs with correlation IDs, alerting on auth anomalies; (7) Residual risk documented with an owner. The answer's structure IS the evaluation: threat model first, layered controls, and a monitoring answer to 'how would you know.'", difficulty: "hard" },
    { q: "What's the difference between XSS, CSRF, and SSRF — and the fix for each?", a: "XSS: attacker's script runs in YOUR page's context (stored/reflected/DOM) — the browser trusts your origin; fix: context-aware output encoding + CSP (+ Trusted Types for DOM sinks); sanitize rich text with an allowlist sanitizer only. CSRF: attacker's SITE makes the victim's browser send an authenticated request to your site — the browser auto-attaches cookies; fix: SameSite=Lax/Strict cookies + per-request anti-CSRF tokens for state changes (not GET). SSRF: YOUR server is tricked into making requests to internal targets (metadata services, admin panels) — the server's network position is the exploit; fix: URL allowlists, egress proxy, block link-local/metadata IPs, disable redirect-following on fetchers. One-line distinctions to land: XSS = code in your page; CSRF = request your session sends; SSRF = request your server makes.", difficulty: "medium" },
    { q: "How do you store passwords correctly, and why each choice?", a: "Argon2id with per-user random salt (embedded), tuned to ~100-250ms and memory-hard (64-256MB) parameters; bcrypt acceptable legacy (cost 10+). Why each piece: salt — identical passwords hash differently, kills rainbow tables, no downside (embedded in output, no column needed); memory-hard — GPU/ASIC resistant, the whole point of post-2015 design; slow-by-design — brute-force economics, ~250ms is invisible to users, devastating to offline cracking; PHC string format — self-describing params so upgrades don't orphan old hashes. Ops: rehash-on-login to upgrade aged parameters, uniform error+timing on failure, and rate-limit attempts. And the password-hashing vs integrity-hashing distinction: slow+memory-hard for secrets, fast SHA-256 for file integrity — using the fast one for passwords is the classic resume-deleting mistake.", difficulty: "easy" },
    { q: "Explain zero trust like I'm a VP, then the engineering version.", a: "VP version: 'we used to secure the castle — hard walls, anything inside trusted. Zero trust says there is no inside: every door checks ID every time, so a stolen badge at the front gate buys nothing deeper.' Engineering version (NIST 800-207): no implicit trust from network location; every request authenticates and authorizes per-action — identity via strong AuthN (mTLS/SPIFFE for services, SSO+MFA for humans), policy evaluated per request (PEP/PDP), micro-segmentation so compromise is local, device posture in the decision, and continuous verification rather than session-long trust. Migration reality: start with the crown jewels — service-to-service mTLS and per-request authz on internal admin paths; a VPN-plus-flat-network retrofit is the anti-pattern zero trust exists to retire.", difficulty: "medium" },
    { q: "What's in your CI/CD pipeline's security gates?", a: "Ordered as the pipeline runs: pre-commit secret scan (gitleaks) → PR SAST (Semgrep: injection/authz rules, not just dependency noise) + SCA with severity gate (fail on critical+reachable, not lint-everything) + lockfile integrity pinning → third-party actions pinned by SHA, never tags (typosquatting/hijack vector), runner isolation (no shared self-hosted runners on public repos) → build signing (Sigstore/cosign) + SBOM (CycloneDX) attached as artifact → deploy: image signed, admission policy verifies signature+provenance before the cluster runs it. Two governance points: the publish path (who can release an artifact) is the crown jewel — protect it with environment gates, and a vuln backlog with SLAs by reachability, not raw CVSS sorting. The sentence to land: 'CI is the most valuable attack surface we own — one compromise there ships malicious code signed by our own key.'", difficulty: "hard" },
    { q: "You find a critical RCE in an internet-facing service. What are your first 30 minutes?", a: "Contain first, understand second (IR doctrine — NIST 800-61 order): (1) confirm reachability & exploitability (is it actually exposed and pre-auth?), page the on-call + incident channel, start the incident clock + notes with timestamps; (2) contain by blast radius — WAF virtual patch/rule if precise, else disable the affected route/feature, else take the service down (the containment-vs-availability judgment is a business call — make it explicitly, with the blast radius as the argument); (3) preserve evidence BEFORE wiping: snapshot memory/disks (the malware tells you the dwell-time story), pull logs for the signature across the fleet (was it already exploited?); (4) rotate any credentials the service could expose (only after evidence capture); (5) fix: patch or config mitigation, then deploy; (6) communicate per the runbook (legal/customer notification triggers — GDPR 72h clock); (7) post-incident: detection gap analysis ('why did we find this, not our monitors?') + regression test. The interview point: containment decision comes from blast-radius math, evidence capture precedes remediation, and 'how would we have known' is the follow-up you volunteer unprompted.", difficulty: "hard" },
    { q: "TLS 1.3 — what changed and why does it matter?", a: "Faster and safer by design: 1-RTT handshake (vs 2 in 1.2 — the QUIC/HTTP3 web-speed motivation), and mandatory ephemeral Diffie-Hellman — forward secrecy by construction: every session's keys are throwaways, so a future server-key compromise cannot decrypt recorded traffic. Cipher suite bloat deleted (the legacy ciphers — CBC modes, RSA key transport, RC4/3DES — that made downgrade and cross-protocol attacks possible), AEAD-only (GCM/ChaCha20-Poly1305), encrypted handshake (server cert hidden from passive observers), zero round trips optional (0-RTT with replay caveats — the one new foot-gun: only for idempotent requests or with anti-replay). The interview soundbite: 1.3 removed the negotiation surface where most historical TLS attacks (FREAK/Logjam/poodle lineage) lived, and made 'record now, decrypt later' largely obsolete for modern traffic.", difficulty: "medium" },
    { q: "How do you handle secrets in a cloud environment?", a: "No long-lived static credentials anywhere they can be committed: humans via SSO federation (no IAM users), services via short-lived tokens (IRSA/OIDC in EKS, workload identities elsewhere) — the identity platform vouches, no stored key to leak. Where static keys are unavoidable: vault-managed, scoped per-consumer (never one org-wide key), rotation on a routine with dual-validity overlap (no big-bang), and a consumers map so revocation is minutes not days. Detection net: gitleaks pre-commit + CI scan, cloud secret-scanning on repos, DLP alerts on unusual credential usage. The economics to state: leaked keys have no 'undo' — rotation is the only remediation (git history is forever), so the design goal is credentials that expire themselves before they can leak: 'if the TTL is shorter than the median time-to-leak, you're structurally safe.'", difficulty: "medium" },
    { q: "What makes IDOR the most common finding, and how do you eliminate it?", a: "Because it's an absence bug: endpoints where a resource-level authz check SHOULD be and isn't — nothing looks wrong, scanners mostly miss it (no signature — it's logic), tests pass (the tester only requests their own objects), and the exploit is a URL edit. Elimination is architectural, not vigilance: (1) fetch-and-authorize fused in one query (WHERE id = ? AND org = ?) — never get-then-check (TOCTOU + missed branches); (2) one central enforcement layer (middleware/policy engine) so 'forgot' is structurally impossible rather than a habit; (3) GUIDs reduce enumeration but are NOT a control ('unguessable' ≠ unauthorized — obscurity again); (4) the audit instrument: per-endpoint grid test — 'call every route with an object you don't own, assert 404' — as a security regression suite; (5) mass-assignment adjacent: accept-list fields at the boundary, never client-supplied role/is_admin. The closing line: IDOR persists because teams test the happy path of access, never the negative space of it.", difficulty: "medium" },
    { q: "Symmetric vs asymmetric encryption — when do you actually use each?", a: "Neither alone: real systems use both, because they solve different problems. Symmetric (AES-GCM, ChaCha20-Poly1305): one shared key, fast (GB/s with hardware support), both parties already share a secret — used for the bulk data, and AEAD modes give confidentiality + integrity in one. Asymmetric (RSA-OAEP, X25519 ECDH, Ed25519): key pairs, solves distribution/signature problems symmetric can't — key agreement between strangers, digital signatures (authenticity + non-repudiation), but 1000x slower for bulk. So every protocol stacks them: TLS = asymmetric handshake agrees a symmetric session key → bulk data flows symmetric; encrypted-at-rest systems = KMS-wrapped data keys; signed artifacts (Sigstore) = asymmetric signature over a hash. Interview gold: name the third thing people conflate — hashing (one-way, integrity/passwords) — and state the combinatorics: 'asymmetric to establish trust, symmetric for speed, hashing for integrity and password storage.'", difficulty: "easy" },
    { q: "How do you secure a multi-tenant SaaS's data isolation?", a: "Layered, with the DB as the last wall: (1) tenant scoping enforced structurally — every query tenant-filtered at the data layer (ORM-level default scope, or a row-level-security policy in Postgres — the strongest form: the DB refuses tenant-crossing even if the app is buggy); (2) pooling/caching keyed by tenant with cache-key discipline (one leaked cache key = cross-tenant bleed); (3) authz never inferred from ID alone — resource checks include tenant ownership (IDOR × multi-tenant = the worst breach class); (4) noisy-neighbor and side-channel controls (per-tenant quotas; CPU/row-based query timeouts — heavy query as a probe); (5) encryption boundaries per compliance (per-tenant keys via KMS envelope encryption where contracts demand); (6) exports/URLs/log lines carry tenant context and are scrubbed — cross-tenant log bleed is a real incident category. Say the trade-off: shared-schema+RLS = cheap + strong policy; schema-per-tenant = stronger isolation, operational cost at thousands of tenants; DB-per-tenant = the top-tier isolation for the highest-paying regulated tier. Match the tiering to the contract.", difficulty: "hard" },
    { q: "JWTs — the security pros and cons in practice.", a: "Pros: self-contained claims (sub/iss/aud/exp/scope) so stateless verification (one public-key check, no session-store read), cross-service standard, decent ecosystem. Cons/traps: 'stateless' is only true for ≤exp lifetime — revocation requires a denylist (state again); alg confusion (verify with an ALGORITHM allowlist — reject 'none'/'alg' mismatches, the classic bypass); claims are plaintext-base64 (signed ≠ encrypted — nothing sensitive inside); size (cookies vs headers, 4KB limits); exp/iss/aud MUST be validated explicitly, not assumed. When stateful server-side sessions beat JWTs: web apps needing instant revocation and logout-everywhere; JWTs shine: service-to-service (short-lived, verified signatures) and cross-domain SSO federation. The mature line: 'a JWT is a signed assertion, not a session — use it where assertions fit and don't smuggle a session into one.'", difficulty: "medium" },
    { q: "What's your response to 'we need to be SOC 2 / GDPR compliant'?", a: "Compliance is a controls-attestation exercise, not a security program — treat the audit as forcing function: map the real controls you need (which mostly overlap: access control, encryption, logging, IR, change management), fill genuine gaps, then produce evidence. GDPR specifically: lawful basis + data inventory (you cannot honor deletion rights on data you don't know you hold), minimization, DPA with processors, breach notification clock (72h — rehearse it: your IR runbook must produce the facts in time), DSR workflows (access/deletion as engineering ticket types). SOC 2: pick the trust-services criteria, evidence automation (auditor wants logs of controls working over a period — automate collection, don't screenshot). The interview point: say the failure mode out loud — 'audit-shaped security' (controls that produce evidence but not risk reduction: a WAF in monitor-only mode with a dashboard) — and design controls that an auditor AND an attacker would both acknowledge.", difficulty: "medium" },
    {
      q: "How does TLS certificate validation actually work — walk the chain.",
      a: "The validation walk: (1) the SERVER presents its leaf cert + the chain (leaf + intermediates; the root must be in the CLIENT's trust store); (2) each cert is signed by its issuer's key — validation = verifying each signature up the chain (leaf ← intermediate ← root) + the hostname match (SAN entries — the CN-is-deprecated note) + the validity window (the expiry check: the #1 production outage class — 'the cert expired Saturday') + revocation status (CRL/OCSP/OCSP-stapling (the stapling: the server presents the OCSP response (the RTT-elimination + the privacy story: the CA doesn't see every client's request)) — and the soft-fail reality (OCSP-unreachable = most clients proceed: the revocation-checking honesty tier: CRLite/CRLSets as the browser answer)); (3) the trust anchor: the root store (the OS/browser bundle: the 'who decides what's trustworthy' political story + the Let's-Encrypt revolution's effect on the ecosystem). The adjacent facts: pinning (the 'this-site-must-present-THIS-key' client-side assertion (the HPKP death (the self-DoS footgun) vs the app-embedded pinning (the mobile-app discipline)), certificate transparency (the CT-log public record (the 'nobody can silently issue a rogue cert for a domain' audit: the SCT-embedding in certs), and the 'why doesn't the chain verify' debugging kit (openssl s_client -showcerts (the chain-included-vs-not (the classic misconfiguration: the server presents only the leaf (every non-CA-in-store client fails) — the 'works-in-browser-works-not-in-java' story (some stacks fetch intermediates (AIA), most don't)). Interview close: 'signature-chain-to-a-trusted-root + hostname + validity + revocation-soft-fail — and the #1 real-world failures are expiry and incomplete-chain presentation.'",
      difficulty: "hard",
    },
    {
      q: "Design the security for an OAuth2-based API.",
      a: "The trust model: OAuth2 = DELEGATED authorization (the user grants the app scoped access via the auth-server's tokens — never credentials-sharing). The grant choice (the decision): authorization-code+PKCE (the universal default now (the code-interception defense: the code-verifier/bound-to-caller — even public clients (SPAs/mobile))), client-credentials (the machine-to-machine service-to-service (no user context)), refresh-rotation (the one-time refresh tokens: the reuse-detection (the replayed-refresh = the theft signal: the token-family revocation)), device/legacy flows as the specialist cases. The security mechanics on top: token lifetimes (the short-access (~5-15min) + the rotating-refresh: the 'a stolen access token has a bounded life' economics), the scope-minimization discipline (the 'least-privilege scopes' (the read:profile vs write:everything), the audience/issuer validation (the aud/iss checks (the 'token minted for service A used at service B' confusion class (the resource-server MUST validate aud)), the state-parameter CSRF defense (the authorization-request round-trip nonce), the redirect-uri exactness (the open-redirect-token-leak family: the historically-exploited class), and the storage question (the browser tier: the SPA's access-token-in-memory + refresh-in-cookie (the XSS-token-theft trade (the BFF-pattern: the backend-for-frontend as the token-holder tier))). The API-serving side (the resource server's job): the signature/JWKS validation (the jwks-uri key-rotation (the key-roll story), the alg allowlist (the RS256-only: the 'alg:none' history lesson), the scope-enforcement per endpoint (the deny-default authorization layer), and the audit-logging (who-brought-which-token-to-which-endpoint). Interview close: 'auth-code+PKCE, short-lived tokens + rotating refresh, scopes as least-privilege, aud/iss validated at every resource server, tokens never in localStorage — and the BFF for SPAs.'",
      difficulty: "hard",
    },
    {
      q: "What's OWASP's advice on API security specifically — the API Top 10?",
      a: "OWASP API Top 10 (2023) — the API-specific classes (distinct from the web-app Top 10: APIs expose OBJECTS + business-logic, not pages): API1 Broken Object Level Authorization (BOLA — the IDOR family at API scale: /api/orders/{id} without the ownership re-check (THE #1 API vuln: every object endpoint re-verifies the caller-owns-it)), API2 Broken Authentication (the token-handling mistakes: the missing-expiry-validation, the weak-key JWT (the HS256-shared-secret story), the 'authenticated-but-not-authorized'), API3 Broken Object Property Level Authorization (the mass-assignment family at the field level (the request-body carrying is_admin/price: the field-allowlist discipline at the boundary)), API4 Unrestricted Resource Consumption (the rate/quota/payload limits (the DoS-by-API-design: the unbounded pagination/the billion-row-filter)), API5 Broken Function Level Authorization (the role-tier-confusion (the admin-endpoint-reachable-by-regular-user: the 'the UI hides it but the API serves it' class)), API6 Unrestricted Access to Sensitive Business Flows (the abuse-of-the-flow (the resale/scalper patterns (the business-logic rate-shaping: the 'the purchase-flow-is-the-attack-surface')), API7 SSRF (the server-fetches-your-URL (the webhooks/importers/URL-preview endpoints (the metadata-IP + the redirect-following stories)), API8 Security Misconfiguration (the CORS/verbose-errors/debug-endpoints/default-creds tier), API9 Improper Inventory (the zombie-APIs (the v1-still-live-and-unpatched: the 'you can't secure what you didn't know existed' class (the API inventory as the #1 governance tool)), API10 Unsafe Consumption of APIs (the trust-the-upstream-API-too-much (the SSRF-from-the-partner's-API, the unvalidated-third-party-responses). Interview close: 'BOLA is #1 for a reason — object-level re-authorization on every endpoint; the rest is the API-shaped rest of OWASP: mass-assignment, rate-limits, role-confusion, zombie-inventory.'",
      difficulty: "medium",
    },
    {
      q: "How do you do threat modeling in practice — the four-step session?",
      a: "The four steps (the STRIDE-per-element method): (1) MODEL the system (the diagram: the trust boundaries + the data flows (the boundary-crossings = where every threat lives: external→app, app→db, tenant→tenant — the diagram-the-system-honestly step (the temp-files/the-shadow-APIs people forget to draw)); (2) IDENTIFY threats per element (STRIDE as the checklist: per data-flow: Spoofing (who fakes whom), Tampering (in-transit modification), Repudiation (deniable actions), Info disclosure (leaks), DoS (exhaustion), Elevation (privilege creep) — walk each flow × each category: the systematic sweep that beats brainstorming-by-worry); (3) MITIGATE (the control per threat: existing-covered vs gap (the 'we do have a WAF there' vs the 'nothing covers that' list — the honest gap inventory), the prevention-detection pair discipline (each threat gets one of each: the defense-in-depth requirement)); (4) RESIDUAL + sign-off (the leftover risks with an owner + a review-date (the named-accepter: the 'someone senior knowingly accepted this' governance artifact)). The practical craft: the time-box (the 2-hour session with the architect + security + the one-who-knows-the-actual-deployment (the ops-person's presence catches the 'the prod has debug-mode-on' reality)), the diagram-as-the-artifact (the model lives in the repo, versioned with the architecture), and the anti-patterns to name: 'threat-modeling-the-ideal-system' (the drawn-architecture ≠ the deployed one: the shadow-endpoints/legacy-paths), and the 'one-and-done' (the model decays: every architecture change re-runs the delta review). Interview close: 'diagram with real trust boundaries → STRIDE-sweep per flow → mitigation-pairs (prevent+detect) → the named residual-owner — 2 hours, versioned, refreshed on change.'",
      difficulty: "medium",
    },
    {
      q: "What is the blast-radius principle and how do you apply it?",
      a: "The principle: design so that any single compromise is bounded in what it can reach — the question 'what can the attacker do FROM the compromised vantage' is asked at every layer and the answer engineered smaller. The applications by tier: (1) IDENTITY blast-radius (the compromised-credential question (the one-admin-account-reaches-everything failure: the least-privilege-per-service-account discipline (the scoped-per-function creds (the 'the CI credential could read the whole DB' → the 'it can deploy one service' (the permission-set-bounded design))), the MFA-tier segmentation (the step-up for the dangerous actions (the 'the stolen session can't rotate the AWS root' tier))); (2) NETWORK blast-radius (the flat-network failure (the once-you're-in-you're-everywhere: the segmentation (the per-tier-segment/microsegmentation (the east-west controls: the default-deny-between-services (the 'the compromised web-tier can't reach the DB directly' geometry)))); (3) DATA blast-radius (the encryption-scoping (the per-tenant keys (the one-key-exposed ≠ the-whole-customer-base), the data-locality/isolation tiers (the shared-schema-RRLS vs the schema-per-tenant trade))); (4) ACTION blast-radius (the agent/automation tier (the least-privilege-tools + the human-gates on irreversible actions (the 'the compromised workflow-bot can't rm -rf prod' bound))); (5) TIME blast-radius (the short-lived-everything doctrine (the 1-hour-credentials (the TTL < the time-to-leak discipline (the 'it expires before it can be sold'))). The measurement: the compromise drill ('we lost this credential — what exactly can happen?' as a periodic tabletop: the blast-radius-mapped answer). Interview close: 'at every layer ask what the vantage-reaches and shrink it: least-privilege identities, segmented networks, per-tenant keys, gated irreversible actions, short-lived everything — and drill it as a tabletop.'",
      difficulty: "medium",
    },
  ],

  comparisons: [
    { vs: "Deny-by-default vs allow-by-default policies", whenThis: "Security default: unknown = blocked; adding access is a deliberate, reviewed act — every serious production posture.", whenThat: "Convenience default: unknown = allowed; historically how internal tools ship — acceptable only on air-gapped dev sandboxes, fatal on anything routable." },
    { vs: "SAST vs DAST vs SCA", whenThis: "Source-level rule matching (injection patterns, tainted flows) — catches classes pre-runtime, PR-speed with Semgrep-style tools.", whenThat: "DAST: black-box probing of running endpoints (auth bypasses, misconfig); SCA: known CVEs in dependencies — the supply-chain gate. Full program runs all three; each sees what the others can't." },
    { vs: "Vault/dynamic secrets vs static keys", whenThis: "Short-lived, per-consumer, auto-expiring credentials — leaked keys die before they're sold; rotation is structural.", whenThat: "Long-lived shared keys — operationally simple, economically suicidal: one leak = indefinite access until manually rotated, and the consumer map is unknown." },
    { vs: "WAF vs code-level fixes", whenThis: "Rapid virtual patching + generic rule layers (SQLi/XSS signatures) — buys time and catches the untargeted 80%.", whenThat: "Parameterization/encoding/authz in code — the actual fix; WAF is a bandage over unfixed code, bypassable by motivated attackers (encoding tricks, grammar nuance). Use WAF as airbag, not brakes." },
    { vs: "Pentest vs bug bounty vs threat modeling", whenThis: "Time-boxed expert probing of scope — deep, scheduled, expensive; findings are snapshots.", whenThat: "Bounty: continuous crowd probing of exposed surface — shallow+wide, needs mature triage; threat modeling: design-time coverage of what scanners can't see (logic, trust boundaries). Mature orgs run all three; the model catches what neither test will ever find." },
  ],
};

export default sheet;
