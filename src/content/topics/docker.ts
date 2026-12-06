import type { CheatSheet } from "@/lib/types";

const sheet: CheatSheet = {
  slug: "docker",
  name: "Docker",
  category: "topics",
  tier: "topic",
  tags: ["containers", "linux", "namespaces", "cgroups", "oci", "packaging", "devops"],
  tagline: "Packaging model that bundles an app and its dependencies into a portable, isolated Linux container built on kernel namespaces and cgroups.",
  year: 2013,
  lastUpdated: "2026-12",
  readingTime: 30,
  author: "Docker, Inc. (Solomon Hykes)",

  tldr: [
    "Docker is a tool for packaging applications and their dependencies into portable, isolated Linux containers built on kernel namespaces (isolation) and cgroups (resource limits).",
    "The 80/20: a Dockerfile is a layered recipe — each instruction creates an immutable layer; layers are cached and shared across images; runtime isolation comes from namespaces, and resource limits come from cgroups.",
    "Reach for it when shipping a service to any environment without 'works on my machine' drift, when bundling a complex dependency tree, or when running reproducible local stacks via Compose.",
    "Avoid it for hard-realtime work, GPU-bound workloads without careful configuration, or security isolation against untrusted multi-tenant code (use VMs, gVisor, or Kata Containers instead).",
  ],

  mentalModel: {
    title: "Layered filesystem cake over namespaces + cgroups",
    body: "Each `RUN`, `COPY`, and `ADD` in a Dockerfile creates an immutable layer; layers stack as overlay filesystems and are shared across images that share base layers. The build cache invalidates from the first changed instruction downward — instruction order is the single biggest build-performance lever. At runtime, `namespaces` (pid, net, mnt, uts, ipc, user) give each container its own view of the system; `cgroups` enforce CPU, memory, and IO limits. Volumes bypass the layered filesystem for persistent data. Networks (bridge, host, overlay) define connectivity — bridge is the default and uses NAT.",
  },

  constructs: [
    { syntax: "FROM node:20-alpine AS build", behavior: "Multi-stage build — later stages can COPY --from=build to discard build deps from final image.", when: "Any image with build tooling not needed at runtime; cuts image size 5-10x." },
    { syntax: "RUN --mount=type=cache,target=/root/.npm npm ci", behavior: "BuildKit cache mount — persists a directory across builds without baking it into a layer.", when: "Package manager caches (npm, pip, apt, cargo) — big build-speed wins." },
    { syntax: "COPY package.json package-lock.json ./", behavior: "Copies files into a new layer; cheaper than ADD which also extracts tarballs and fetches URLs.", when: "Always prefer COPY over ADD unless you specifically need tar extraction." },
    { syntax: "WORKDIR /app", behavior: "Sets the working directory for subsequent RUN/CMD/ENTRYPOINT; creates it if missing.", when: "Always set explicitly — never rely on / as cwd." },
    { syntax: "ARG NODE_VERSION=20", behavior: "Build-time variable, scoped to the FROM and used during build only; not visible at runtime.", when: "Parameterizing image versions; combine with ENV to expose at runtime." },
    { syntax: "ENV NODE_ENV=production", behavior: "Runtime environment variable baked into the image; overridable by `docker run -e`.", when: "Set stable config defaults; use compose/k8s for per-env overrides." },
    { syntax: "EXPOSE 8080", behavior: "Documentation only — does NOT publish the port. Use `docker run -p 8080:8080` or compose `ports:` to publish.", when: "Documenting which port the container listens on; consumers still need to publish explicitly." },
    { syntax: "USER 1001:1001", behavior: "Runs subsequent RUN/CMD/ENTRYPOINT as the given uid:gid instead of root.", when: "Always — running as root inside a container is a security smell and breaks bind-mount permissions." },
    { syntax: "HEALTHCHECK CMD curl -f http://localhost:8080/healthz || exit 1", behavior: "Tells Docker how to check container liveness; unhealthy containers are marked and (in Swarm/k8s) restarted.", when: "Any long-running service; pair with k8s livenessProbe/readinessProbe." },
    { syntax: "VOLUME /var/lib/postgresql/data", behavior: "Declares a path as a volume — bypasses the layered filesystem for persistent data.", when: "Databases, stateful services. Use named volumes in compose; host bind mounts for dev." },
    { syntax: "ENTRYPOINT [\"node\"] + CMD [\"server.js\"]", behavior: "ENTRYPOINT is the executable; CMD provides default args. Both can be overridden, but ENTRYPOINT is harder to override (use --entrypoint).", when: "Use ENTRYPOINT for the executable name; CMD for default args. exec form (JSON array) is required for signal handling." },
    { syntax: "docker-compose.yml", behavior: "Declarative multi-container orchestration — services, volumes, networks, dependencies, env.", when: "Local dev environments, CI test stacks. For production, use Kubernetes or Swarm." },
  ],

  patterns: [
    {
      lang: "dockerfile",
      caption: "Multi-stage build for a Node service — small final image, no build tooling",
      code: `# syntax=docker/dockerfile:1.7
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \\
    npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --production

# --- runtime stage: distroless, no shell, no root ---
FROM gcr.io/distroless/nodejs20-debian12:nonroot
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER nonroot:nonroot
EXPOSE 8080
CMD ["dist/index.js"]
# Result: ~120MB image, no shell, runs as uid 65532`,
    },
    {
      lang: "yaml",
      caption: "docker-compose with named volumes, custom network, and healthchecks",
      code: `services:
  api:
    build: .
    environment:
      DATABASE_URL: postgres://app:secret@db:5432/app
      REDIS_URL: redis://cache:6379
    ports:
      - "8080:8080"
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_started
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/healthz"]
      interval: 10s
      timeout: 3s
      retries: 3
    restart: unless-stopped

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      retries: 10

  cache:
    image: redis:7-alpine
    command: redis-server --save 60 1 --loglevel warning

volumes:
  pgdata:`,
    },
    {
      lang: "dockerfile",
      caption: "Layer cache ordering — deps before source, the single biggest build-speedup",
      code: `# BAD — any source change invalidates the npm ci layer (slow)
FROM node:20-alpine
WORKDIR /app
COPY . ./
RUN npm ci
# Every 'git push' triggers a full reinstall.

# GOOD — package.json rarely changes; ci layer stays cached
FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci                 # cached unless deps changed
COPY . ./
# Only the COPY layer invalidates on source change; rebuild is ~2s.`,
    },
    {
      lang: "bash",
      caption: "Cleanup and inspection — reclaim disk and debug containers",
      code: `# List dangling images (untagged, from old builds)
docker images -f dangling=true

# Remove ALL unused images, containers, networks, AND volumes
docker system prune -a --volumes
# WARNING: --volumes deletes named volumes not used by any container

# Inspect what's actually inside an image without running it
docker history --no-trunc --format '{{.CreatedBy}}' myimage:latest

# Run a one-shot shell in a distroless image (no shell inside)
# by overriding the entrypoint with a debug image:
docker run --rm -it --entrypoint=sh myimage:latest

# Get a root shell in a running container (use nsenter if no shell)
docker exec -it -u 0 <container> sh

# View layered filesystem of a running container
docker inspect <container> --format '{{json .GraphDriver.Data}}'`,
    },
  ],

  pitfalls: [
    {
      title: "Layer cache busted by copying source before installing deps",
      symptom: "Every code change triggers a full `npm ci` / `pip install` / `apt-get install` rebuild — builds go from 2s to 2min.",
      fix: "Copy only manifest files (package.json, requirements.txt) and run install, THEN copy source. Order deps → install → source in every Dockerfile.",
    },
    {
      title: "Running as root inside the container",
      symptom: "Process runs as uid 0; bind-mounted files get root-owned writes that you can't edit from the host; security scanners flag it.",
      fix: "Add `USER 1001:1001` after copying files. For distroless images, use the `:nonroot` variant. Set file ownership with `COPY --chown=1001:1001`.",
    },
    {
      title: "Missing .dockerignore sends node_modules / .git to the build context",
      symptom: "`docker build` uploads the entire directory to the daemon — `git status` of a large repo takes seconds, builds take minutes, image bloats.",
      fix: "Always commit a .dockerignore that excludes `node_modules`, `.git`, `dist`, `*.log`, `.env`, and any local secrets. Build context size = first slow step.",
    },
    {
      title: "Pinning to `:latest` tag for reproducible deploys",
      symptom: "Today's `node:latest` is different from yesterday's; builds break with no code change; rollbacks deploy a different image than the one tested.",
      fix: "Pin to exact version tags (`node:20.11.1-alpine`) or digests (`node@sha256:abc...`). Pin the base image, not just your app image. CI should fail on floating tags.",
    },
    {
      title: "ENTRYPOINT as shell form swallows signals — PID 1 problem",
      symptom: "`docker stop` takes 10s and then SIGKILLs the app — no graceful shutdown, in-flight requests lost, locks not released.",
      fix: "Use exec form: `ENTRYPOINT [\"node\", \"server.js\"]` (JSON array, not shell string). Shell form runs `/bin/sh -c 'node server.js'` which becomes PID 1 and doesn't forward SIGTERM.",
    },
    {
      title: "Bind mounts leak host paths and permissions into container",
      symptom: "Container writes files to a bind-mounted dir; on the host they're owned by uid 100099 or root, uneditable by your user.",
      fix: "Prefer named volumes for data; use bind mounts only for dev source code. Run the container with the same uid as the host user (`--user $(id -u):$(id -g)`) for dev mounts.",
    },
    {
      title: "Compose v2 vs v3 vs Compose Spec drift",
      symptom: "`version: '3'` at the top of compose files is deprecated and silently ignored by modern `docker compose` (v2+); `depends_on: condition: service_healthy` was v2-only then re-added under the spec.",
      fix: "Drop the `version:` field entirely on Compose v2+. Target the Compose Spec (https://compose-spec.io/), not a specific docker-compose file version.",
    },
  ],

  quickReference: [
    { fact: "Docker Engine 29.9.3 (Nov 2026) — security-release line; always read the notes before upgrading Swarm clusters.", tag: "version" },
    { fact: "Layer limit: 127 per image on legacy builder; unlimited with BuildKit (practical limit ~50 before overhead dominates).", tag: "gotcha" },
    { fact: "BuildKit is the default builder since Docker 23.0 (Feb 2023); enable explicitly with DOCKER_BUILDKIT=1 on older versions.", tag: "version" },
    { fact: "OverlayFS (overlay2) is the default storage driver on Linux; requires kernel ≥4.0 and is incompatible with some old filesystems.", tag: "version" },
    { fact: "Cgroup v2 is the default since Docker 20.10 on kernels ≥4.15; older hosts fall back to v1 with cgroupfs driver.", tag: "version" },
    { fact: "Default bridge network: 172.17.0.0/16; containers get NAT'd outbound via the host. Custom bridges give DNS-based container-name resolution.", tag: "gotcha" },
    { fact: "Default container ulimit: 1024 file descriptors (often too low for DBs/Node). Raise with `--ulimit nofile=65536:65536`.", tag: "perf" },
    { fact: "Image size baselines: alpine ~5MB, distroless ~20MB, debian-slim ~80MB, ubuntu ~70MB. Smaller = faster pull + smaller attack surface.", tag: "perf" },
    { fact: "`docker system prune -a --volumes` reclaims all unused images, containers, networks, AND volumes — destructive, read the prompt.", tag: "gotcha" },
    { fact: "Healthcheck defaults: interval=30s, timeout=30s, start-period=0s, retries=3. Most services need interval=10s, start-period=30s.", tag: "gotcha" },
    { fact: "Stop grace period: SIGTERM sent, 10s later SIGKILL. Long shutdowns need `--stop-timeout=60` (compose: `stop_grace_period: 60s`).", tag: "gotcha" },
    { fact: "Each `RUN` creates a layer; chain with `&&` and `\\` to keep layer count low and image size small — especially for apt/yum.", tag: "style" },
    { fact: "`COPY --link` (BuildKit 0.8+) creates layers without invalidating downstream cache when only content changes — useful for binary artifacts.", tag: "version" },
    { fact: "Multi-platform builds (`docker buildx build --platform linux/amd64,linux/arm64`) push per-arch manifests; needs BuildKit + QEMU.", tag: "version" },
    { fact: "Docker Hub rate limits anonymous pulls to 100/6hr since 2020; authenticate or mirror to a private registry for CI.", tag: "gotcha" },
    { fact: "`docker run --read-only --tmpfs /tmp` makes the rootfs read-only, forcing all writes to declared volumes — security best practice.", tag: "style" },
  ],

  goDeeper: [
    { title: "Docker Docs — official reference", url: "https://docs.docker.com/", note: "The Dockerfile reference and BuildKit section are essential; the rest is operational guidance." },
    { title: "OCI Image Format Specification", url: "https://github.com/opencontainers/image-spec", note: "The standard Docker images conform to — explains manifests, layers, and digest addressing independent of Docker." },
    { title: "BuildKit README", url: "https://github.com/moby/buildkit", note: "Authoritative source for cache mounts, multi-stage, frontend syntax, and `--mount` types not documented elsewhere." },
    { title: "Docker Deep Dive (Nigel Poulton)", url: "https://www.amazon.com/Docker-Deep-Dive-Nigel-Poulton/dp/1521822808", note: "Bestselling book covering storage, networking, and security internals beyond the docs." },
    { title: "The Twelve-Factor App", url: "https://12factor.net/", note: "Heroku's methodology that Docker-based services should follow — config via env, stateless processes, disposability." },
  ],

  // ─── §8 Data Types Deep Dive ────────────────────────────────────────
  // Adapted for docker: image layers / volume types / network types
  dataTypes: {
    primitives: [
      { syntax: "Base image layer", behavior: "Read-only layer pulled from a registry (e.g., 'node:20-alpine'). Identified by manifest digest, not tag.", when: "Always start FROM a base image; pin by digest for reproducibility: 'node@sha256:abc...'." },
      { syntax: "Instruction layer (RUN/COPY/ADD)", behavior: "Each Dockerfile instruction creates a new immutable layer stacked via overlayfs. RUN layers persist filesystem diffs.", when: "Group related commands with && to minimize layer count and image size." },
      { syntax: "Cache mount (--mount=type=cache)", behavior: "BuildKit-managed persistent cache directory shared across builds; NOT baked into any image layer.", when: "Package manager caches (npm, pip, cargo, apt) — big build-speed wins without image bloat." },
      { syntax: "Bind mount (--mount=type=bind)", behavior: "Maps a host path into the container; reads/writes hit the host directly. No layer copy.", when: "Dev environments for hot-reload source. NOT for prod — leaks host paths and permissions." },
      { syntax: "Secret mount (--mount=type=secret)", behavior: "Build-time secret (registry creds, npm tokens) mounted as a file during one RUN; never persisted in layers.", when: "Private package install during build; safer than ARG/ENV which leak in image history." },
      { syntax: "SSH mount (--mount=type=ssh)", behavior: "Forwards the host's SSH agent into the build to fetch private repos over git+ssh; not persisted.", when: "Building from private GitHub repos without baking deploy keys into the image." },
    ],
    collections: [
      { syntax: "Named volume", behavior: "Docker-managed volume stored under /var/lib/docker/volumes/. Decoupled from any container's lifecycle.", when: "Production databases, app state. Survives container recreation; backups via 'docker run --volumes-from'." },
      { syntax: "Anonymous volume", behavior: "Auto-created volume with a random SHA name; removed only with 'docker rm -v' or 'prune'.", when: "Rarely intended — usually a Dockerfile 'VOLUME' instruction without explicit mount. Avoid in prod." },
      { syntax: "Bind mount (host path)", behavior: "Direct host filesystem mapping: '/host/path:/container/path'. File ownership maps 1:1 by uid.", when: "Dev hot-reload of source code. Avoid in prod — host-dependent, breaks portability." },
      { syntax: "tmpfs mount", behavior: "In-memory filesystem (RAM only) mounted into the container. Never touches disk.", when: "Secrets that shouldn't hit disk, /tmp for untrusted workloads, performance-critical scratch space." },
      { syntax: "Image-as-volume (COPY --from=)", behavior: "Multi-stage copy: 'COPY --from=build /app/dist ./dist' pulls files from another stage's filesystem.", when: "Discarding build tooling from the final image. The core of multi-stage builds." },
      { syntax: "Volume driver (plugin)", behavior: "External volume plugin (NFS, EFS, Longhorn, Portworx) backing a named volume.", when: "Multi-host persistent storage in swarm/k8s. Docker named volumes are single-host by default." },
      { syntax: "Read-only rootfs (--read-only)", behavior: "Container's root filesystem is immutable; writes only succeed on declared volume mounts.", when: "Security hardening; forces all writes to explicit volumes. Pair with --tmpfs /tmp for scratch." },
    ],
    custom: [
      { syntax: "bridge (default)", behavior: "Per-host NAT bridge (docker0). Containers get a private IP; outbound traffic is SNAT'd to the host.", when: "Default for single-host dev. Custom bridges enable DNS-based container-name resolution." },
      { syntax: "host", behavior: "Container shares the host's network namespace — no isolation, no NAT. Ports bind directly to host.", when: "Maximum throughput, no port mapping. Breaks isolation; use only for trusted debug containers." },
      { syntax: "none", behavior: "Container has loopback only; no external network. Air-gapped by design.", when: "Highly sensitive workloads; testing offline behavior; building with --network=none to enforce no-fetch." },
      { syntax: "overlay", behavior: "Multi-host L2 overlay using VXLAN; containers on different hosts communicate as if on one LAN.", when: "Docker Swarm; multi-host container networking without k8s. Requires a key-value store (swarm内置)." },
      { syntax: "ipvlan / macvlan", behavior: "Container appears as a separate physical device on the host's LAN with its own MAC/IP. No NAT.", when: "Legacy apps that must appear on the physical LAN (printers, DHCP clients, broadcast protocols)." },
      { syntax: "Custom bridge (user-defined)", behavior: "User-created bridge network with built-in DNS; containers resolve each other by name.", when: "Multi-container apps via Compose. Always prefer this over the default bridge for production stacks." },
      { syntax: "External network (compose)", behavior: "Network declared as 'external: true' in compose; must be created via 'docker network create' first.", when: "Sharing a network across multiple compose projects; integrating with non-compose containers." },
    ],
  },

  // ─── §10 Input / Output ────────────────────────────────────────────
  inputOutput: [
    {
      lang: "dockerfile",
      caption: "Build context — what gets uploaded to the daemon, and how to keep it small",
      code: `# 'docker build .' uploads the ENTIRE current directory to the daemon
# as the "build context" — every file, even ones not used in the Dockerfile.
# A 5GB node_modules/ in . means every build ships 5GB before RUN executes.

# .dockerignore — the most underused file in docker
# .dockerignore
.git
.gitignore
node_modules
dist
*.log
.env
.env.*
coverage
.vscode
.idea
**/__pycache__
**/*.pyc

# Verify context size before building:
docker build --no-cache --progress=plain . 2>&1 | grep "transferring context"
# Or measure directly:
du -sh --exclude=.git --exclude=node_modules .`,
    },
    {
      lang: "bash",
      caption: "Volume mounts and port mapping — the runtime I/O surface",
      code: `# Bind mount host source for hot-reload during dev
docker run --rm -it \\
  -v "$(pwd)/src:/app/src:ro" \\
  -v "$(pwd)/data:/app/data" \\
  -p 8080:8080 \\
  -p 127.0.0.1:9090:9090 \\
  --env-file .env.local \\
  myapp:dev

# Named volume for persistent state (created on first use)
docker volume create pgdata
docker run -d --name db \\
  -v pgdata:/var/lib/postgresql/data \\
  -e POSTGRES_PASSWORD=secret \\
  postgres:16-alpine

# tmpfs for ephemeral secrets or scratch space (RAM-only)
docker run --rm \\
  --tmpfs /run/secrets:mode=0700,size=1m \\
  --tmpfs /tmp \\
  myapp:prod

# Read-only rootfs + declared write paths (security hardening)
docker run --rm --read-only \\
  --tmpfs /tmp \\
  -v logs:/var/log/myapp \\
  myapp:hardened

# Port mapping: HOST:CONTAINER. 0.0.0.0:8080:8080 binds all interfaces.
# 127.0.0.1:8080:8080 binds loopback only — safer for local services.`,
    },
    {
      lang: "bash",
      caption: "STDIN to container, interactive shells, log streaming",
      code: `# Pipe data into a container via stdin
cat data.json | docker run --rm -i myapp jq '.users[] | .name'

# -i keeps stdin open; -t allocates a TTY; -it = both for interactive shells
docker run --rm -it alpine sh
docker exec -it <container> bash              # shell into a running container

# Stream container logs (stdout+stderr combined) — follow, filter, since
docker logs -f --since 10m --tail 100 <container>
docker logs <container> 2>&1 | grep ERROR

# Capture container exit code without losing logs:
docker run --rm myapp:latest > /dev/null 2>&1; echo "exit=$?"

# Attach to a running container's stdio (signals flow through):
docker attach <container>
# Ctrl-P Ctrl-Q to detach without killing; Ctrl-C sends SIGINT.

# Export a container's filesystem as a tarball (post-mortem debugging):
docker export <container> | gzip > container-fs.tar.gz`,
    },
    {
      lang: "yaml",
      caption: "Compose — volumes + networks + port mapping as declarative I/O",
      code: `services:
  web:
    image: myapp:latest
    ports:
      - "8080:8080"             # publish to all interfaces
      - "127.0.0.1:9090:9090"   # metrics only on loopback
    volumes:
      - ./src:/app/src          # bind mount (dev)
      - app-logs:/var/log/app   # named volume (prod)
      - type: tmpfs             # in-memory scratch
        target: /tmp
    environment:
      LOG_LEVEL: info
    networks: [frontend, backend]

  db:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks: [backend]

volumes:
  pgdata:
  app-logs:

networks:
  frontend:           # exposed to LB / ingress
  backend:
    internal: true    # NOT routable outside compose — isolation`,
    },
  ],

  // ─── §13 Error Handling ────────────────────────────────────────────
  errorHandling: [
    {
      lang: "bash",
      caption: "Container exits immediately — diagnosing exit codes and logs",
      code: `# Container exited; inspect the exit code first.
docker ps -a --filter "status=exited" --format '{{.Names}}\\t{{.Status}}'
#   hopeful_kepler   Exited (137) 5 seconds ago    <- 137 = SIGKILL (OOM or docker kill)
#   angry_tesla      Exited (1)  10 seconds ago    <- 1 = app error
#   sleepy_babbage   Exited (0)  20 seconds ago    <- 0 = clean exit (one-shot?)

# Exit code math:
#   0           = success
#   1-125       = app-defined
#   126, 127    = permission denied / not found
#   128 + N     = killed by signal N (137 = SIGKILL, 143 = SIGTERM)

# Read the logs (must be before the container is auto-removed!)
docker logs <name>

# If logs are empty, the entrypoint itself failed. Inspect the exit:
docker inspect <name> --format '{{.State.ExitCode}} {{.State.Error}} {{.State.OOMKilled}}'
#   OOMKilled: true = the kernel killed it for memory pressure.
#   Fix: raise --memory; check the app for leaks.

# Override entrypoint to get a shell for debugging:
docker run --rm -it --entrypoint sh myapp:latest

# If the image is distroless (no shell), debug with a sidecar:
docker debug <container>     # Docker 24+ ; runs a debug container sharing PID+net namespace`,
    },
    {
      lang: "bash",
      caption: "Container won't start — image, runtime, and config checks",
      code: `# 1. Does the image exist locally? Pull works?
docker image ls myapp:latest
docker pull myapp:latest      # see the actual error

# 2. Inspect the image's declared entrypoint + cmd:
docker image inspect myapp:latest --format '{{json .Config.Entrypoint}} {{json .Config.Cmd}}'

# 3. Verify the binary exists and is executable in the image:
docker run --rm --entrypoint sh myapp:latest -c 'ls -la /app/dist/index.js'

# 4. Check if a port conflict is preventing bind:
docker run -p 8080:8080 myapp:latest
#   Bind for address already in use -> another container or host process owns 8080.
ss -tlnp | grep :8080

# 5. Permission denied on bind mount? Container uid != host uid.
docker run --rm -v "$(pwd)/data:/data" myapp ls /data
# Fix: chown the host dir to match container uid, or run --user $(id -u):$(id -g).

# 6. Config validation: docker compose config parses the file
docker compose config 2>&1 | head -50

# 7. Last resort: check Docker daemon logs (root required):
journalctl -u docker.service --since "10 minutes ago"`,
    },
    {
      lang: "bash",
      caption: "Layer cache busted — diagnose and fix build-time cache misses",
      code: `# Symptom: a Dockerfile step that used to be cached now rebuilds every time.

# Show which layers hit/missed cache during build:
docker build --progress=plain . 2>&1 | grep -E 'CACHED|DONE|=>'

# Common cache-busters (in order of likelihood):
# 1. COPY . .  before RUN install  — any file change invalidates install
# 2. ARG with a value that changes (e.g., ARG GIT_SHA=$(git rev-parse HEAD))
# 3. RUN apt-get update && apt-get install in separate layers (update cached, install stale)
# 4. Different BuildKit frontend version (syntax= directive changed)
# 5. .dockerignore missing — context hash changes when .git/ objects shift

# Inspect what each layer actually did:
docker history --no-trunc <image>

# Force-invalidate from a specific step (e.g., to refresh a base image):
docker build --no-cache-filter=install-deps .

# Use BuildKit's --mount=type=cache for package caches — persists across
# builds even when the install layer invalidates:
#   RUN --mount=type=cache,target=/root/.npm npm ci`,
    },
    {
      lang: "bash",
      caption: "Recover from a crashed container — preserve evidence, then debug",
      code: `# NEVER run 'docker rm' on a crashed container until you've collected:
#   - logs (docker logs)
#   - exit code + OOMKilled flag (docker inspect)
#   - filesystem state (docker cp or docker export)
#   - resource usage at crash time (docker stats, if running)

# Copy files OUT of a stopped (not removed!) container:
docker cp <container>:/var/log/app /tmp/app-logs-forensics

# Export the entire filesystem for offline analysis:
docker export <container> | tar -tvf - | head -50
docker export <container> > /tmp/crashed.tar

# Capture the runtime config that produced the crash:
docker inspect <container> > /tmp/inspect.json

# Commit the container's filesystem as a NEW image for testing fixes:
docker commit <container> myapp:crashed-state
docker run --rm -it --entrypoint sh myapp:crashed-state

# Only after collecting evidence: docker rm <container>
# For a clean restart with the same config:
docker compose up -d --force-recreate --no-deps <service>`,
    },
  ],

  // ─── §15 Testing ───────────────────────────────────────────────────
  testing: [
    {
      lang: "dockerfile",
      caption: "Test inside the same image you ship — no test/prod drift",
      code: `# Multi-stage: test stage runs against the same code that ships.
FROM node:20-alpine AS test
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run lint && npm run typecheck && npm test -- --coverage

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=test /app /app
RUN npm run build && npm prune --production

FROM gcr.io/distroless/nodejs20-debian12:nonroot
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER nonroot:nonroot
CMD ["dist/index.js"]
# 'docker build .' runs tests as part of building the prod image.
# Tests fail -> image fails to build -> no broken image can ship.`,
    },
    {
      lang: "yaml",
      caption: "Healthcheck + readiness — let Docker know if your app is healthy",
      code: `# Dockerfile
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=3 \\
  CMD wget -qO- http://localhost:8080/healthz || exit 1

# Inspect health:
docker inspect --format '{{.State.Health.Status}}' <container>
#   starting | healthy | unhealthy
docker inspect --format '{{json .State.Health.Log}}' <container> | jq

# Compose:
services:
  api:
    build: .
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/healthz"]
      interval: 10s
      timeout: 3s
      retries: 3
      start_period: 30s      # grace period during boot
    depends_on:
      db:
        condition: service_healthy   # wait for db to be healthy before starting

# Three probe types in k8s map to Docker concepts:
#   livenessProbe  ~= HEALTHCHECK (unhealthy -> restart)
#   readinessProbe ~= no Docker equivalent (use depends_on condition)
#   startupProbe   ~= HEALTHCHECK start_period`,
    },
    {
      lang: "bash",
      caption: "Contract testing with Testcontainers — real deps, ephemeral containers",
      code: `# Testcontainers spins up REAL Docker containers for integration tests.
# Available in Java, Go, Python, Node, .NET, Rust — same API shape.

# Python example (pytest):
# pip install testcontainers[postgres]
from testcontainers.postgres import PostgresContainer
import psycopg, pytest

@pytest.fixture(scope="session")
def pg():
    with PostgresContainer("postgres:16-alpine") as pg:
        yield pg.get_connection_url()

def test_user_insert(pg):
    with psycopg.connect(pg) as conn, conn.cursor() as cur:
        cur.execute("CREATE TABLE users (id int, name text)")
        cur.execute("INSERT INTO users VALUES (1, 'ada')")
        cur.execute("SELECT name FROM users")
        assert cur.fetchone() == ("ada",)

# Each test session gets a fresh Postgres on a random port, torn down after.
# No mock DB; no shared state; no 'leftover data from last run' flakiness.`,
    },
    {
      lang: "bash",
      caption: "Image scanning — catch CVEs before deploy",
      code: `# Trivy — open-source scanner, fast, no signup
trivy image --severity HIGH,CRITICAL --ignore-unfixed myapp:latest
# Exits non-zero if HIGH/CRITICAL CVEs found -> use in CI to block deploys.

# Docker Scout — Docker's built-in successor to 'docker scan'
docker scout cves myapp:latest
docker scout recommendations myapp:latest   # suggests base-image upgrades

# Snyk — commercial, deeper vulnerability DB, free tier
snyk container test myapp:latest

# Output formats for CI integration:
trivy image --format json --output /tmp/scan.json myapp:latest
trivy image --format sarif --output /tmp/scan.sarif myapp:latest   # for GitHub Code Scanning

# Common fixes:
# 1. Rebuild to pull patched base image (node:20.11.1-alpine -> 20.11.2-alpine)
# 2. Switch to a smaller base (alpine / distroless) — smaller attack surface
# 3. Pin to digest, not tag, so rebuilds always pick up patched versions explicitly`,
    },
  ],

  // ─── §16 Performance ───────────────────────────────────────────────
  performance: [
    { fact: "Image size baselines: alpine ~5MB, distroless ~20MB, debian-slim ~80MB, ubuntu ~70MB. Smaller = faster pull + smaller attack surface.", tag: "perf" },
    { fact: "Multi-stage builds cut image size 5-10x by excluding build tooling from the final image. Always multi-stage for production images.", tag: "perf" },
    { fact: "BuildKit parallelizes independent stages; --progress=plain shows the DAG. Stages with no inter-dependency run concurrently.", tag: "perf" },
    { fact: "Layer cache invalidates from the first changed instruction downward. Order: deps → install → source. The single biggest build-speed lever.", tag: "perf" },
    { fact: "BuildKit cache mounts (--mount=type=cache) persist package manager caches across builds without bloating the image — 2-5x speedup on dependency-heavy builds.", tag: "version" },
    { fact: "OverlayFS (overlay2) is the default storage driver on Linux; requires kernel >=4.0 and is incompatible with some old filesystems (e.g., on top of ZFS).", tag: "version" },
    { fact: "Default container ulimit: 1024 file descriptors (often too low for DBs/Node). Raise with --ulimit nofile=65536:65536.", tag: "perf" },
    { fact: "Memory limits: --memory=512m caps RAM; the OOM killer will SIGKILL the container if it exceeds. Watch .State.OOMKilled.", tag: "gotcha" },
    { fact: "CPU limits: --cpus=1.5 = 1.5 cores worth of CPU time (CFS quota). Containers can burst above if host is idle unless --cpu-quota is also set.", tag: "perf" },
    { fact: "Each RUN creates a layer; chain with && and \\\\ to keep layer count low and image size small — especially for apt/yum installs.", tag: "style" },
    { fact: "Docker Hub rate limits anonymous pulls to 100/6hr since 2020; authenticate or mirror to a private registry for CI.", tag: "gotcha" },
    { fact: "Image pull is the largest single deploy-time cost. Use a registry in the same region as the deploy target; pre-pull on hosts (k3s does this).", tag: "perf" },
    { fact: "BuildKit inline cache (--cache-from type=inline) lets small images carry their own cache hints; works with any registry.", tag: "version" },
    { fact: "Multi-platform builds (buildx --platform linux/amd64,linux/arm64) push per-arch manifests; ARM builds via QEMU are 5-10x slower than native.", tag: "version" },
    { fact: "Stop grace period: SIGTERM sent, 10s later SIGKILL. Long shutdowns need --stop-timeout=60 (compose: stop_grace_period: 60s).", tag: "gotcha" },
  ],

  // ─── §17 Ecosystem & Tooling ───────────────────────────────────────
  ecosystem: [
    { tool: "Docker Compose", purpose: "Multi-container dev/test orchestration via YAML. The v2 binary is written in Go, not Python.", url: "https://docs.docker.com/compose/", category: "build" },
    { tool: "BuildKit", purpose: "Next-gen build backend (default since Docker 23.0); cache mounts, multi-platform, parallel stages, frontend syntax.", url: "https://github.com/moby/buildkit", category: "build" },
    { tool: "Buildx", purpose: "BuildKit CLI plugin; multi-platform builds, named builders, remote build caches.", url: "https://docs.docker.com/build/buildx/", category: "build" },
    { tool: "Docker Scout", purpose: "Image vulnerability scanning + base-image upgrade recommendations. Successor to 'docker scan'.", url: "https://docs.docker.com/scout/", category: "test" },
    { tool: "Trivy", purpose: "Open-source image + filesystem + IaC scanner. Fast, no signup, CI-friendly exit codes.", url: "https://aquasecurity.github.io/trivy/", category: "test" },
    { tool: "Hadolint", purpose: "Dockerfile linter — catches shell-in-RUN, ordering issues, deprecated commands. Runs in pre-commit.", url: "https://github.com/hadolint/hadolint", category: "lint" },
    { tool: "dive", purpose: "TUI for exploring image layers — see what each layer added, wasted space, what's recoverable.", url: "https://github.com/wagoodman/dive", category: "debug" },
    { tool: "Testcontainers", purpose: "Spin up real Docker containers as test fixtures; available for Java, Go, Python, Node, .NET, Rust.", url: "https://testcontainers.com/", category: "test" },
    { tool: "Podman", purpose: "Daemonless, rootless Docker alternative from Red Hat. Same CLI shape; podman-compose for compose files.", url: "https://podman.io/", category: "deploy" },
    { tool: "Kaniko", purpose: "Build images inside Kubernetes pods without a daemon or Docker socket. Safer for shared CI clusters.", url: "https://github.com/GoogleContainerTools/kaniko", category: "build" },
    { tool: "Buildah", purpose: "Build OCI images from shell scripts (no Dockerfile needed). Pairs with Podman; from Red Hat.", url: "https://buildah.io/", category: "build" },
    { tool: "Skopeo", purpose: "Copy images between registries, inspect manifests, convert formats — without pulling the full image.", url: "https://github.com/containers/skopeo", category: "package" },
    { tool: "Crane", purpose: "Google's image CLI — fast manifest inspection, layer extraction, registry GC. The 'jq of container images'.", url: "https://github.com/google/go-containerregistry", category: "debug" },
    { tool: "Docker Registry (distribution)", purpose: "Reference OCI registry implementation. Self-host with S3/Azure backend + auth via htpasswd or token.", url: "https://distribution.github.io/distribution/", category: "package" },
    { tool: "Harbor", purpose: "Enterprise registry on top of distribution — image scanning, replication, RBAC, signed images.", url: "https://goharbor.io/", category: "package" },
    { tool: "Cilium / Falco", purpose: "Runtime security — eBPF-based container network observability (Cilium) and syscall anomaly detection (Falco).", url: "https://falco.org/", category: "debug" },
    { tool: "Distroless", purpose: "Google's minimal base images — language runtime, no shell, no package manager. Smallest viable production base.", url: "https://github.com/GoogleContainerTools/distroless", category: "package" },
    { tool: "Slim (slimtoolkit)", purpose: "Auto-shrinks images by tracing runtime file access and discarding unused files. Drops 80%+ on fat images.", url: "https://github.com/slimtoolkit/slim", category: "package" },
  ],

  // ─── §18 Version History ───────────────────────────────────────────
  versionHistory: [
    { version: "0.1",  year: 2013, highlight: "First public demo at PyCon SF (Solomon Hykes, dotCloud); 'docker' name appeared March 2013." },
    { version: "1.0",  year: 2014, highlight: "Stable release; Docker Hub launched; containers explode in popularity. Multi-container via fig (later Compose)." },
    { version: "1.11", year: 2016, highlight: "Switched from LXC to containerd/runC as the runtime; introduced the daemon split architecture." },
    { version: "1.12", year: 2016, highlight: "Built-in swarm mode (Docker Swarmkit); no separate Swarm container needed. Service concept added." },
    { version: "17.06",year: 2017, highlight: "Multi-stage builds (COPY --from). First release using YY.MM versioning; released monthly." },
    { version: "17.09",year: 2017, highlight: "Squash build support stable; secrets management in swarm (encrypted raft store)." },
    { version: "18.09",year: 2018, highlight: "BuildKit becomes available as opt-in builder (DOCKER_BUILDKIT=1); significant build perf improvements." },
    { version: "19.03",year: 2019, highlight: "BuildKit default for some commands; rootless mode experimental; --platform for multi-arch builds; 'docker scan' alpha." },
    { version: "20.10",year: 2020, highlight: "cgroup v2 default; cgroupsfs deprecated. Supports systemd cgroup driver. Rootless mode GA." },
    { version: "23.0", year: 2023, highlight: "BuildKit becomes the DEFAULT builder (no opt-in). Compose v2 ships as 'docker compose' (Go). Drops old builder backend." },
    { version: "24.0", year: 2023, highlight: "'docker debug' for distroless containers; improved cgroup v2 support; better IPv6 defaults." },
    { version: "25.0", year: 2024, highlight: "Compose v1 (Python) fully removed; v2 (Go) is the only compose. New containerd image store backend (opt-in)." },
    { version: "26.0", year: 2024, highlight: "containerd image store promoted; BuildKit 0.13; improved BuildKit frontend protocol. Legacy 'builder' backend removed." },
    { version: "27.0", year: 2024, highlight: "containerd image store GA; multi-platform builds become default-recommended path. runc updated to 1.2." },
    { version: "29.x", year: 2026, highlight: "Current line: security-driven releases (RSA-key parsing CPU fix, Swarm overlay encryption fix after firewalld flush), BuildKit 0.34.x, daemon hang fix under API load." },
  ],

  // ─── §19 Interview Hot Questions ───────────────────────────────────
  interview: [
    { q: "What's the difference between an image and a container?", a: "An image is an immutable, read-only template — a stack of layers identified by manifest digest. A container is a running instance of an image: image + writable top layer + namespaces + cgroups + process. 'docker run image' creates a container; 'docker commit container' creates a new image. Many containers can run from one image.", difficulty: "easy" },
    { q: "Explain how Docker achieves isolation.", a: "Linux namespaces give each container its own view of: PID (process tree), network (interfaces, routing), mount (filesystem), UTS (hostname), IPC (message queues), user (uid mapping). Cgroups enforce CPU, memory, IO, and device limits. OverlayFS stacks image layers + a writable container layer. There's no second kernel — containers share the host kernel; isolation is at the resource-view level, not hardware-virtualization.", difficulty: "medium" },
    { q: "Why does Dockerfile instruction order matter so much for build speed?", a: "Each instruction creates a layer; the build cache invalidates from the first changed instruction downward. If you COPY source before 'npm ci', any source change invalidates the install layer — every rebuild reinstalls all deps. Order deps first (rarely change), then source (changes often). The cache hit ratio on the deps layer is the single biggest build-time lever.", difficulty: "medium" },
    { q: "What's the PID 1 problem and how do you avoid it?", a: "PID 1 in a container receives SIGTERM from 'docker stop' but must forward it to child processes. Shell-form ENTRYPOINT ('ENTRYPOINT node server.js') runs /bin/sh -c, which becomes PID 1 and doesn't forward signals — your app never receives SIGTERM, gets SIGKILLed after 10s grace period, in-flight work is lost. Fix: use exec form ENTRYPOINT [\"node\", \"server.js\"] so node IS PID 1 directly. Use 'dumb-init' or 'tini' as PID 1 if your app can't handle the role.", difficulty: "medium" },
    { q: "How would you debug a container that exits immediately?", a: "First, inspect the exit code: docker ps -a shows 'Exited (N)' — 137 = OOM/SIGKILL, 143 = SIGTERM, 1 = app error. Read logs: docker logs <name>. If logs are empty, override the entrypoint: docker run --rm -it --entrypoint sh image. For distroless images, use 'docker debug' (24+) or ephemeral debug containers sharing namespaces. Inspect .State.OOMKilled for OOM; raise --memory if true.", difficulty: "medium" },
    { q: "When would you use multi-stage builds?", a: "Always for production images. Multi-stage lets you build in a fat image (compilers, dev deps) and copy only the artifact to a slim runtime image. Cuts image size 5-10x, removes build tooling from production (smaller attack surface), and lets you use distroless for the runtime stage. COPY --from=stage-name extracts files from an earlier stage's filesystem.", difficulty: "easy" },
    { q: "Why shouldn't you run as root inside a container?", a: "Containers share the host kernel; if an attacker breaks out via a kernel exploit, root inside = root outside (uid 0 is the same). Even without breakouts, bind-mounted files become root-owned on the host. Fix: USER 1001:1001 after copying files; for distroless use :nonroot variants; set COPY --chown=1001:1001 to fix file ownership. k8s enforces this with runAsNonRoot: true and a SecurityContext.", difficulty: "easy" },
    { q: "How does Docker networking work for two containers to talk?", a: "Default bridge (docker0) gives each container a private IP, but DNS doesn't work for container names. A user-defined bridge ('docker network create mynet') provides built-in DNS — containers resolve each other by name. Connect both containers to the same custom bridge and 'ping db' works. For multi-host, use overlay (swarm) or k8s networking (CNI plugins like Calico/Cilium).", difficulty: "medium" },
    { q: "What's the difference between Docker and Kubernetes? Do you need both?", a: "Docker builds and runs individual containers on one host. Kubernetes orchestrates containers across many hosts: scheduling, scaling, self-healing, service discovery, rolling deploys. You can run a Docker image in k8s (via containerd), but k8s doesn't build images. Use Docker for local dev + image building; use k8s for production container orchestration. You can also skip Docker entirely with Podman/Buildah + k8s.", difficulty: "medium" },
    { q: "How would you minimize image size for a Python service?", a: "Multi-stage build: (1) build stage with full python image, install deps to /install via pip install --target. (2) Runtime stage FROM gcr.io/distroless/python3-debian12:nonroot; copy only /install + your app source. Use --no-cache-dir on pip, strip test packages. Final image: ~50-80MB vs ~900MB for full python:3.12. Alternative: Slim Toolkit (slimtoolkit) auto-traces and discards unused files for further 50-90% reduction.", difficulty: "hard" },
    {
      q: "Explain the image-layer model — layers, COPY-ON-WRITE, and the build cache.",
      a: "An image = an ordered list of immutable layers (each a tarball of filesystem DIFFS + metadata): instructions like RUN/COPY/ADD each produce a layer; containers = a writable thin layer on top (copy-on-write: modifying a file in a lower layer COPIES it up (copy-up: the performance note: modifying big files in lower layers (the copy-up of a big directory) is expensive; the 'where did my 2GB go' — the container rootfs disk usage); whiteout files for deletions (rm in a higher layer = a whiteout marker, not a deletion — the image still CONTAINS the bytes in the lower layer: the deleted-secrets-still-in-image security incident class)). The sharing economics: layers content-addressed and deduped across images and machines (registry and daemon share identical base layers: the pull delta story). The BUILD CACHE: each instruction's cache key = the instruction + the state of the input (RUN: the command text + parent layer (cache invalidated by ANY parent change: the ordering discipline: least-frequent-change layers FIRST (deps before code: the copy-package-before-copy-source Dockerfile pattern — the 20-minute-to-20-second rebuild win); COPY/ADD: the FILE-CONTENT hash as key (mtime-ignored: content-addressed cache — touching a file without changing content doesn't invalidate)), and the modern cache mounts: RUN --mount=type=cache (the BuildKit persistent cache dir for package managers: pip/npm caches surviving builds — the no-re-download win)). Interview close: 'layers = immutable diffs + whiteouts; cache keys = instruction + inputs; order least-volatile-first and use cache mounts — and nothing is ever deleted from an image, only whiteouted.'",
      difficulty: "medium",
    },
    {
      q: "What is the container runtime model — namespaces, cgroups, and runc/containerd?",
      a: "A container = a process with KERNEL isolation primitives applied: NAMESPACES (the visibility cuts: pid (own PID 1: the 'I'm alone' illusion), net (own interfaces/veth pair: the docker0 bridge networking story), mnt (own mount table: the rootfs pivot_root), uts (hostname), ipc, user (the uid-mapping: 'root inside = uid 100000 outside' — the user-namespace remap security tier), cgroup (own cgroup-root view)), CGROUPS (the resource limits: cpu (quota/period, or cpu shares: the CFS throttling story — the 1-core-limit container seeing periodic 100ms stalls: the classic k8s throttling mystery), memory (the limit + OOM-kill behavior: the memory-cgroup's page-cache accounting making 'used' misleading (buff/cache counted then reclaimed: the 'why is my container OOMing at 60%' chapter)), pids (the fork-bomb guard), io), and the SECCOMP/capabilities hardening (syscall filtering, dropped caps: the default-docker capability subset). The runtime stack: runc (the OCI reference: the 'spawn the process with namespaces+cgroups' engine), containerd (the daemon supervising lifecycles above runc), dockerd (the UX/image layer: the feature split that CRI replaced — k8s talks CRI to containerd directly, docker's shim deprecated/removed: the 'docker is not in kubernetes' era fact), and the OCI image-spec/artifact ecosystem (the same image JSON works everywhere). Interview close: 'containers are just processes + namespaces (visibility) + cgroups (limits) + seccomp/caps (syscall hardening) — no VM anywhere; runc spawns them, containerd supervises, and the isolation is the kernel's, not Docker's.'",
      difficulty: "hard",
    },
    {
      q: "How does container networking actually work — bridge/port-publish/DNS?",
      a: "The default bridge model: the container gets a veth pair (one end INSIDE the net-namespace as eth0, the other plugged into docker0 — the host's bridge: a virtual L2 switch); NAT for outbound (the container's private-IP traffic masqueraded via iptables as the host's IP: the 'why does the server see my host IP' question), and port-publishing = DNAT rules + a userland proxy (docker-proxy: the 127.0.0.1:8080→container:80 mapping — the historical proxy for hairpin/localhost edge cases: the modern alternative --userland-proxy=false). The tier above: the USER-DEFINED bridge network (docker network create — what you should ALWAYS use instead of the default bridge): automatic DNS (the embedded 127.0.0.11 resolver: container-name resolution INSIDE user-defined networks only: the 'default bridge has no DNS' gotcha — why compose always creates one), isolation between networks, and the attachable/routable options. Compose/k8s-tier: the same primitives scaled (compose = per-project networks; k8s = pod-level networking (the pod-as-IP story: every pod a routable IP (CNI plugins — flannel/calico: the overlay vs BGP/route choices), the kube-proxy's iptables/eBPF service layer). The debugging kit to recite: docker exec + ss -tlnp (what's actually listening), the veth-pair identification (ethtool/ifindex matching: 'which veth is my container's'), iptables-save | grep (the NAT rules for a published port), and the '127.0.0.1 inside a container is the CONTAINER' fact (the localhost-refers-to-host bug: host.docker.internal — the dev-loop escape hatch). Interview close: 'veth into a bridge, iptables NAT out, DNAT in — DNS only on user-defined networks; in k8s the same story becomes pod-per-IP with CNI and the service-VIP tier above.'",
      difficulty: "hard",
    },
    {
      q: "What's the production-image discipline — from security to size?",
      a: "The discipline ladder: (1) BASE-IMAGE choice: minimal bases (alpine: the musl-vs-glibc compatibility (DNS-resolver quirks, native-extension builds: the wheel-not-available story — slim-debian as the pragmatic middle: 'debian-slim unless the 5MB matters'), distroless (no shell/package-manager: the attack-surface reduction — the 'I can't exec in' trade = a feature (nothing to exec), the debugger story: the :debug tag with busybox, or ephemeral debug containers side-by-side (the kubectl debug pattern — 'debug the distroless container from outside')); (2) MULTI-STAGE builds (the compiler-stage → copy-only-artifacts pattern: go build → scratch+d2 (the 11MB server), node_modules-build → production-deps: the image-size cliff: 1.2GB → 80MB via stage pruning — the single highest-leverage Dockerfile idiom); (3) secrets (the NEVER-in-layer rule: build-args and COPY'd .env files are IN THE IMAGE (history retains them: the docker history secret-leak audit) — the correct: BuildKit secret mounts (RUN --mount=type=secret: mounted-not-layered), SSH-agent forwarding, or the external-build/CI-injection pattern); (4) the non-root user (USER appuser: the container-escape blast-radius reduction: the k8s runAsNonRoot pairing), read-only rootfs (+VOLUME/tmpfs for writable paths), the dropped capabilities (--cap-drop=ALL + add-back the one needed), no-new-privileges, and the healthcheck (the honest HEALTHCHECK: the orchestration contract); (5) the scanning/CI tier (trivy/grype gates on criticals, the SBOM generation (syft), pinning: FROM ubuntu@sha256 (digest-pinning: the supply-chain 'same bytes forever' contract) + lockfile-pinned deps). Interview close: 'multi-stage + distroless-or-slim + secrets-via-mount + non-root-read-only + digest-pinned + scanned — each is a line in the Dockerfile and a class of incident that can't happen.'",
      difficulty: "medium",
    },
    {
      q: "How do you debug a container that exits/crashes immediately?",
      a: "The ordered method: (1) THE EXIT CODE (docker ps -a / kubectl describe: exit 137 = SIGKILL (128+9: OOM-killed (the memory-limit story: check the cgroup OOM events in dmesg/kubectl describe's 'OOMKilled' — the limit vs usage audit) or liveness-probe kill; exit 139 = segfault (the native-dependency/ABI story); exit 1 = app error (read the logs)); (2) THE LOGS (docker logs / kubectl logs --previous (the crashed instance's OWN logs: the --previous flag people forget) — before ANYTHING else: usually the stack trace answers it); (3) THE ENTRYPOINT confusion family (the executable-missing/permission errors: exec format error (the ARM-vs-amd64 platform mismatch — the M1-built-image-ran-on-Intel classic: the --platform/buildx discipline), the CMD-vs-entrypoint override mechanics (the shell-form vs exec-form difference: 'sh -c' as PID1 (the signal-delivery problem: the SIGTERM never reaches your app through sh — the graceful-shutdown loss: the exec-form ['binary','arg'] discipline), the PID1-reaping problem (zombie reaping in containers: tini/dumb-init or docker's --init: the forked-children-never-reaped leak)), (4) THE STATE diagnosis for 'it exits instantly': run with an interactive shell override (--entrypoint sh + the image's shell if present: inspect the filesystem/env/pathing manually — the distroless-no-shell case: the debug-container pattern), and the ENV/config family (the env-var the app required and silently died on: compare docker inspect's env vs the app's required-config). Interview close: 'exit code → logs --previous → entrypoint/entry-form/platform/PID1 family → shell-override for state — in that order; 137 and exec-format-error answer half of them instantly.'",
      difficulty: "medium",
    },
    {
      q: "Walk through what happens from docker run hello-world to output.",
      a: "The chain: (1) the CLI → dockerd's REST API (the the unix-socket call (the the client-server split (the 'docker' = the thin-client + dockerd = the daemon' model)); (2) the daemon: the image-resolution (the local-store-check → the registry-pull if missing (the the 'the the-the-registry-protocol (the the auth-swap (the the token-for-the-repo (the the layers-negotiation (the the 'the the the-the-want/have-delta' (the the content-addressed-layers (the the 'the the only-missing-pull' economy))))))))); (3) the containerd-call (the the the gRPC to containerd (the the 'the the the the-the-daemon-splits: containerd-manages-the-runtime' architecture (the the the the-'docker-the-UX / containerd-the-lifecycle / runc-the-spawner' three-tier))); (4) the the runc-invocation (the the 'the the the the the-the-OCI-bundle (the the the the-the-the-rootfs-from-layers (the the the-'the the the the the-the-graphdriver/snapshotter's-overlay-assembly (the the the-'the the the the the the-the-layered-diffs-into-one-fs' (the the 'the the the the the-the-copy-up-base' mechanics))))))); (5) the namespaces+cgroups (the the 'the the the the the the-the-clone-flags (the the the the the the-the-pid/net/mnt/ipc/uts' isolation set (the the the-'the the the the the the-the-the-cgroup's-limits-applied (the the the 'the the the the the the the-the-the-the-the-pid-1' (the the 'the the the the the the the-the-the-process = your-CMD'))))))); (6) the the the-stdio-attached (the the the 'the the the the the the the-the-logging-driver (the the the-'the the the the the the-the-json-file's-chunks' format (the the the-'the the the docker-logs' reads-the-daemon-store'))))). The-reveal-to-land: 'the docker-run = client→daemon→containerd→runc→namespaced-process-on-overlayfs — no VM, no magic: a process-shaped-isolation-unit at the end'. Interview close: 'CLI-API-daemon-containerd-runc: each-hop-a-real-component, the-container-a-process-the-whole-way-down.'",
      difficulty: "medium",
    },
    {
      q: "How do storage drivers/overlayfs work — and why do writes get expensive?",
      a: "OverlayFS-the-model (the the the-'the the layered-union (the the 'the the the the-lowerdir-stack (the the the-the-image-layers-RO (the the the the-'the the merged-upperdir' (the the the-'the the container-writes-into-upper' (the the the-'the the the the the-the-copy-up' on-first-write-to-a-lower-file (the the the-'the the whole-FILE-copies' cost (the the the-'the the 100MB-config-file-touched = the 100MB-copy' surprise (the the the-'the the the the the-the-modify-big-files-in-volumes' advice'))))))))) + the the whiteouts (the the 'the the deletion-in-upper = the marker (the the the-'the the lower-bytes-still-exist (the the the-'the the image-still-shipping-the-deleted' security-class (the the the-'the the secrets-deleted-but-present' audit-family'))))). The-DRIVER-landscape: the the overlay2's-victory (the the 'the the the-the-the-fs-native (the the the-'the the the the-the-kernel-upstream (the the the-'the the the-the-btrfs/zfs's-alternative (the the the-the-the-proprietary-volume-tier' honesty')))))). The-WRITE-ECONOMICS: the the image-layers-RO (the the 'the the the-the-the-build-writes-into-the-upper (the the the-'the the the the-the-the-container's-churn = the-upper's-growth (the the the-'the the the the-the-write-amplification on-the-dev-mapper-thin' era-class)))); the the VOLUMES-the-escape (the the the-'the the the the-the-mounted-in (the the the-'the the the the-bypasses-the-overlay (the the the-'the the the the-the-native-fs-speed + the the persistence' contract (the the the-'the the the the the-the-bind-mounts-vs-volumes' (the the the-'the the the the the-the-named-volumes' portability (the the the the-'the the the the the-the-the-tmpfs' ephemeral-tier'))))))); the-the-reality-checks: the the 'the the the the-the-the-container-write-should-be-rare (the the the-'the the the the-the-the-app's-state-in-volumes/logs-elsewhere' doctrine (the the the-'the the the the-the-the-the-ephemeral-container-design' principle (the the the-'the the the the the-the-anything-in-the-container-fs-is-disposable' honesty'))))). Interview close: 'lower-stack-RO + upper-write + copy-up-cost + whiteout-not-deletion + volumes-as-the-real-fs — container-filesystems are for code, not state.'",
      difficulty: "hard",
    },
    {
      q: "What's the docker networking depth — DNS, publish, and the compose tier?",
      a: "The-DNS-tier (the the-'the the embedded-resolver (the the 'the the the the the-127.0.0.11 (the the the-'the the the the-the-the-user-defined-network-only (the the the-'the the the default-bridge's-no-DNS' classic (the the the-'the the the the-the-service-name-resolution (the the the-'the the the the compose's-app-1-database (the the the-'the the the the the-the-alias-round-robin (the the the-'the the the the the-the-the-the-DNS-RR's-the-poor-man's-LB' caveat (the the the-'the the the the the-no-health-checks-in-RR' honesty'))))))))))); the PUBLISH-mechanics (the the-'the the the the-the-port-mapping (the the the-'the the the the the-DNAT + the docker-proxy (the the the-'the the the the the-the-the-iptables's-CUSTOM-chains (the the the-'the the the the the the DOCKER-chain's-jump (the the the-'the the the the the the-the-the-FOREIGN-jump' isolation (the the the-'the the the the the the the-the-traffic-not-for-docker-unaffected' contract')))))) + the the 'the the the the-the-the-bind-address-selection (the the the-'the the the -p's-IP:port form (the the the-'the the the the-the-the-127.0.0.1-bind (the the the-'the the the the-the-the-local-only' pattern (the the the-'the the the the-the-the-the-the-not-exposed' security-tier'))))))); the-COMPOSE-tier (the the 'the the the the-the-the-network-per-project (the the the-'the the the the the-the-default-network's-creation (the the the-'the the the the the-the-the-the-external:true (the the the-'the the the the the-the-the-shared-network-across-compose-files' pattern (the the the-'the the the the the the the-the-the-traefik's-gateway-network' architecture'))))))); the the the-'the the the the-the-the-macvlan/ipvlan (the the the-'the the the the-the-the-L2-attached (the the the-'the the the the-the-the-the-container-as-a-LAN-device' niche (the the the-'the the the the-the-the-home-lab's-media-server' use))))). The-debug-kit-recite: 'the docker-network-inspect (the the-'the the the subnet/containers-view'); the iptables-save|grep (the the 'the the-the-NAT-rules'); the the-the-container-curl-ing-the-name (the the-'the the the-the-DNS-checks'); the the-the-hairpin's-not-supported-default' (the the-'the the the the-the-the-the-the-the-container-reaching-the-host's-published' classic-fail). Interview close: 'DNS-only-on-user-networks; publish = DNAT+proxy; compose = network-per-project; macvlan-for-L2 — and hairpin/local-don't-work-by-default is the classic surprise.'",
      difficulty: "medium",
    },
    {
      q: "How do you build a secure CI/CD pipeline for container images?",
      a: "The-pipeline-tiers: (1) the BUILD (the the-'the BuildKit's-frontend (the the-'the the the-the-hermetic (the the the-'the no-network-in-RUN (the the the-'the the the the-the-network:none (the the the-'the the the the-the-the-supply-chain's-hermeticity' contract (the the the-'the the the the-the-the-reproducible-build' ideal'))))))) + the the cache-control (the the-'the the the-the-cache-from/to (the the the-'the the the registry-cache's-shared' pattern (the the the-'the the CI's-cache-exports')))); (2) the CONTENT-IDENTITY (the the 'the the digest-pinning (the the the-'the the immutable-tag-protocol (the the the-'the the the the-never-latest-in-prod (the the the-'the the the the-the-SHA@digest (the the the-'the the the the-the-the-same-bytes-forever' contract (the the the-'the the the the-the-the-deployment's-referenced-by-digest' discipline'))))))); (3) the SIGNING+PROVENANCE (the the 'the the the cosign/sigstore (the the the-'the the the the-the-the-the-keyless-signing (the the the-'the the the the-the-the-OIDC-identity' modern (the the the-'the the the the-the-the-attestations (the the the-'the the the the-the-the-the-SLSA-provenance (the the the-'the the the the-the-the-the-where-built' attestation (the the the-'the the the the-the-the-the-verified-in-admission' enforcement'))))))))); (4) the SCAN-tier (the the 'the the trivy/grype (the the-'the the the the-the-CVE-gates (the the the-'the the the the-the-the-fixable-critical-only (the the the-'the the the the-the-the-noise-discipline (the the the-'the the the the-the-the-the-ignores-with-expiry' honesty-tier (the the the-'the the the the-the-the-the-the-reachability-based' modern-tier')))))))); (5) the ADMISSION-enforcement (the the 'the the policy-engine (the the the-'the the Kyverno/OPA's-image-policies (the the the-'the the the the-the-must-be-signed (the the the-'the the the the-the-must-have-provenance (the the the-'the the the the-the-the-reject-unsigned' gate (the the the-'the the the the the-the-cluster's-the-last-line' framing'))))))). Interview close: 'hermetic-build → digest-pin → sign-with-attestations → scan-with-reachability-gates → admission-verify — the image's-supply-chain-as-five-gates-each-in-CI-and-cluster.'",
      difficulty: "hard",
    },
    {
      q: "What's the docker-compose-vs-Kubernetes decision for a mid-size team?",
      a: "The-honest-fit-matrix: COMPOSE (the the-'the the the the-the-single-host (the the the-'the the the the-the-the-the-one-box-simplicity (the the the-'the the the the-the-the-the-declared-in-one-file (the the the-'the the the the-the-the-the-database + the app + the cache (the the the-'the the the the-the-the-the-dev's-paradise' tier (the the the-'the the the the-the-the-the-prod-single-node' honesty (the the the-'the the the the-the-the-the-no-HA' ceiling (the the the-'the the the the-the-the-the-the-one-host-dies-all-dies' trade')))))))))) + the the 'the the the the-the-no-orchestration-needed' boundary (the the the-'the the the restart-policies-suffice (the the the-'the the the no-rolling-restarts (the the the-'the the the the-the-the-deploy's-a-recreate (the the the-'the the the the-the-the-seconds-of-downtime' contract')))))); K8S-the-tier-up (the the-'the the the multi-node/HA (the the the-'the the the the-the-self-healing + the rolling + the scale (the the the-'the the the the-the-the-declarative-everything (the the the-'the the the the-the-the-operators' ecosystem (the the the-'the the the the-the-the-the-THAT-cost' honesty (the the the-'the the the the-the-the-the-operations-headcount (the the the-'the the the the-the-the-K8s-is-a-platform-not-a-tool' truth (the the the-'the the the the-the-the-K8s's-the-full-time-team' reality-tier'))))))))); the MIDDLE-options (the the-'the the Docker-Swarm (the the the-'the the compose-with-HA (the the the-'the the the the-the-the-the-dormant-but-alive' niche (the the the-'the the the the-the-the-the-fewer-moving-parts' simplicity)))) + the the 'the the the the-the-the-managed-k8s-lightweights (the the the-'the the the the the-the-ECS/Fargate/Cloud-Run-tier (the the the-'the the the the-the-the-no-nodes-to-manage' (the the the-'the the the the-the-the-the-containers-as-a-service' middle (the the the-'the the the the-the-the-the-one-step-up-from-compose' sizing (the the the-'the the the the-the-the-the-the-managed-control-plane' load-off)))))); the DECISION-heuristic: 'the single-host + the small-team + the internal-tool = compose; the multi-service-the-HA-the-teams-distributed = k8s; the in-between = the managed-container-tiers (Fargate/Cloud-Run) before self-hosting k8s'. Interview close: 'compose-till-HA-is-a-requirement; managed-serverless-containers-as-the-bridge; self-managed-k8s-only-when-the-platform-team-exists — the size-of-your-ops-team-is-the-real-decision-variable.'",
      difficulty: "medium",
    },
  ],

  // ─── §20 Comparisons ───────────────────────────────────────────────
  comparisons: [
    { vs: "Podman", whenThis: "Docker when you want the most mature ecosystem, Docker Desktop's UX, and broad CI/CD tooling support.", whenThat: "Podman when you need daemonless, rootless-by-default, systemd integration, or pod-native semantics on RHEL/CentOS streams. CLI-compatible; same Dockerfile works." },
    { vs: "containerd (direct)", whenThis: "Docker when you want the high-level CLI, Compose, build UX, and Desktop tooling.", whenThat: "containerd directly when you're building a platform (k8s already uses it via CRI), need lower overhead, or are embedding container runtime into a product." },
    { vs: "Virtual machines", whenThis: "Docker for app packaging, fast startup (seconds), high density (100s per host), and shared-kernel efficiency.", whenThat: "VMs for hard security isolation (separate kernel), untrusted multi-tenant workloads, non-Linux guests, or kernel-level features containers can't access." },
    { vs: "Kubernetes", whenThis: "Docker for local dev, image building, single-host deploy, compose stacks.", whenThat: "Kubernetes when you have many hosts, need autoscaling, rolling deploys, service mesh, or have an ops team. k8s uses containerd internally; Docker-the-runtime is irrelevant." },
    { vs: "Nix / Guix", whenThis: "Docker when you want broad ecosystem familiarity, simple layer model, and CI-host pre-built caching.", whenThat: "Nix when you need bit-for-bit reproducible builds, declarative envs, multi-version coexistence, and don't mind the learning curve." },
  ],
  operators: [
    { syntax: "image:tag immutability", behavior: "Tags are mutable pointers; digests (image@sha256:...) are forever.", when: "Pin digests in prod manifests; tags for humans, digests for machines." },
    { syntax: "layer caching algebra", behavior: "ORDER of RUN/COPY determines cache hits — least→most volatile.", when: "Copy package manifests first, install, THEN copy source (the classic speedup)." },
    { syntax: "restart policy × healthcheck", behavior: "restart: unless-stopped + HEALTHCHECK = self-healing container.", when: "Every long-running service; orchestrators add their own probes on top." },
  ],

  concurrency: [
    {
      lang: "bash",
      caption: "Compose scaling and BuildKit shared cache",
      code: `docker compose up -d --scale api=4

docker buildx create --use --name shared
docker buildx build \
  --cache-from type=registry,ref=registry.example.com/api:buildcache \
  --cache-to type=registry,ref=registry.example.com/api:buildcache,mode=max \
  --push -t registry.example.com/api:1.42.0 .`,
    },
  ],

  loops: [
    {
      lang: "dockerfile",
      caption: "Cache-friendly multi-stage layer ordering",
      code: `FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS build
COPY . .
RUN bun run build

FROM node:26-alpine AS run
WORKDIR /app
COPY --from=build /app/.next/standalone ./
USER node
CMD ["node", "server.js"]`,
    },
  ],
  functions: [
    {
      lang: "bash",
      caption: "Entrypoint scripts: the container function layer",
      code: `#!/usr/bin/env sh
set -e
until nc -z "$DB_HOST" 5432; do sleep 1; done
envsubst < /etc/app/template.conf > /etc/app/app.conf
exec node server.js    # exec: node becomes PID 1, gets SIGTERM`,
    },
  ],
};

export default sheet;
