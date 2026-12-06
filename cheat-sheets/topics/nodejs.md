# Node.js

**Category:** Topics · **Tier:** Topic · **Tags:** javascript-runtime, server, async, event-loop, backend, v8, npm · **First released:** 2009 · **Author:** Ryan Dahl · **Last updated:** 2026-12

> JavaScript on the server — a V8-powered, event-loop-first runtime for APIs, tooling, and everything npm touches.

---

## TL;DR

- Node.js is a JavaScript runtime built on Chrome's V8 engine plus libuv: single-threaded event loop, non-blocking I/O, and an async-first standard library. It excels at I/O-heavy servers, tooling, and scripts that live close to the npm ecosystem.
- It powers a huge share of backend APIs (Express/Fastify/Hono/NestJS), BFF/SSR layers, CLI tooling, build systems, and desktop runtimes (Electron). TypeScript 7's Go rewrite and Bun/Deno have sharpened the tooling space, but Node remains the compatibility center of gravity.
- Reach for Node when the workload is I/O-bound (APIs, proxies, realtime), when you want one language across client and server, or when the npm ecosystem is the product (tooling, serverless functions).
- Avoid Node for CPU-bound number crunching (worker_threads help but C/Rust/Go win), hard-realtime systems, and memory-tiny containers — the baseline V8 heap is heavier than a Go binary.

## Core Mental Model

**One thread, one loop, zero blocking.** Every Node process runs a single JavaScript thread with an event loop: it takes a callback/promise from a queue, runs it to completion, then the next. Nothing ever preempts your code — that's why data races on plain JS objects don't exist. The trade-off: any synchronous work (JSON.parse of a 200MB file, a hot loop, a blocking regex) freezes EVERYTHING — every request, every timer. So the standard library and every serious library do I/O via libuv's thread pool and OS async APIs (epoll/kqueue/IOCP), handing results back as callbacks/promises. Master the loop phases (timers → pending → poll → check → close) and you can predict exactly when any callback runs.

## Must-Know Constructs

| Syntax | Behavior | When to use |
| --- | --- | --- |
| const p = fs/promises.readFile(path) | Promise-based stdlib module — all async stdlib APIs have promise forms. | Default for new code: await, no callback pyramids, better stack traces. |
| const r = await fetch(url) | Global fetch (undici) — HTTP/1.1 + HTTP/2 client with WHATWG API. | All outbound HTTP from Node 18+. No more axios/node-fetch for basic cases. |
| const s = createServer((req,res) => {}) | Raw HTTP server — req/res streams with events. | Learning, proxies, or behind a framework (Fastify/Hono build on this). |
| new Worker(filename) | worker_threads — real OS threads with isolated JS contexts, message-passing. | CPU-bound work (hashing, parsing, ML preprocessing) without freezing the loop. |
| const c = new AbortController() | Standard cancellation signal — fetch, timers, and most async APIs accept it. | Request timeouts, client disconnects, shutting down cleanly. |
| stream.pipeline(src, ...transforms, dest) | Composes streams with error propagation and cleanup. | File/crypto/HTTP pipelines. NEVER pipe() manually in new code. |
| queueMicrotask(fn) / process.nextTick(fn) | Run fn before the next macrotask (microtask queue / nextTick queue). | Deferring work while keeping 'synchronous-ish' ordering — rare in app code. |
| node --watch app.js | Built-in watch mode — restart on change, no nodemon. | Development since Node 19. |
| node --test | Built-in test runner (node:test) with assertions, mocks, coverage. | Small-to-mid projects without adding vitest/jest. |
| ESM: import ... from './x.js' | Native ES modules (.mjs or type:module) — sync resolution, top-level await. | Default for new packages; CommonJS remains for legacy. Dual packages are pain — pick one. |
| import { schedule } from 'node:timers/promises' | Promise timers: await setTimeout(100) / setInterval async iteration. | Retry backoff, polling loops — replaces callback timers. |

## Idiomatic Patterns

**Fastify service with graceful shutdown (production shape)**

```javascript
import Fastify from "fastify";

const app = Fastify({ logger: true, bodyLimit: 1_048_576 });

app.get("/users/:id", async (req, reply) => {
  const { id } = req.params as { id: string };
  const user = await db.user.findById(id);
  if (!user) return reply.code(404).send({ error: "not_found" });
  return user;                    // serialized by fast-json-stringify
});

app.setErrorHandler((err, req, reply) => {
  req.log.error({ err }, "request failed");
  const status = err.statusCode ?? 500;
  reply.code(status).send({ error: status === 500 ? "internal" : err.message });
});

// SIGTERM → stop accepting, finish in-flight, close DB — 10s budget
for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => {
    app.close().then(() => db.$pool.end()).then(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}

await app.listen({ port: 3000, host: "0.0.0.0" });
```

**Fetch with timeout, retries, and backoff**

```javascript
async function getJSON(url, { retries = 3, timeoutMs = 10_000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ac.signal });
      if (res.status >= 500 && attempt < retries) throw new Error("5xx");
      if (!res.ok) throw new HTTPError(res.status, await res.text());
      return await res.json();
    } catch (err) {
      if (attempt === retries || !isRetryable(err)) throw err;
      await setTimeout(2 ** attempt * 250 + Math.random() * 100); // exp backoff + jitter
    } finally {
      clearTimeout(t);
    }
  }
}

const isRetryable = (e) => e?.name === "AbortError" || e?.name === "TypeError" || /5xx/.test(e?.message ?? "");
```

**Streams: process huge files without loading them**

```javascript
import { createReadStream } from "node:fs";
import { createGzip } from "node:zlib";
import { pipeline } from "node:stream/promises";
import { parse } from "csv-parse";

// 10GB CSV → gzip, line by line, constant memory
await pipeline(
  createReadStream("huge.csv"),
  parse({ columns: true }),
  async function* (rows) {
    for await (const row of rows) {
      if (row.status === "ok") yield JSON.stringify(row) + "\n";
    }
  },
  createGzip(),
  createWriteStream("out.jsonl.gz"),
);

// Backpressure is handled by pipeline: if the disk is slow, the
// file read pauses automatically. No manual pause/resume.
```

**Worker threads for CPU-bound work**

```javascript
import { Worker } from "node:worker_threads";
import { fileURLToPath } from "node:url";

function runWorker(payload) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./hash-worker.mjs", import.meta.url), {
      workerData: payload,
    });
    w.on("message", resolve);
    w.on("error", reject);
    w.on("exit", (code) => code !== 0 && reject(new Error("worker exit " + code)));
  });
}

// hash-worker.mjs:
//   import { parentPort, workerData } from "node:worker_threads";
//   parentPort.postMessage(heavyCompute(workerData));

// Pool for sustained CPU work: reuse piscina in production —
// it manages a worker pool with task queues and transferable buffers.
import { Piscina } from "piscina";
const pool = new Piscina({ filename: "./hash-worker.mjs" });
const results = await Promise.all(chunks.map((c) => pool.run(c)));
```

**Event loop health: the liveness pattern**

```javascript
// Detect loop stalls > 500ms in production (leaky abstraction alert)
let last = performance.now();
setInterval(() => {
  const delta = performance.now() - last;
  if (delta > 500) metrics.histogram("event_loop_stall", delta);
  last = performance.now();
}, 100).unref();

// Blocked-loop smells to grep for:
//   JSON.parse on unbounded input   → stream + partial parse
//   sync fs.*                       → fs/promises
//   crypto.pbkdf2Sync               → promisified version
//   big regex on user input         → RE2 or timeouts
//   await in a for-loop of 10k IOs  → batch with Promise.all + limit

// pino with async logging keeps the loop free under load
```

## Common Pitfalls

1. **Assuming CommonJS in new packages** — *Symptom:* require() of ESM fails or behaves inconsistently across Node lines. *Fix:* Pick one module system per package (type field). Node 22+ can require(esm) synchronously, but design new packages ESM-first.
2. **Blocking the event loop with sync code** — *Symptom:* Every request and timer freezes while one handler runs — p99 latency spikes to seconds; health checks fail. *Fix:* No sync fs/crypto/regex on hot paths. Use fs/promises, stream large inputs, move CPU work to worker_threads or a side service. Monitor event-loop delay (watchdog interval pattern).
3. **Unhandled promise rejections crash the process** — *Symptom:* Node 15+: an un-awaited rejection with no handler terminates with ERR_UNHANDLED_REJECTION. *Fix:* Always await or .catch; add process.on('unhandledRejection') as a safety net that logs and alerts; frameworks' error handlers only cover their own request scope.
4. **Forgetting keep-alive on outbound fetch** — *Symptom:* Every request pays TCP+TLS setup — throughput collapses and ephemeral ports exhaust under load. *Fix:* Use an undici Agent with keepAlive, or a shared fetch dispatcher. For custom agents: set connections per origin and timeouts; never construct a new client per request.
5. **Memory leaks via forgotten timers and listeners** — *Symptom:* RSS grows until OOM after hours/days; heap snapshot shows thousands of Timeout/socket objects. *Fix:* clearTimeout on shutdown paths; server.close() + track connections; EventEmitter has a max-listeners warning for a reason — never ignore it (leak signature).
6. **Callback-style APIs leaking into async code** — *Symptom:* Mixed paradigms: callback pyramids around awaited code, race conditions from half-migrated code. *Fix:* util.promisify legacy callbacks (or use fs/promises directly). New code: async/await only. Lint with no-floating-promises (TS) to catch un-awaited calls.
7. **Naive JSON.parse on untrusted payloads** — *Symptom:* A 500MB body or deeply nested JSON freezes the loop; prototype-pollution keys (__proto__) corrupt objects. *Fix:* Enforce body limits at the framework layer, stream-parse big payloads (jsonparse), and harden with Object.create(null) / schemas for untrusted input.
8. **Blocking startup with top-level awaits** — *Symptom:* Service listens 30s after boot because config/DB/secret fetches are awaited inline. *Fix:* Lazy-init clients (first-use), cache config with TTL, or await in the request path where acceptable. K8s readiness probes cover slow boots better than blocking init.
9. **EPIPE/EMFILE crashes from uncapped concurrency** — *Symptom:* Crashes under burst load: 'too many open files' or socket hang-ups. *Fix:* Cap concurrent I/O with a semaphore (p-limit), retry with backoff, and set ulimit/conn limits explicitly. Inbound: framework/body limits; outbound: agent max sockets.

## Production / Interview Quick Reference

- Learning path: Node docs guides → Fastify quickstart → node:test → deploy behind a reverse proxy or Fly/Railway. `learning`
- Current lines (Nov 2026): Node 26 'Lithium' is Active LTS (26.13.0, Oct 2026); 24 'Krypton' and 22 'Jod' in maintenance. Node 26 shipped Temporal enabled by default + V8 14.6. `version`
- Node 26 (May 2026) enabled Temporal by default — the modern date/time API replacing moment/luxon; V8 14.6 adds Map.getOrInsert and Iterator.concat. `version`
- Global fetch/undici (Node 18+) and WebStreams make the WHATWG platform APIs first-class; Node implements more of the web platform every release. `version`
- Event loop order: timers → pending callbacks → poll (I/O) → check (setImmediate) → close; microtasks + process.nextTick drain between phases. `behavior`
- process.env is a real object but reads are cheap; still, validate+freeze config once at startup (envalid/zod), don't parse per-request. `perf`
- The stdlib test runner (node:test) covers most unit needs; vitest for UI-adjacent code; both run with zero config. `test`
- npm audit / better: pip-audit-style scanning via npm audit signatures or osv-scanner; lockfile (package-lock.json) must be committed. `security`
- Permissions system (Node 20+ --experimental-permission, stable path in later lines) runs with denied fs/child_process by default — defense in depth for CLIs. `security`
- Stack Overflow 2026: JavaScript used by 62% — the top language for the 12th straight year; Node-specific frameworks remain the top backend group. `usage`
- CommonJS vs ESM: type:'module' is the default for new packages; require() of ESM is supported from Node 22+ (synchronous). Dual-package hazard: avoid shipping both entry styles. `migration`
- Cluster mode (node:cluster) spawns per-core processes — still the simplest vertical scale; PM2/K8s replicas handle it at the deploy layer instead. `perf`
- ALT stack (2026): Node 26 + Fastify 5 + pino + @nestjs where structure is needed; Hono for edge-portable handlers. `ecosystem`
- V8 snapshots and compile cache (NODE_COMPILE_CACHE) cut startup 20-60% for CLI tools — zero-config since Node 22. `perf`

## Go Deeper

- [Node.js official docs](https://nodejs.org/docs/latest/api/) — The API reference is genuinely readable — the stream, event-loop, and worker_threads chapters are the ones that pay off.
- [Node.js Best Practices (goldbergyoni)](https://github.com/goldbergyoni/nodebestpractices) — The 100k-star production checklist: error handling, security, structure, testing — audit your repo against it.
- [The Node.js Event Loop — official guide](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) — Loop phases, nextTick vs microtasks, setImmediate vs setTimeout(0) — the canonical explanation.
- [undici — the HTTP client behind fetch](https://undici.nodejs.org/) — Understand agents, interceptors, and why fetch in Node is not just 'curl'.
- [Node.js Release schedule](https://github.com/nodejs/release) — LTS calendar — plan upgrades before your line hits maintenance.

## Data Types Deep Dive

### Primitives

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Buffer | Fixed-length raw bytes; Uint8Array subclass with encoding helpers. | Binary I/O: sockets, files, crypto. Convert to string only at the edges. |
| string | UTF-16 internally; decode(buf, 'utf8') at boundaries. | All text. Buffer.from(str) for wire formats — never concatenation tricks. |
| URL / URLSearchParams | WHATWG URL parsing — global since Node 10. | Always, instead of string-splitting URLs; handles edge cases correctly. |
| AbortSignal | Cooperative cancellation primitive shared by fetch/timers/streams. | Every network call with a deadline; request-scoped cancellation. |

### Collections

| Syntax | Behavior | When to use |
| --- | --- | --- |
| Map / Set | Ordered keyed collections; keys by identity (objects OK). | Caches with object keys, dedupe. Map over plain objects when keys aren't strings. |
| AsyncIterable | for await ... of — streams implement it. | Row-by-row consumption of sockets/files/queues with backpressure for free. |
| Web Streams (ReadableStream) | WHATWG streams — interop with fetch bodies and the browser. | Edge-portable code; Node streams when you need pipeline() power tools. |
| node:stream.Readable/Writable/Transform | Event-emitting streams with backpressure (pause/resume). | File pipelines, protocol handling — via stream/promises pipeline(). |

### Custom types

| Syntax | Behavior | When to use |
| --- | --- | --- |
| EventEmitter | Pub/sub base class: on/once/emit, max-listeners guard. | Bridging callbacks to async (once(emitter, 'done')), SDKs. Prefer promises for new APIs. |
| workerdata messages | Structured-clone messaging between threads; transferables move buffers zero-copy. | CPU fan-out — pass ArrayBuffers, not JSON strings, for big payloads. |
| WeakMap/WeakRef caches | Entries collectable when keys die — FinalizationRegistry hooks. | Memoization keyed by request objects without leaks; careful: finalizers are not destructors. |

## Operators & Expressions

| Syntax | Behavior | When to use |
| --- | --- | --- |
| await p | Suspends the async fn (not the loop/thread); resumes on settle. | Sequential dependencies. Parallelism needs Promise.all, not a for-await. |
| Promise.all([a,b]) | All-or-nothing parallel join; rejects on first failure. | Independent I/O fan-out (default choice). |
| Promise.allSettled([a,b]) | Waits for all; returns {status, value/reason}. | Best-effort batches where partial failure is acceptable (report + continue). |
| Promise.race / Promise.any | First settle (reject wins) / first fulfill (rejects ignored until all fail). | Timeouts via race([fetch, timer]) / replica reads via any. |
| for await (const x of asyncIterable) | Sequential consumption with backpressure. | Streams, pagination, queues — never for parallel arrays. |
| p?.catch(fn) (floating) | Attaches handler — the ONLY correct non-awaited form. | Fire-and-forget with explicit logging. no-floating-promises keeps you honest. |

## Input / Output

**HTTP server + client, the 2026 way**

```javascript
// Server: raw node:http when you want zero deps
import { createServer } from "node:http";

const server = createServer((req, res) => {
  if (req.method === "POST" && req.url === "/echo") {
    // Stream body through — no buffering
    req.pipe(res);
    return;
  }
  res.writeHead(404).end();
});
server.keepAliveTimeout = 65_000;   // > LB idle timeout

// Client: fetch + AbortSignal + undici agent tuning
const ac = new AbortController();
setTimeout(() => ac.abort(), 5_000).unref();
const res = await fetch("https://api.example.com/v2/items?page=1", {
  signal: ac.signal,
  headers: { accept: "application/json" },
});
if (!res.ok) throw new Error("HTTP " + res.status);
const items = await res.json();
```

**Files, env, and config at startup**

```javascript
import { readFile, writeFile, stat } from "node:fs/promises";
import { parseEnv } from "envalid";

// Config: parse and freeze ONCE at startup
const env = parseEnv({
  PORT: { type: "num", default: 3000 },
  DATABASE_URL: { type: "str" },        // throws if missing — fail fast
  LOG_LEVEL: { type: "enum", choices: ["debug","info","warn","error"], default: "info" },
});

// Atomic-ish file write (tmp + rename)
const tmp = path + ".tmp";
await writeFile(tmp, data, "utf8");
await rename(tmp, path);

// Read a file if it exists without try/catch noise
const pkg = await stat("package.json")
  .then(() => readFile("package.json", "utf8"))
  .then(JSON.parse)
  .catch(() => null);
```

**stdin/stdout CLI plumbing**

```javascript
#!/usr/bin/env node
// Unix-filter style: cat big.json | ./transform.mjs > out.json
for await (const line of readline.createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const obj = JSON.parse(line);
  process.stdout.write(JSON.stringify(transform(obj)) + "\n");
}

// Args parsing without deps
import { parseArgs } from "node:util";
const { values, positionals } = parseArgs({
  options: {
    out: { type: "string", short: "o" },
    verbose: { type: "boolean", short: "v", default: false },
  },
});
```

## Loops & Iteration

**Bounded-concurrency patterns**

```javascript
import pLimit from "p-limit";

// Process 200 URLs, 10 at a time — the single most useful loop
const limit = pLimit(10);
const results = await Promise.all(
  urls.map((u) => limit(() => getJSON(u)))
);

// Chunked sequential-with-parallelism (memory-capped batches)
const out = [];
for (const batch of chunk(rows, 500)) {
  out.push(...await Promise.all(batch.map(insertOne)));
}

// Infinite source, one-at-a-time (backpressure from consumer)
for await (const msg of subscription) {
  await handleMessage(msg);   // slow consumer → broker backs up, not memory
}
```

**Async generators: pagination and merged streams**

```javascript
// Auto-paginating API reader
async function* page(url) {
  let next = url;
  while (next) {
    const { items, next_cursor } = await getJSON(next);
    yield* items;
    next = next_cursor ? url + "?cursor=" + next_cursor : null;
  }
}

for await (const item of page("https://api.example.com/items")) {
  await index(item);
}

// Merge two async sources with earliest-first ordering
async function* merge(a, b) {
  const [ra, rb] = [a[Symbol.asyncIterator](), b[Symbol.asyncIterator]()];
  let [pa, pb] = [ra.next(), rb.next()];
  while (!pa.done || !pb.done) {
    if (pb.done || (!pa.done && (await pa).at <= (await pb).at)) {
      yield (await pa).value; pa = ra.next();
    } else {
      yield (await pb).value; pb = rb.next();
    }
  }
}
```

## Functions & Callables

**Middleware / plugin composition**

```javascript
// Compose middleware left-to-right with error propagation (fastify-style)
function compose(middleware) {
  return function wrapped(req, res, next) {
    let i = -1;
    function dispatch(idx) {
      if (idx <= i) return next(new Error("next() called twice"));
      i = idx;
      const fn = middleware[idx] ?? next;
      return Promise.resolve(fn(req, res, () => dispatch(idx + 1)));
    }
    return dispatch(0);
  };
}

const handler = compose([auth, rateLimit, validateBody, route]);
// Each layer may short-circuit (respond early) or decorate the
// request — the canonical Node server shape since Connect (2010).
```

**once / memoize / debounce — Node-flavored utilities**

```javascript
import { once } from "node:events";

// Run an async bootstrap exactly once, share the promise
const getSecrets = once(async () => {
  const res = await fetch(vaultUrl, opts);
  return res.json();
});   // concurrent first-calls await the same result

// TTL memo for hot config
function memoTTL(fn, ttlMs = 60_000) {
  let t = 0, value;
  return async (...args) => {
    if (Date.now() - t > ttlMs) { value = await fn(...args); t = Date.now(); }
    return value;
  };
}
```

## Error Handling

**The full production error strategy**

```javascript
// 1) Typed errors — classification beats strings
class HTTPError extends Error {
  constructor(status, message, code) {
    super(message); this.status = status; this.code = code;
  }
}

// 2) Global safety nets (register FIRST, before app code)
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaught — exiting");
  process.exit(1);            // restart is the supervisor's job
});
process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "unhandled rejection");
  metrics.increment("unhandled_rejection");
});

// 3) Exit the process only on unknown states — known request
//    errors stay in the framework handler:
app.setErrorHandler((err, req, reply) => {
  const status = err.status ?? 500;
  if (status >= 500) req.log.error({ err });
  reply.code(status).send({
    error: status >= 500 ? "internal_error" : err.code ?? "error",
  });
});
```

**Timeouts everywhere: wrap the await**

```javascript
import { setTimeout as sleep } from "node:timers/promises";

async function withTimeout(promise, ms, label) {
  let ac;
  const timeout = sleep(ms).then(() => {
    throw new TimeoutError(label ?? "operation timed out after " + ms + "ms");
  });
  return Promise.race([promise, timeout]);
}

// Prefer native cancellation when the API supports it:
const ac = new AbortController();
const timer = setTimeout(() => ac.abort(), 3_000);
try {
  await fetch(url, { signal: ac.signal });
} finally {
  clearTimeout(timer);
}
```

## Concurrency Model

**The concurrency toolbox decision**

```javascript
// I/O-bound, high fan-out          → async/await + Promise pools
await Promise.all(urls.map((u) => limit(() => fetchOne(u))));

// CPU-bound, in-process            → worker_threads (piscina pool)
const pool = new Piscina({ filename: "./worker.mjs", maxThreads: cpus().length });

// CPU-bound, process-level         → cluster or container replicas
//   (K8s horizontal scaling = simplest operational story)

// Long-lived daemons/queues         → separate process (BullMQ worker),
//   NOT setInterval in the web process

// Shared memory between threads:
import { SharedArrayBuffer, Atomics } from "node:worker_threads";
// Atomics.wait/notify for lock-free coordination — only after
// measuring; message-passing is fast enough for 95% of cases.
```

**Graceful shutdown choreography (K8s-ready)**

```javascript
// 1. Stop accepting new connections
server.close();

// 2. Finish in-flight work with a deadline
await Promise.race([
  drainConnections(30_000),
  sleep(30_000),
]);

// 3. Close clients (DB, Redis, queues)
await Promise.allSettled([db.close(), redis.quit()]);

// 4. Flush logs/metrics before exit
await logger.flush();
process.exit(0);

// Wire to SIGTERM (K8s) + SIGINT (local Ctrl-C).
// readinessProbe flips false BEFORE step 1 so the LB reroutes.
```

## Testing Patterns

**node:test with dependency injection**

```javascript
import test from "node:test";
import assert from "node:assert/strict";

test("POST /users validates email", async (t) => {
  // Arrange — inject fakes, no mocking library needed
  const users = { insert: async (u) => ({ ...u, id: 1 }) };
  const app = buildApp({ users, mailer: { send: t.mock.fn() } });

  // Act
  const res = await app.inject({ method: "POST", url: "/users", payload: { email: "nope" } });

  // Assert
  assert.equal(res.statusCode, 422);
  assert.equal(t.mock.calls.length, 0);        // mailer untouched
});
```

**Integration test against real infra (testcontainers)**

```javascript
import { GenericContainer } from "testcontainers";

let pg;

test.before(async () => {
  pg = await new GenericContainer("postgres:18-alpine")
    .withEnvironment({ POSTGRES_PASSWORD: "test" })
    .withExposedPorts(5432)
    .start();
});

test.after(() => pg?.stop());

test("order flow persists", async () => {
  const db = await connect({
    host: pg.getHost(), port: pg.getMappedPort(5432),
  });
  await migrate(db);
  const svc = buildService({ db });
  const id = await svc.createOrder({ sku: "A1", qty: 2 });
  assert.ok((await svc.getOrder(id)).total === 2 * 10);
});
// Real engine, disposable per run — catches SQL/migration drift
// that sqlite-in-memory fakes never will.
```

## Performance Tuning

- 0x / clinic.js flame-graph the event loop — find the sync blocker in minutes; --cpu-prof for built-in profiles.
- keep-alive agents + connection pools: 2-5x throughput on I/O-heavy services; check your fetch dispatcher actually reuses sockets.
- pino logs 2-10x faster than alternatives; async destinations keep the loop free under load.
- JSON is the default serialization tax: for hot internal RPC try structured binary (protobuf/MessagePack) only after measuring.
- NODE_COMPILE_CACHE + V8 snapshot caching: 20-60% faster cold start for CLIs and serverless.
- Worker pools beat spin-up-per-task: reuse via piscina keeps transfer overhead amortized.
- Cluster mode scales linearly for I/O up to core count; beyond that it's a load balancer problem.
- Heap snapshots on OOM: --heapsnapshot-signal=SIGUSR2 + analyze in Chrome DevTools; look for retained timers and growing Maps.
- Steam pipelines over buffer-and-process: constant ~50MB RSS vs O(payload) — the difference between surviving spikes and OOM.
- GC pauses grow with heap: cap --max-old-space-size to what the container actually has (default may exceed cgroup limits).
- Measure with autocannon + 0x under production-shaped data; microbenchmarks mislead in event-loop land.
- Node 26's V8 14.6 continues tier-up JIT improvements — pin your runtime and re-benchmark on major bumps.

## Ecosystem & Tooling

| Tool | Purpose | Category |
| --- | --- | --- |
| [Fastify](https://fastify.dev/) | High-performance framework with schema-optimized serialization; the API default over Express. | framework |
| [NestJS](https://docs.nestjs.com/) | Opinionated DI/decorator architecture for large teams with Java/C# habits. | framework |
| [Hono](https://hono.dev/) | Ultra-light router that runs on Node/Bun/Deno/edge — portable handlers. | framework |
| [Express](https://expressjs.com/) | The legacy default — still everywhere, but new builds should pick Fastify/Hono. | framework |
| [pino](https://getpino.io/) | Fast structured JSON logging with transports. | observability |
| [undici](https://undici.nodejs.org/) | The HTTP client behind fetch — agents, interceptors, mocking. | network |
| [Vitest](https://vitest.dev/) | Fast TS-native test runner; pairs with node:test for stdlib coverage. | test |
| [testcontainers-node](https://node.testcontainers.org/) | Real Postgres/Redis/Kafka per test run via Docker. | test |
| [tsx](https://tsx.is/) | Zero-config TS execution for scripts and dev; esbuild under the hood. | build |
| [Biome](https://biomejs.dev/) | Rust-based lint+format in one binary — faster than ESLint+Prettier. | lint |
| [0x / clinic.js](https://clinicjs.org/) | Flame graphs and event-loop diagnosis in production. | debug |
| [PM2](https://pm2.keymetrics.io/) | Process manager (cluster, reload, logs) for non-K8s deploys. | deploy |
| [BullMQ](https://bullmq.io/) | Redis-backed job queues — durable async work outside the request path. | build |
| [Socket.IO / ws](https://github.com/websockets/ws) | WebSocket layers: ws for raw, Socket.IO for fallback/rooms semantics. | network |

## Version History

| Version | Year | Highlight |
| --- | --- | --- |
| 0.1 | 2009 | Ryan Dahl debuts Node at JSConf EU: V8 + libuv (then evcom), event-driven servers without threads. |
| 0.10 | 2013 | streams2 API — backpressure-correct streams; Node explodes via npm. |
| 4 / io.js reunion | 2015 | io.js fork (io.js 1-3) merges back as Node 4; Node.js Foundation formed; LTS cycle begins. |
| 8 | 2017 | V8 5.8 with TurboFan — 2x; util.promisify; N-API stabilizes native addons. |
| 10 | 2018 | Stable N-API, fs promises, HTTP/2 stable, --experimental-worker (threads land). |
| 12 | 2019 | Worker threads stable, private class fields, V8 7.4 with TLS 1.3 default. |
| 14 | 2020 | Optional chaining / nullish coalescing, diagnostic reports, top-level await behind flag (15 stable). |
| 18 | 2022 | Global fetch + WebStreams + Blob (undici in core) — Node converges on the web platform; watch mode. |
| 20 | 2023 | Permission model preview, stable test runner, V8 11.3, single-executable apps push. |
| 22 'Jod' | 2024 | require(esm) sync interop, --experimental-compile-cache, WebSocket client global, V8 12.4. |
| 24 'Krypton' | 2025 | URLPattern global, permission model maturity, npm registry token automation, V8 13.x. |
| 26 'Lithium' | 2026 | Temporal enabled by default, V8 14.6 (Map.getOrInsert, Iterator.concat), Undici 8, legacy _stream_* removed. Active LTS Oct 2026. |

## Interview Hot Questions

1. **Explain the event loop and its phases.** *(medium)*

   One JS thread cycles through phases: timers (setTimeout/interval callbacks) → pending callbacks (deferred OS errors) → poll (retrieves I/O events, blocks when idle) → check (setImmediate) → close (destroyed handles). Between each phase and each macrotask, two queues drain: process.nextTick first, then promise microtasks. Ordering answers: setImmediate vs setTimeout(0) is phase-dependent; nextTick runs before microtasks and can starve the loop if abused.

2. **How does Node achieve concurrency with a single thread?** *(medium)*

   Concurrency ≠ parallelism. The thread never blocks on I/O: syscalls go to libuv, which uses OS async APIs (epoll/kqueue/IOCP) plus a small thread pool (default 4) for operations without async kernel support (dns lookup, file I/O on some platforms, crypto.pbkdf2). Completions land on the loop queue as callbacks. Parallel CPU work requires worker_threads (separate V8 isolates, message passing) or processes.

3. **What breaks if you JSON.parse a 100MB payload on the server?** *(easy)*

   JSON.parse is synchronous — the main thread is blocked for the full parse (hundreds of ms to seconds). Every concurrent request, timer, and health check freezes; p99 explodes. Fixes: enforce body size limits at the proxy/framework, stream-parse with a incremental parser, or offload to a worker. Same reasoning applies to crypto, regex on untrusted input, and sync fs calls.

4. **worker_threads vs child_process vs cluster — when each?** *(medium)*

   worker_threads: shared process, isolated V8 contexts, cheap messaging, SharedArrayBuffer for hot data — right for CPU-bound helpers. child_process: full isolation, different runtimes OK, higher spawn cost — shells, ffmpeg, crash isolation. cluster: N processes sharing a port with built-in LB — vertical scale for HTTP servers. Default order for 'make my API faster under CPU load': first fix the algorithm, then workers, then cluster/replicas.

5. **How would you handle a memory leak in production?** *(hard)*

   Confirm with process.memoryUsage() trend + container RSS graphs. Take heap snapshots over time (--heapsnapshot-signal=SIGUSR2 or inspector), diff retainers in Chrome DevTools — look for growing Maps/arrays, retained closures (timers, listeners), un-ended responses. Common causes: max-listener EventEmitter accumulation, unclosed sockets on upstreams without agents, global caches without eviction. Fix, deploy, watch the slope.

6. **Streams: why does backpressure matter?** *(medium)*

   A fast reader feeding a slow writer must slow down, or data buffers in memory until OOM. Node streams implement this natively: pipe()/pipeline() pause the readable when the writable's buffer is full and resume on drain. The failure mode is collecting results in arrays instead of streaming (res.write without checking return, await-everything-in-a-loop patterns). pipeline() adds error propagation and cleanup that manual pipe() forgets.

7. **CommonJS vs ESM — what actually differs at runtime?** *(medium)*

   CJS loads synchronously with require() caching by resolved path; module.exports is a value snapshot — circular imports get partial objects. ESM parses statically first (enables tree-shaking, top-level await), bindings are live, imports are async and hoisted; file extensions are mandatory. Interop matured: require(esm) works from Node 22+. Pick one mode per package (type field), avoid dual shipping, and use .cjs/.mjs extensions to disambiguate legacy files.

8. **Design a graceful shutdown for a Node service on Kubernetes.** *(hard)*

   SIGTERM handler: (1) flip readiness to failing so the LB stops routing; (2) server.close() — stop accepting; (3) drain in-flight requests and queue consumers with a deadline (30s typical, must be < terminationGracePeriod); (4) close DB/Redis clients; (5) flush logs/metrics; exit 0. Add force-exit watchdog for step 3 overruns. On startup: only mark ready after migrations/caches — crash-loop beats half-serving.

9. **Why is a leaked timer or listener a leak if GC exists?** *(medium)*

   GC frees objects without references. An active setInterval holds its callback closure forever; an EventEmitter keeps strong refs to every listener; a pending request holds the response object. The objects ARE referenced — by the runtime, not your code. That's why max-listeners warnings exist and shutdown paths must clear timers/detach handlers; also why FinalizationRegistry is a diagnostic, not a cleanup mechanism.

10. **Explain the event loop's phases and where your code runs.** *(hard)*

   The libuv loop per pass: TIMERS (setTimeout/Interval callbacks — the floor/ceil-drift details), PENDING (TCP errors), POLL (retrieve IO events, callback execution HERE — the main IO tier), CHECK (setImmediate), CLOSE (handle teardown), and between-every-phase: process._tickCallback's microtasks (Promises: process.nextTick BEFORE promises — the two-tier microtask distinction) — plus the rare-to-quote iteration exhaustion (the poll phase's heuristic blocking: the max-firing-depth 'depth 10' fact — trivia). The placement rules that matter: setImmediate fires in CHECK (after the current poll iteration: 'before the next loop iteration') vs setTimeout(0) in the next TIMERS phase (order between them is environment-dependent — the canonical 'immediate vs timeout in the same callback' story: inside IO callbacks, immediate ALWAYS first); process.nextTick fires after the CURRENT operation completes before the loop continues (the 'I need to guarantee this runs before ANY IO' tool — the 'starvation' caveat); and long CPU in a timer/poll callback blocks everything (the one-thread-per-process story: worker_threads for CPU, cluster/process-per-core for scaling). Interview close: 'timers → poll → check, microtasks drain after every callback; setImmediate = check-phase, nextTick = before-IO; the loop is the scheduler, not the cure for CPU-bound.'

11. **What are streams — and when do you use them vs buffering?** *(medium)*

   Streams: process data IN CHUNKS as it arrives (the pipeline architecture: source → transform(s) → sink) — memory O(chunk) not O(data). The four kinds (readable/writable/duplex/transform) + the mechanics: backpressure (the .write() returns false → pause() the upstream: the flow-control protocol; pipe() implements it — the pipeline() API composes with error handling (the error-propagation-through-destroy idiom: the old .pipe chain leaked errors and resources — pipeline/stream.promises is the modern answer)), highWaterMark (the buffer sizing trade: latency vs syscall count), object-mode (records not bytes), and the 'data'/'readable' modes (flowing vs paused — the explicit read() control). When streams over buffering: big files (a 4GB upload streamed to disk at O(MB) memory vs 4GB buffer), transformation pipelines (video transcode, gzip-on-the-fly, CSV→JSON mapping), proxying (request → response piping without materializing), and HTTP bodies (the req is a readable — the 'never await req.json() on a 2GB upload' family). When buffering: small data, when the OPERATION is genuinely all-or-nothing (parse-needs-whole-document, DB transactions), when the code clarity beats the memory win. The ecosystem-tier notes: fs.createReadStream vs readFile (the canonical demo), the web-streams standard (WHATWG ReadableStream — the portable form; Node's stream/web adapters), and 'streams vs async-iterators' (for await...of on streams: the modern consumption idiom). Interview close: 'streams = chunked processing with backpressure — O(chunk) memory for unbounded data; pipeline() + async iteration is the modern grammar; buffering for small-or-atomic data.'

12. **How does the module system work — ESM vs CJS interop?** *(hard)*

   CJS: runtime loading via require() (a synchronous function: module.exports object, cached in require.cache, the resolution algorithm (node_modules walk-up, extensions, package main), top-level this = exports, __dirname/__filename 'free' locals, and the live-binding ABSENCE: imports copy values (the 'mutating an imported number doesn't propagate' contract). ESM: static syntax, parsed-not-executed resolution (import maps of exports known before running — the tree-shaking-enabling property), live bindings (imported names are indirections to the exporter's variable: mutations propagate (the CJS contrast)), top-level await, __dirname via import.meta, and the async loading. The interop rules (the daily friction): ESM can import CJS defaults (the default = module.exports) but NAMED imports from CJS are best-effort (Node's cjs-module-lexer static detection — dynamic/conditional exports break it: the 'named export not found' at runtime); CJS can require ESM: NO (async-in-sync is impossible) — the dynamic import() escape (returns a promise: the only bridge direction); the dual-package hazard (a dependency that ships both forms: the same module loaded TWICE via both paths: instanceof/instance-state duplication: the 'my singleton isn't a singleton' bug), and package.json type field (type: module flips the default interpretation; .cjs/.mjs extensions override). Interview close: 'CJS = runtime-sync-require with value-copies; ESM = static-live-bindings with top-level-await; default-import bridges ESM←CJS, import() bridges CJS←ESM, and the dual-package hazard is why build tools dedupe.'

13. **What's the cluster/worker_threads model — and PM2/containers?** *(medium)*

   The parallelism ladder: cluster (fork child PROCESSES sharing the listen socket: OS-level distribution, per-process memory+V8 isolate — the pre-container scaling answer; the 'sticky sessions' caveat: the OS balancing is round-robin-ish on Linux but connection-based (not request-based: a long-lived socket pins to one worker — WebSocket/IP-hash problems: the explicit per-worker routing layer instead), the IPC channel between master/workers (the graceful-restart choreography: SIGTERM → close server → drain → exit)); worker_threads (threads with per-thread isolates (each its own event loop: NOT the Java thread model — CPU parallelism with a transferable/shareable memory story: SharedArrayBuffer for zero-copy + Atomics for synchronization — the real threads-adjacent tier for CPU-bound (image processing, parsing) within one process); cluster for request-scaling, workers for compute-tasks; the newer tools built ON these: Piscina (the worker-pool library), and Node's built-in child_process for external commands. The operational layer: PM2 (the process-manager as the cluster wrapper: ecosystem.config, reload/rolling, monitoring — the pre-container ops world) vs containers (1 process per container is the Docker idiom: cluster's role moves to the orchestrator (k8s replicas = the cluster equivalent; the anti-pattern: cluster INSIDE a container both fighting the same cores — the CPU-limit oversubscription incident class)). Interview close: 'cluster = process-per-core for request parallelism; worker_threads = in-process CPU parallelism with SharedArrayBuffer; and in the container era, k8s replicas replace cluster — don't nest both.'

14. **How do you diagnose memory leaks in a Node production service?** *(hard)*

   The method: (1) CONFIRM growth (heap usage trend over hours: process.memoryUsage() deltas logged; the container-level RSS watch — distinguish heap growth from fragmentation/external (Buffers are off-heap: external-memory growth with flat heap = the Buffer leak family)); (2) HEAP SNAPSHOTS: three V8 snapshots (via inspector (the --inspect + Chrome devtools / heapdump-to-file via node --heapsnapshot-signal (the signal-triggered production snapshots: SIGUSR2 dump — the production-safe trigger)), taken 30-60min apart, load in devtools → the COMPARISON view: 'objects allocated between snapshot A and B' retained-growing constructors = the leak candidate); (3) classify the usual suspects: closures holding scopes (the listener never removed: EventEmitter leak — the 'possible EventEmitter memory leak detected' warning IS the clue), timers/clearInterval-missing, global caches without eviction, module-level accumulation (the middleware-registered-per-request bug), BigInt/typed-array external retention, and the classic 'resolved-promise + closure' pattern; (4) the retention-path reading (what holds the leaked object: dominators — the path tells the code story); (5) the tooling for live:clinic/autocannon-class load-tests to reproduce locally before the prod snapshots. Prevention-discipline worth reciting: --max-old-space-size tuned honestly (the OOM-kill vs GC-thrash trade), the leak-detector patterns in CI (heap-growth assertions on load tests), and EventEmitter.setMaxListeners as a smell-trigger not a fix. Interview close: 'trend → signal-triggered snapshots ×3 → comparison view → retained-constructor + dominator path → the closure/timer/cache triumvirate is 80% of them.'

15. **Explain the stream backpressure protocol — how does it actually flow?** *(medium)*

   The mechanics: writable.write(chunk) returns false when the internal buffer exceeds highWaterMark — that boolean IS the protocol's signal (the producer MUST stop (or buffer unboundedly in its own memory — the 'the write-false-ignored = the OOM' class)); the consumer drains → the 'drain' event fires → the producer resumes. pipe() implements this automatically (the pause-the-readable-on-false/resume-on-drain wiring); the modern API: pipeline() composes with error propagation and cleanup (the old .pipe chains leaked: an error mid-pipeline left the downstream open and the process hung — pipeline destroys everything on failure). The subtleties: highWaterMark as the batching trade (bigger = fewer syscalls, more latency + memory); the objectMode buffers; and the 'readable' flow vs pause modes (the explicit read() pulls vs the flowing-push). The http reality: req/res are streams with their own defaults (the socket's backpressure propagates: a slow client applying TCP backpressure → the write() false → the readable pauses — end-to-end flow control for free when you compose correctly (the 'the slow-consumer = the whole-chain-throttled' property: the streaming-proxy's correctness)). The anti-patterns: write-then-ignore-false loops (the OOM), the mixed pipe+manual-write hybrid (the double-buffer), and the resume-forever handlers (the never-paused reader = the OOM at the other end). Interview close: 'false-from-write = the stop signal; drain = the resume; pipe/pipeline wire it; the whole chain throttles to the slowest consumer — which is the point.'

16. **What's the libuv thread pool and what actually runs on it?** *(medium)*

   The split: the event loop is ONE thread; but 'async' IO in Node isn't magic-parallelism: the OS provides non-blocking primitives for sockets (epoll/kqueue/IOCP — the network tier is truly event-driven), but FILESYSTEM ops + DNS + crypto (some) + zlib have NO non-blocking OS interface — so libuv runs them on a THREAD POOL (default 4, UV_THREADPOOL_SIZE): the loop dispatches the blocking call to a pool thread, the result posts back, the callback runs on the loop. The consequences that matter: (1) four threads of parallelism for ALL the fs/fsync/dns.lookup (the not-getaddrinfo — the getaddrinfo's-the-blocking-syscall (the the DNS-lookup-in-a-hot-loop = the pool-exhaustion class (the the 'the 4-threads' ceiling: the 50-concurrent-fs-ops = the queuing (the the 'the 5th-fs-waits' surprise)))); (2) crypto's pbkdf2/scrypt on the pool (the the 'the 100-pbkdf2 = the 4-at-a-time' ceiling — the the 'the login-burst-starves-the-fs' incident class)); (3) the pool starvation's symptoms: latency-spikes-on-seemingly-async-calls (the the 'the fs.readFile's-queued-behind-the-slow-fs' diagnosis (the the 'the UV_THREADPOOL_SIZE=8's-the-quick-fix-but-the-real-answer-is-fewer-blocking-calls' discipline)); and the scaling story: the pool is per-PROCESS — the cluster/worker_threads multiplication is the real scale-out (the the 'the 4-pool × 8-workers' arithmetic). Interview close: 'sockets = epoll (truly async); fs/dns/crypto = the 4-thread-pool (the bottleneck-in-disguise); size it, parallelize with processes, and understand that async-on-the-pool ≠ parallel-unbounded.'

17. **How does V8's garbage collector interact with your code patterns?** *(hard)*

   The model: generational (the the-'the new-space scavenger (the the 'the the nursery's-copying (the the 'the short-lived-objects-die-cheap (the the 'the allocation = the pointer-bump' fast)))); the old-space (the the 'the the mark-sweep/compact (the the 'the survival-promotions (the the 'the two-scavenges = the promoted' rule (the the 'the the long-lived = the old-gen's-pauses'))))). The interaction-with-code: (1) the allocation-rate's-the-cost (the the 'the the hot-loop-allocating = the GC's-frequency-driver (the the 'the the hidden-object-churn (the the 'the closure-per-request' class (the the 'the the restructure-to-reuse' fix))))) (2) the large-objects (the the-'the large-object-space's-own-tier (the the 'the big-Buffers = the direct-never-GC'd (the the 'the external-memory's-not-in-the-heap (the the 'the the process.memoryUsage's-external-tier (the the 'the the Buffer-leak's-not-a-heap-leak' distinction')))))); (3) the pause's-reality (the the 'the old-space-marks = the ms-scale-pauses (the the 'the the production-p99's-the-GC-echo (the the 'the the --max-semi-space's-tuning (the the 'the the nursery-sized-right = the scavenges-cheaper' (the the 'the the less-churn > more-tuning' honesty')))))); the the (4) the weak-refs/finalization (the the 'the the WeakMap's-the-keyed-side-data (the the 'the no-leak-caching' pattern (the the 'the FinalizationRegistry = the a-POST-mortem-not-a-cleanup' discipline (the the 'the don't-depend-on-timing' contract'))))). The-debugging (recite-the-tool): 'the heap-snapshot's-comparison ×3 (the the 'the the +Δ-objects' finder (the the 'the retained-size = the dominator' (the the 'the the-the-retainer-is-the-culprit' analysis'))))'. Interview close: 'churn-drives-the-scavenger; survival-drives-the-old-gen-pauses; Buffers-escape-the-heap; snapshots-compared-find-the-retainer — allocation-discipline-beats-GC-tuning.'

18. **What's the cluster module's event flow — and the zero-downtime reload?** *(medium)*

   The-cluster-architecture: the master-process (the the-'the the the fork's-the-workers (the the 'the the the-the-shared-listen-socket (the the-'the the socket's-the-pre-fork'd (the the 'the the-the-accept-in-the-kernel' distribution (the the-'the the the-the-OS-round-robins-the-accepts' on-linux (the the 'the the the-the-connection-not-request' pinning (the the-'the the websockets = the worker-pinned' class (the the-'the the the sticky-sessions-need-explicit-routing' fix (the the-'the the the the-the-ip-hash's-the-nginx-tier')))))))))); the the IPC-channel (the the-'the the child_process's-fork-channel (the the-'the the process.send/on('message') (the the the-'the the the-the-IPC-between-master-worker' protocol)); the ZERO-DOWNTIME-reload (the the 'the the the-sequence: the the new-worker-spawned (the the 'the the the-the-old-worker-graceful (the the-'the the the the-the-SIGTERM (the the-'the the close-the-server (the the 'the the in-flight-drain (the the-'the the the-the-refuse-new-keep-old' pattern (the the 'the the exit-when-0-conns (the the the-the-the-timeout-kill' safety (the the the-'the the 30s-then-SIGKILL' escalation')))))))))) — the the the-the-full-protocol (the the 'the the spawn-all-new-then-drain-all-old' (the the 'the the rolling-per-worker' variant (the the-'the the the one-at-a-time' safer-slower))))); the the ALTERNATIVES-tier (the the 'the the the-PM2's-the-automation (the the-'the the the ecosystem-config (the the 'the the the graceful-reload's-the-built-in (the the-'the the the online-offline-rolling'')))) + the the 'the the the-the-signal-based (the the-'the the the-the-usr2-style (the the 'the the the-the-custom-protocol' (the the 'the the the-the-check-your-own-IPC' DIY-tier'))))). The-trap-to-recite: 'the the-connection-pinning + the the shared-port (the the 'the the the-accept-per-connection (the the-'the the the keep-alives-stay' property (the the 'the the the zero-downtime-with-the websockets = the connection-drain-not-socket-kill' correctness)))). Interview close: 'pre-fork'd-socket-OS-distributed; IPC-for-orchestration; drain-then-kill-per-worker = the reload; websockets-pin = route-by-ip-or-die.'

19. **How do you structure a large Node backend — layers, errors, and the 12-factor discipline?** *(medium)*

   The-layering: the the-'the routes-thin (the the-'the validation-at-the-boundary (the the-'the the zod-schema-per-route (the the-'the the the-parse-then-pass-typed' contract (the the-'the the no-req.body-past-the-boundary' rule'))))) → the the services (the the 'the the business-logic (the the-'the the domain-shaped (the the-'the the the no-http-in-the-service' boundary (the the-'the the the injectable-deps (the the-'the the the-testable-without-the-server' property'))))))) → the the data-layer (the the 'the the repositories (the the-'the the the ORM/query-tier (the the-'the the the-prisma/kysely-era (the the-'the the typed-data-access (the the 'the the the sql-escape-hatch' ((the the 'the the raw-for-the-perf-corner' honesty)))))))). The-error-protocol: the the-'the the the error-class-family (the the 'the the AppError-with-a-code (the the-'the the the the-http-mapping-at-the-edge (the the-'the the the service-throws-domain (the the-'the the the route-maps-to-4xx/5xx (the the-'the the the one-mapper' pattern (the the-'the the the no-http-codes-in-the-domain' purity'))))))) + the the 'the the the async-error-handling (the the-'the the express-4's-the-missed-reject (the the-'the the the asyncWrapper (the the-'the the express-5's-the-fixed' (the the-'the the the framework-version-matters' real-fact'))))))'. The-12-factor-discipline (the the-'the the config-from-env (the the 'the the the env-schema-parse (the the-'the the the the dotenv + the zod-validated (the the-'the the the fail-fast-at-boot' (the the 'the the the the-the-missing-var = the startup-death not the 500-deep' contract'))))))) + the the 'the the the structured-logging (the the-'the the pino-fast (the the-'the the the request-id-correlation (the the-'the the the async-context (the the-'the the the AsyncLocalStorage's-the-request-scoped' modern-tool (the the-'the the the the trace-id-without-passing-everywhere' ergonomics'))))))). Interview close: 'thin-routes + domain-services + typed-repos; domain-errors-mapped-at-the-edge; env-validated-at-boot; AsyncLocalStorage-for-correlation — the boring-and-testable stack.'

## When to Choose This

- **vs Deno:** use this — Maximum ecosystem compatibility (npm is the product), mature native addons, battle-tested LTS cadence for long-lived services.; use that — Secure-by-default permissions, first-class TS/Web APIs, single-binary deploys; smaller module ecosystem (though npm compat narrowed the gap). Current: Deno 2.9.
- **vs Bun:** use this — Conservative production posture, V8 stability, the reference runtime for CI/hosts.; use that — All-in-one speed (install/test/run) and built-in SQLite/postgres clients; younger runtime with a smaller compat surface. Current: 1.4.4 with bun fmt and faster installs.
- **vs Go (for APIs):** use this — Shared TS code across front/back, npm ecosystem, fast iteration, serverless where cold start tooling matters.; use that — CPU-tight microservices, predictable memory footprints, single-binary ops without runtime GC tuning.
- **vs Python (FastAPI):** use this — Realtime/websocket-heavy services, shared types with the frontend (tRPC), heavy JS tooling.; use that — ML/data inference services colocated with Python-first model ecosystems.
- **vs JVM (Spring):** use this — Startup-sensitive deployments (serverless, scale-to-zero), JS-fullstack teams.; use that — Massive stateful enterprise systems with mature GC tuning, decades of middleware, and heavy static-typing culture.

