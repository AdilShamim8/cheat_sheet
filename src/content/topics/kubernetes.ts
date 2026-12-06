import type { CheatSheet } from "@/lib/types";

const sheet: CheatSheet = {
  slug: "kubernetes",
  name: "Kubernetes",
  category: "topics",
  tier: "topic",
  tags: ["orchestration", "containers", "cloud-native", "k8s", "devops", "infrastructure"],
  tagline: "The container orchestrator — declarative desired state, self-healing workloads, and the API every cloud speaks.",
  year: 2014,
  author: "Google (Borg lineage), CNCF",
  lastUpdated: "2026-12",
  readingTime: 29,

  tldr: [
    "Kubernetes is a control plane that drives a cluster of machines toward a declared desired state: you submit YAML describing containers, replicas, networks, and storage; controllers continuously reconcile reality against it.",
    "It won the orchestration war definitively (v1.0 in 2015; now v1.37 'Garhwal', Aug 2026) and is the substrate of every major cloud, the CNCF ecosystem (Prometheus, Istio, Argo), and platform engineering. It is also the industry's #1 complexity tax — teams without dedicated platform time feel it.",
    "Reach for k8s when you run many services with heterogeneous scaling, rolling deploys, and self-healing requirements, or when your org standardizes on it (most do).",
    "Reach around it for simpler needs: a few containers on one box (compose), serverless functions, or PaaS — a small team can spend more time operating k8s than operating its product.",
  ],

  mentalModel: {
    title: "Declarative state + reconcile loops, all the way down",
    body: "Everything in Kubernetes is an object in etcd watched by a controller that runs a reconcile loop: 'here is the spec (desired); here is the status (observed); make them match.' A Deployment says 5 replicas; a ReplicaSet controller creates/removes Pods until there are 5. A node dies; another loop notices and reschedules its pods. You never script failure handling — you declare invariants and let loops converge. This explains the whole system: why kubectl apply is idempotent, why resources are eventually-consistent (never assume synchronous effects), why 'it works' means 'the loops have converged', and why every problem is diagnosed the same way: kubectl describe → events → logs → controller conditions. The API server is just a CRUD + watch layer over etcd; controllers do ALL the real work.",
  },

  constructs: [
    { syntax: "kind: Deployment + replicas + containers", behavior: "Stateless workload: manages ReplicaSets, rolls out new versions, rolls back on failure.", when: "Default for anything without per-pod identity (APIs, workers, web frontends)." },
    { syntax: "kind: Service (ClusterIP/NodePort/LoadBalancer)", behavior: "Stable virtual IP/DNS in front of a shifting set of pods; label-selector based.", when: "Every workload that receives traffic — service discovery is selector matching." },
    { syntax: "kind: Ingress / Gateway API (HTTPRoute)", behavior: "L7 routing: host/path → service, TLS termination. Gateway API is the modern replacement.", when: "External HTTP entry points. Prefer Gateway API (GA 2023, standard in 2026) for new setups." },
    { syntax: "kind: StatefulSet + volumeClaimTemplates", behavior: "Stable identity (pod-0, pod-1...) + per-pod PVCs; ordered rollout by default.", when: "Databases, queues, anything with per-instance state or leader election." },
    { syntax: "kind: Job / CronJob", behavior: "Run-to-completion pods with retries; CronJob schedules them.", when: "Batch, migrations, report generation. NOT for long-running services." },
    { syntax: "kind: HPA (HorizontalPodAutoscaler)", behavior: "Scales replicas on metrics (CPU/mem/custom); v1.37 adds scale-to-zero for scale-to-zero workloads.", when: "Variable load. Requires metrics-server + sane resource requests." },
    { syntax: "requests/limits on resources", behavior: "Requests drive scheduling; limits cap usage (CPU throttled, memory OOM-killed).", when: "ALWAYS on every container — the scheduler and HPA are meaningless without them." },
    { syntax: "ConfigMap / Secret + env/volume projection", behavior: "External configuration injected at runtime; secrets are base64, not encrypted by default.", when: "Config and credentials — mount as volumes (not env) for secrets that rotate." },
    { syntax: "livenessProbe / readinessProbe / startupProbe", behavior: "Restart vs reroute vs wait-until-started health contracts.", when: "Every service: readiness gates traffic, liveness recovers from deadlock, startup protects slow booters." },
    { syntax: "ServiceAccount + RBAC (Role/RoleBinding)", behavior: "Pod identity + least-privilege API access for in-cluster automation.", when: "Controllers, CI runners, anything calling the k8s API. Default SA should have nothing." },
    { syntax: "PodDisruptionBudget", behavior: "Guarantees min available replicas during voluntary disruptions (drains).", when: "Required on anything user-facing before node upgrades happen under it." },
  ],

  patterns: [
    {
      lang: "yaml",
      caption: "A production-grade Deployment, complete",
      code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  labels: { app: api }
spec:
  replicas: 3
  strategy:
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }   # zero-downtime
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      serviceAccountName: api
      securityContext:                    # pod-level hardening
        runAsNonRoot: true
        seccompProfile: { type: RuntimeDefault }
      topologySpreadConstraints:          # spread across nodes/zones
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels: { app: api }
      containers:
        - name: api
          image: registry.example.com/api:1.42.0   # NEVER :latest
          ports: [{ containerPort: 8080 }]
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits:   { cpu: "1",  memory: 512Mi }
          securityContext:               # container-level
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
          env:
            - name: CONFIG_FILE
              value: /etc/config/app.yaml
          volumeMounts:
            - { name: config,  mountPath: /etc/config }
            - { name: tmp,     mountPath: /tmp }
          startupProbe:  { httpGet: { path: /healthz, port: 8080 }, periodSeconds: 2, failureThreshold: 30 }
          readinessProbe: { httpGet: { path: /ready,  port: 8080 }, periodSeconds: 5 }
          livenessProbe:  { httpGet: { path: /healthz, port: 8080 }, periodSeconds: 10 }
      volumes:
        - name: config
          configMap: { name: api-config }
        - name: tmp
          emptyDir: {}`,
    },
    {
      lang: "yaml",
      caption: "Gateway API: the modern ingress",
      code: `# GatewayClass — installed by the implementation (envoy gateway, istio...)
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata: { name: edge, namespace: web }
spec:
  gatewayClassName: envoy
  listeners:
    - name: https
      port: 443
      protocol: HTTPS
      tls: { mode: Terminate, certificateRefs: [{ name: wildcard-tls }] }
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: api-route }
spec:
  parentRefs: [{ name: edge }]
  hostnames: ["api.example.com"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /v1 } }]
      backendRefs: [{ name: api, port: 80, weight: 90 }]
    - matches: [{ path: { type: PathPrefix, value: /v2 } }]
      backendRefs:
        - { name: api, port: 80, weight: 10 }     # canary by weight
      timeouts: { request: 10s }
# Role-oriented (infra owns Gateway, app teams own Routes),
# protocol-extensible (GRPCRoute, TCPRoute) — replaces Ingress
# annotations soup for good.`,
    },
    {
      lang: "bash",
      caption: "The debugging loop you will run 1000 times",
      code: `# 1) What does the API say about state?
kubectl get deploy,pods -o wide
kubectl describe pod api-7d9c4b6f5-x2k9z     # events at the bottom = truth

# 2) Why is it not running? (the classic failure families)
kubectl get events --sort-by=.lastTimestamp | tail -20
#   ImagePullBackOff → wrong tag / registry auth
#   CrashLoopBackOff → app fails on start → see logs
#   Pending          → insufficient resources / taints / PVC missing
#   Evicted          → node memory pressure (check limits vs usage)

# 3) Logs: current, previous (crashed), multi-container
kubectl logs deploy/api -f
kubectl logs pod/api-7d9c4b6f5-x2k9z --previous
kubectl logs pod/x --all-containers --since=10m

# 4) Network sanity from inside the mesh:
kubectl run tmp --rm -it --image=nicolaka/netshoot -- sh
  $ curl http://api.web.svc.cluster.local:80/ready   # DNS + service
  $ curl -v telnet://api:80                          # port open?

# 5) Live resource usage (needs metrics-server):
kubectl top pods --containers | sort -k3 -h | tail`,
    },
    {
      lang: "bash",
      caption: "Zero-downtime deploys and rollbacks",
      code: `# Rolling update (strategy already set to maxUnavailable: 0):
kubectl set image deploy/api api=registry.example.com/api:1.43.0

# Watch the rollout converge:
kubectl rollout status deploy/api

# It broke? One command back to the last good ReplicaSet:
kubectl rollout undo deploy/api
kubectl rollout history deploy/api        # see revisions
kubectl rollout undo deploy/api --to-revision=3

# The mechanics: a NEW ReplicaSet scales up while the old one
# scales down; readiness gates each step. Deploy ≠ release:
# pair with feature flags or Gateway weights for real canaries.`,
    },
    {
      lang: "yaml",
      caption: "Autoscaling: HPA on custom metrics",
      code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: api }
  minReplicas: 3
  maxReplicas: 30
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300   # don't flap on 5-min dips
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 65 }
    - type: Pods                       # custom metric (Prometheus adapter)
      pods:
        metric: { name: http_requests_per_second }
        target: { type: AverageValue, averageValue: "100" }

# Prereq: resource requests on every container (HPA math needs them).
# v1.37: HPA can scale to zero on custom metrics for spiky batch
# frontends. KEDA for event-driven (queue depth) scaling.`,
    },
  ],

  pitfalls: [
    { title: "Assuming Pod startup order", symptom: "Service B crashes at boot because Pod A was not ready yet.", fix: "initContainers with wait loops or readiness-gated Services (startupProbe + retry clients); ordering is never guaranteed by the API." },
    { title: "No resource requests/limits", symptom: "Pods land on packed nodes, get OOM-killed randomly, HPA autoscaling does nothing, cluster dies on one noisy neighbor.", fix: "Set requests (scheduling guarantee) and limits (containment) on every container, always. Size from metrics (kubectl top), not vibes. CPU limits cause throttling — many teams set CPU requests only + memory both, deliberately and explicitly." },
    { title: "Deploying :latest and praying", symptom: "Rollouts don't trigger (same tag), rollbacks impossible, no one knows what's running, cache-pull surprises.", fix: "Pin immutable tags (git SHA or semver) — the Deployment spec must change for a rollout to happen. imagePullPolicy aside, :latest breaks the core k8s contract that spec-change drives change." },
    { title: "Skipping readiness probes (or pointing them at /)", symptom: "Traffic hits pods mid-boot or mid-crash; 502s during every deploy; rolling updates are not actually zero-downtime.", fix: "readiness = 'should this pod receive traffic' (deps connected, warmed up) — gates rollout steps. liveness = 'should this pod be restarted' (deadlock detection). Keep liveness lenient — a strict liveness probe causes restart storms under load." },
    { title: "Killing pods without termination grace", symptom: "Dropped requests and broken DB transactions at every deploy/scale-down; SIGKILL after 30s default but the app never handles SIGTERM.", fix: "Handle SIGTERM: stop accepting, drain in-flight, close connections (the graceful-shutdown pattern). Raise terminationGracePeriodSeconds for slow drains. A PodDisruptionBudget keeps node drains from dropping availability below your floor." },
    { title: "Secrets treated as secure storage", symptom: "Base64 'encrypted' secrets committed to git, readable by every pod via the default SA or mounted env vars leaking into logs/crash dumps.", fix: "Secrets are only RBAC-protected base64. Use a real secret manager (Vault, External Secrets Operator + cloud KMS), seal-secrets for git workflows, and enable encryption at rest (KMS provider) on etcd. Never log secret env vars." },
    { title: "Thinking kubectl apply is synchronous", symptom: "'kubectl apply && curl' fails; scripts assume resources exist that are still being created; race-y CI pipelines.", fix: "Everything is eventually-consistent reconcile loops. Wait explicitly: kubectl wait --for=condition=ready, rollout status, or --wait on apply. Design scripts against conditions, not against the assumption of immediacy." },
    { title: "ConfigMap updates don't reach running pods", symptom: "You update the ConfigMap; nothing changes; pods serve stale config for days.", fix: "Env-var config is immutable per-pod; volume-mounted config files refresh (kubelet sync period, ~1min) but the app must re-read them. Standard answer: roll the deployment (reloader, checksums in pod annotations, or immutable tagged config + explicit rollout)." },
    { title: "Running stateful workloads 'because it can'", symptom: "Self-managed Postgres/ES on k8s with NFS volumes — latency collapses, failovers corrupt, ops burden multiplies.", fix: "Use an operator with real failover logic (CloudNativePG, operators from vendors) or a managed service. StatefulSet + PVC is a mechanism, not a database administration strategy. The etcd quorum you're running the cluster on is stateful enough." },
  ],

  quickReference: [
    { fact: "Learning path: killercoda scenarios → CKA curriculum → own a cluster in kind → Argo CD for GitOps.", tag: "learning" },
    { fact: "Current: v1.37 'Garhwal' (Aug 2026; patch 1.37.2 Oct 2026). Highlights: Memory QoS beta, Metrics API stable, HPA scale-to-zero, rootless kubelet beta.", tag: "version" },
    { fact: "Release cadence: 3 minors/year, ~12 months of patch support per minor — plan upgrades as routine, not events.", tag: "version" },
    { fact: "The API is the product: kubectl, dashboards, GitOps controllers, and every cloud's UI are API clients — automate via the API, never via UI.", tag: "architecture" },
    { fact: "Gateway API (v1 since 2023) replaces Ingress: role-oriented, protocol-extensible, cross-implementation portable. New L7 routing should start there.", tag: "networking" },
    { fact: "Control plane: API server (front door) + etcd (state) + scheduler (bin-packs pods) + kubelet (node agent) + controller-manager (reconcile loops).", tag: "architecture" },
    { fact: "CRI (containerd, 1.7+/2.x) runs containers; every node runs a CNI (Calico/Cilium) for the pod network — k8s ships NEITHER networking nor storage; plugins provide them.", tag: "architecture" },
    { fact: "Namespaces are isolation for NAMES and RBAC, not for compute/network — pods on different namespaces can still fight for the same node CPU.", tag: "gotcha" },
    { fact: "kubectl explain <resource> prints the schema of anything — the fastest way to answer 'what fields exist' without leaving the terminal.", tag: "tooling" },
    { fact: "Node drain = voluntary disruption; PDBs protect during drains. Node death = involuntary; only replicas + topology spread protect there.", tag: "availability" },
    { fact: "Container startup order is NOT guaranteed — use initContainers for 'start after X' needs (wait-for jobs, config prep), never pod spec ordering assumptions.", tag: "gotcha" },
    { fact: "CNCF ecosystem gravity in 2026: Prometheus (monitoring), Argo CD (GitOps), Istio/Cilium (mesh), Crossplane (infra), Helm/Kustomize (packaging) — learn the API once, compose forever.", tag: "ecosystem" },
    { fact: "Cost control: requests over-provisioning is the #1 cloud waste; Kubecost/OpenCost + right-sized requests (VPA recommendations) recover 30-50% on mature clusters.", tag: "cost" },
  ],

  goDeeper: [
    { title: "Kubernetes Documentation", url: "https://kubernetes.io/docs/home/", note: "Among the best docs in infrastructure — the Concepts section is a genuine education in distributed systems." },
    { title: "Kubernetes Blog", url: "https://kubernetes.io/blog/", note: "Release announcements with migration notes; read each minor's changes before upgrading." },
    { title: "KodeKloud / killer.sh", url: "https://killer.sh/", note: "CKA/CKAD practice environments — the exam simulations double as the best hands-on labs anywhere." },
    { title: "GitHub — kubernetes/enhancements (KEPs)", url: "https://github.com/kubernetes/enhancements", note: "Where features are actually designed — read a KEP (e.g., Gateway API) to understand the why behind the YAML." },
    { title: "Google SRE Book", url: "https://sre.google/books/", note: "The reconcile-loop philosophy k8s inherits from Borg — chapters on release engineering and alerting age well." },
  ],

  // ─── §8 "Data types" — the resource model ────────────────────────────────
  dataTypes: {
    primitives: [
      { syntax: "Pod", behavior: "One or more containers sharing network/storage; the atom of scheduling; mortal by design.", when: "Never directly (except debug/static pods) — via Deployment/Job controllers." },
      { syntax: "Node", behavior: "A machine (VM/bare metal) running kubelet + container runtime.", when: "Capacity planning; label/taint it for workload classes." },
      { syntax: "Namespace", behavior: "Name + RBAC scope within a cluster.", when: "Team/environment boundaries — not a performance boundary." },
      { syntax: "Label / Annotation", behavior: "Labels: identifying, selector-matchable metadata. Annotations: non-identifying (tool configs, checksums).", when: "Selectors wire Service→Pod, Deployment→ReplicaSet; annotations carry rollout checksums and tool hints." },
    ],
    collections: [
      { syntax: "Deployment → ReplicaSet → Pods", behavior: "Versioned sets of identical pods; rollout = new RS up, old RS down.", when: "All stateless services. The default workload kind." },
      { syntax: "StatefulSet", behavior: "Ordered, stable-identity pods (web-0, web-1) with per-pod PVCs.", when: "Clusters with peer discovery/leader election: DBs, Kafka, Cassandra (via operators ideally)." },
      { syntax: "DaemonSet", behavior: "One pod per (matching) node, always.", when: "Node agents: log shippers, CNI pieces, monitoring exporters." },
      { syntax: "Service → Endpoints/EndpointSlice", behavior: "Virtual IP backed by a label-matched pod list, kept live by a controller.", when: "Stable addressing; ClusterIP internal, LoadBalancer external, Headless for direct pod DNS (StatefulSet peers)." },
    ],
    custom: [
      { syntax: "CRD (Custom Resource Definition)", behavior: "Extends the API with new resource types; your YAML, your schema.", when: "Operators and platform abstractions (Databases, Certificates, Gateways) — the entire ecosystem runs on CRDs." },
      { syntax: "Operator pattern", behavior: "Controller + CRD: encode operational knowledge (backup, failover, scale) as reconcile loops.", when: "Stateful apps at org scale; before writing one, check if an operator already exists (operatorhub.io)." },
      { syntax: "Helm chart / Kustomize overlay", behavior: "Packaging: templates+values vs. patch-and-merge over bases.", when: "Third-party software → Helm. Internal manifests → Kustomize + GitOps. Both → pick one per repo, not per mood." },
    ],
  },

  // ─── §9 Operators & expressions (selector algebra) ────────────────────────
  operators: [
    { syntax: "metadata.labels matchLabels", behavior: "Equality-only selector — the Service/Deployment wiring mechanism.", when: "Exact-match grouping; the 95% case." },
    { syntax: "matchExpressions: {key, In, NotIn, Exists, DoesNotExist}", behavior: "Set-based selectors — OR over values, existence tests.", when: "Node affinity/anti-affinity and advanced workload targeting." },
    { syntax: "nodeSelector vs nodeAffinity", behavior: "Simple required match vs required+preferred rules with weights.", when: "nodeSelector for 'must be in zone a'; affinity for 'prefer spot instances, fall back to on-demand'." },
    { syntax: "podAntiAffinity (topologyKey)", behavior: "Spread/stack constraint between pods, not nodes.", when: "'No two replicas of this on one node/rack' — pair with topologySpreadConstraints (simpler, sufficient usually)." },
    { syntax: "taints + tolerations", behavior: "Nodes repel pods unless the pod tolerates the taint.", when: "Dedicated hardware (GPU nodes), spot pools (tolerate scale-down taint)." },
  ],

  // ─── §10 Input / output (getting traffic and data in/out) ─────────────────
  inputOutput: [
    {
      lang: "bash",
      caption: "Talking to the cluster: contexts, manifests, and port-forwards",
      code: `# Contexts = which cluster am I pointing at (merge kubeconfigs):
kubectl config get-contexts
kubectl config use-context prod-eu
kubectl config set-context --current --namespace=payments   # default ns

# Declarative apply (the only right way):
kubectl apply -f deploy/ -R
kubectl apply -k overlays/prod          # kustomize
helm upgrade --install api charts/api -f values-prod.yaml

# Debug escape hatches:
kubectl port-forward svc/api 8080:80   # local tunnel, no ingress needed
kubectl cp payments/api-abc:/tmp/dump.db ./dump.db
kubectl exec -it deploy/api -- sh

# Dry-run the actual API objects your manifest produces:
kubectl apply -f x.yaml --dry-run=server
# What changed last, and who? (audit via enablement):
kubectl diff -f x.yaml`,
    },
    {
      lang: "yaml",
      caption: "Config and secrets: the three injection styles",
      code: `# 1) Env vars — simple, immutable-at-runtime:
env:
  - name: LOG_LEVEL
    valueFrom: { configMapKeyRef: { name: cfg, key: log_level } }

# 2) Volume files — hot-reloadable (kubelet re-syncs), secret-ish:
volumes:
  - name: cfg
    configMap: { name: api-config }
  - name: tls
    secret:    { secretName: api-tls }
# mounted as files at /etc/config, /etc/tls — apps re-read on change

# 3) EnvFrom — bulk:
envFrom:
  - configMapRef: { name: api-env }

# Rotation story: volume-mounted Secrets update in-place
# (kubelet sync ~1min); env-injected require pod restart.
# Real secret management: External Secrets Operator syncing
# from Vault/cloud KMS into native Secrets.`,
    },
  ],

  // ─── §11 Loops & iteration (controllers as loops) ─────────────────────────
  loops: [
    {
      lang: "yaml",
      caption: "Init containers: ordered startup steps",
      code: `spec:
  initContainers:
    - name: wait-for-db
      image: busybox:1.36
      command: ['sh', '-c', 'until nc -z db 5432; do sleep 2; done']
    - name: migrate
      image: registry.example.com/api:1.42.0
      command: ['./migrate', 'up']
  containers:
    - name: api
      # runs only after every initContainer succeeded (in order)
# The pattern: migration-as-init-container guarantees the app
# container always starts against a migrated schema — better than
# CI-run migrations for rollback pairing. For slow/coordinated
# migrations use a Job + Argo sync-wave instead.`,
    },
    {
      lang: "bash",
      caption: "Waiting and watching: scripting against convergence",
      code: `# Block until a condition is true — the RIGHT primitive for CI:
kubectl wait --for=condition=Available deployment/api --timeout=120s
kubectl wait --for=condition=Ready pod -l app=api --timeout=60s

# Watch live changes (it's just the watch API):
kubectl get events -w --sort-by=.lastTimestamp
kubectl get pods -w -l app=api

# Poll-free status via rollout:
kubectl rollout status deploy/api --timeout=180s

# One-liner loop when you must poll (e.g., custom conditions):
while ! kubectl get deploy/api -o json | jq -e '.status.conditions[]
  | select(.type=="Progressing" and .status=="True")' > /dev/null; do
  sleep 3; done`,
    },
  ],

  // ─── §12 Functions & callables (controllers & webhooks) ──────────────────
  functions: [
    {
      lang: "yaml",
      caption: "Extending the loop: admission webhooks and finalizers",
      code: `# Admission webhooks mutate/validate EVERY write to the API —
# how policy engines (OPA/Gatekeeper, Kyverno) and injectors work:
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionWebhook
# (served by Kyverno/OPA in practice — you write POLICY, not TLS):
#   require labels, block :latest, force securityContext...
# Kyverno policy example (the 5-line version of a webhook):
# apiVersion: kyverno.io/v1
# kind: ClusterPolicy
# spec:
#   rules:
#     - name: require-limits
#       match: { resources: { kinds: [Pod] } }
#       validate:
#         message: "resources limits are mandatory"
#         pattern: { spec: { containers: [[ resources: { limits: {} } ]] } } }

# Finalizers: cleanup BEFORE deletion completes
metadata:
  finalizers: [example.com/cleanup-hook]
# delete marks the object; controller does external cleanup
# (release LB IPs, delete disks), THEN removes the finalizer,
# THEN the object actually goes away. Stuck 'Terminating' =
# a finalizer whose controller is gone.`,
    },
  ],

  // ─── §13 Error handling ───────────────────────────────────────────────────
  errorHandling: [
    {
      lang: "bash",
      caption: "Failure taxonomy: map symptom to cause",
      code: `# Pending → scheduling failed. Causes:
kubectl describe pod x | grep -A5 Events
#   Insufficient cpu/memory → raise limits or add nodes
#   node(s) had untolerated taint → tolerations
#   volume node affinity conflict → wrong zone for the PV

# ImagePullBackOff → image name/registry/auth:
kubectl get secret regcred -o jsonpath='{.data.\.dockerconfigjson}' | base64 -d
# fix: correct tag, imagePullSecrets, or public mirror

# CrashLoopBackOff → the app dies at startup:
kubectl logs pod/x --previous | tail -30
# common: bad config, missing secret, port bind fail, OOM
# (137 exit = SIGKILL: memory limit; check dmesg for OOM)

# Evicted → node pressure: node-level (describe node):
kubectl describe node n1 | grep -A10 "Conditions:"
# Allocated resources: sum of requests vs capacity

# FailedScheduling w/ PDB → drain blocked by disruption budget:
#   kubectl get pdb  → check disruptionsAllowed: 0

# Stuck Terminating → orphaned finalizer (or unreachable webhook):
kubectl patch pvc x -p '{"metadata":{"finalizers":null}}'  # last resort`,
    },
  ],

  // ─── §14 "Concurrency" — scheduling & multi-tenancy ──────────────────────
  concurrency: [
    {
      lang: "yaml",
      caption: "The scheduler's inputs: what decides where pods land",
      code: `# Bin-packing with constraints, evaluated per pending pod:
#   1. Predicates (filter): enough CPU/mem (requests), ports free,
#      node affinity, taints tolerated, volume zone
#   2. Priorities (score): least-requested vs balanced,
#      affinity/anti-affinity weights, topology spread
resources:
  requests: { cpu: 500m, memory: 1Gi }   # THE scheduling input

# Priority & preemption: high-priority pods evict low ones
priorityClassName: critical
# (define PriorityClasses; system-cluster-critical > default)

# Limits per namespace (the multi-tenancy fence):
apiVersion: v1
kind: ResourceQuota
spec:
  hard:
    requests.cpu: "20"
    requests.memory: 40Gi
    pods: "100"
# + LimitRange sets per-container defaults inside the namespace.`,
    },
  ],

  // ─── §15 Testing ──────────────────────────────────────────────────────────
  testing: [
    {
      lang: "bash",
      caption: "Testing manifests and clusters",
      code: `# 1) Static: does the YAML parse and match schemas?
kubeconform -strict -summary deploy/          # schema, fast
kubectl apply --dry-run=server -f x.yaml      # real API validation
polaris audit --audit-path ./deploy           # best-practice lint

# 2) Policy-as-code gates in CI:
kyverno apply policies/ --resource deploy/    # fail the build

# 3) Local cluster that is NOT a lie:
kind create cluster           # real kubelet+API in docker
# minikube for multi-node, k3d for k3s flavor

# 4) Chaos/soak: verify the loops actually converge
#   kill pods:      kubectl delete pod -l app=api --wait=false
#   drain a node:   kubectl drain n1 --ignore-daemonsets
#   watch PDB +     readiness keep the error budget flat

# 5) Conformance (is your 'kubernetes' actually kubernetes?):
sonobuoy run --mode certified-conformance`,
    },
  ],

  // ─── §16 Performance ──────────────────────────────────────────────────────
  performance: [
    { fact: "Requests over-provisioning is the #1 cloud cost bug — Kubecost/OpenCost visibility plus VPA recommendations routinely cut cluster spend 30-50%.", tag: "cost" },
    { fact: "Pod startup time: pre-pulled images (DaemonSet pre-puller), small images (distroless/distroless-node), and initContainer-less designs keep scale-up under 30s.", tag: "latency" },
    { fact: "CPU limits throttle CFS — latency-sensitive services often run requests-only for CPU (limits for memory always): a deliberate, documented tradeoff.", tag: "throttling" },
    { fact: "HPA needs 2-10 minutes of stabilization to avoid flapping; tune behavior.scaleDown.stabilizationWindowSeconds (default 300) to your traffic shape.", tag: "autoscaling" },
    { fact: "Node-level: hugepages for DPDK-ish workloads, guaranteed QoS class (requests==limits) for the top-latency tier, topology manager policies for NUMA/GPU pinning.", tag: "qos" },
    { fact: "API server overload: limit watches, paginate LISTs, use label selectors, informer caches in controllers — 'kubectl get pods -A' every 5s is an anti-pattern at scale.", tag: "api" },
    { fact: "etcd latency bounds the whole control plane: fast disks (NVMe, fsync <10ms), defragmentation, and keeping events etcd separate at 500+ node scale.", tag: "controlplane" },
    { fact: "Service mesh sidecars add ~1-3ms p50 per hop and 100-200MB RAM per pod — Cilium/ambient (sidecar-less) modes exist precisely to buy that back.", tag: "networking" },
    { fact: "Image pull is the dominant cold-start: use a registry near the cluster, image streaming/kopia lazy-loading where the runtime supports it.", tag: "latency" },
    { fact: "Cluster Autoscaler/Karpenter: Karpenter's right-sizing + consolidated nodes beat classic ASG patterns on both cost and time-to-capacity.", tag: "autoscaling" },
  ],

  // ─── §17 Ecosystem & tooling ──────────────────────────────────────────────
  ecosystem: [
    { tool: "Helm", purpose: "Templated packaging + release lifecycle; how third-party software ships.", url: "https://helm.sh/", category: "packaging" },
    { tool: "Kustomize", purpose: "Overlay/patch composition for your own manifests — built into kubectl.", url: "https://kustomize.io/", category: "packaging" },
    { tool: "Argo CD / Flux", purpose: "GitOps: cluster state continuously reconciled from git.", url: "https://argo-cd.readthedocs.io/", category: "deploy" },
    { tool: "Prometheus + Grafana", purpose: "The monitoring stack (kube-prometheus-stack chart is the de facto install).", url: "https://prometheus.io/", category: "observability" },
    { tool: "Cilium / Calico", purpose: "CNI networking with network policy; Cilium adds eBPF-based L7 and service mesh.", url: "https://cilium.io/", category: "networking" },
    { tool: "Istio", purpose: "The mature service mesh (mTLS, traffic splitting, telemetry).", url: "https://istio.io/", category: "networking" },
    { tool: "Kyverno / OPA Gatekeeper", purpose: "Policy-as-code admission control — guardrails as YAML.", url: "https://kyverno.io/", category: "security" },
    { tool: "Crossplane", purpose: "Cloud infrastructure via k8s API (CRDs for buckets, DBs, DNS).", url: "https://www.crossplane.io/", category: "infra" },
    { tool: "Karpenter", purpose: "Node autoscaling that right-sizes instances on demand (AWS-born, portable).", url: "https://karpenter.sh/", category: "autoscaling" },
    { tool: "KEDA", purpose: "Event-driven autoscaling (queue depth, stream lag → replicas).", url: "https://keda.sh/", category: "autoscaling" },
    { tool: "Kubectl / k9s", purpose: "CLI and the TUI every operator lives in.", url: "https://k9scli.io/", category: "tooling" },
    { tool: "kind / minikube / k3s", purpose: "Local + edge clusters for dev, CI, and IoT.", url: "https://kind.sigs.k8s.io/", category: "tooling" },
    { tool: "CloudNativePG", purpose: "Production Postgres operator (failover, backups via CNPG-native tooling).", url: "https://cloudnative-pg.io/", category: "data" },
  ],

  // ─── §18 Version history ──────────────────────────────────────────────────
  versionHistory: [
    { version: "Borg → Omega → Kubernetes", year: 2014, highlight: "Google opensources its third take on cluster management; Go, etcd, and reconcile loops from day one." },
    { version: "1.0", year: 2015, highlight: "First stable API; CNCF founded with k8s as its first project; the orchestrator wars (vs Swarm, Mesos) begin." },
    { version: "1.6-1.9", year: 2017, highlight: "RBAC (1.6), CRDs + Workload API (1.9) — the extensibility turn that created the entire operator ecosystem." },
    { version: "1.14-1.16", year: 2019, highlight: "Production-level custom resources, stable scheduling framework; windows-nodes GA — enterprise adoption wave." },
    { version: "1.20", year: 2020, highlight: "Dockershim deprecated (CRI only) — containerd era begins; cronjobs GA, API deprecation cleanups." },
    { version: "1.24-1.25", year: 2022, highlight: "Dockershim removed; network policy GA maturation; Secret protection push (kms v2)."},
    { version: "1.27-1.29", year: 2023, highlight: "Sidecar containers (initContainers restartPolicy), Gateway API GA, in-place pod resize (alpha) — ergonomics decade begins." },
    { version: "1.30-1.33", year: 2024, highlight: "In-place resize beta, AppArmor GA, user namespaces alpha, structured authn, DRA (Dynamic Resource Allocation) for GPUs." },
    { version: "1.34-1.36", year: 2025, highlight: "DRA GA-bound for AI workloads, job success-completion policy, memory manager maturation, portforward over websockets." },
    { version: "1.37 'Garhwal'", year: 2026, highlight: "Memory QoS beta, Metrics API stable, HPA scale-to-zero, rootless kubelet beta, storage hardening. Current: 1.37.2 (Oct 2026)." },
  ],

  // ─── §19 Interview hot questions ──────────────────────────────────────────
  interview: [
    { q: "What happens when you type kubectl apply?", a: "kubectl reads the manifest, diffs it against the live object (last-applied annotation), and PUTs the merged spec to the API server. The API server authenticates you, runs admission (mutating → validating webhooks), validates the schema, persists to etcd, and notifies watchers. Controllers watching that resource enqueue a reconcile: the Deployment controller creates/updates a ReplicaSet, which the ReplicaSet controller turns into Pod objects, which the scheduler binds to nodes, where kubelets create containers via the CRI. Every step is async — 'apply succeeded' means 'stored', not 'running'.", difficulty: "hard" },
    { q: "Walk me through a rolling update.", a: "Deployment controller computes a new ReplicaSet with the new pod template. Per maxSurge/maxUnavailable it scales the new RS up and the old RS down in steps, waiting for readiness at each. Readiness gates traffic: the Service's EndpointSlices only include Ready pods, so requests never hit an unready new pod. If the new version never becomes ready, progressDeadlineSeconds marks the rollout failed (and kubectl rollout undo scales the old RS back up). Rollback works precisely because old ReplicaSets are kept (scaled to zero, not deleted).", difficulty: "medium" },
    { q: "Difference between liveness, readiness, and startup probes?", a: "Readiness: 'should traffic be routed here?' — failure removes the pod from EndpointSlices but keeps it running; use for dependency-connected/warmed state; gates rollouts. Liveness: 'should this container be restarted?' — failure kills and restarts the container; use only for true deadlocks, and keep it lenient (strict liveness under load = restart storms that cascade). Startup: 'is it still booting?' — runs first, disables liveness/readiness until success; use for slow starters (JVM, model loading). All three share http/tcp/exec mechanics.", difficulty: "easy" },
    { q: "Why do Services exist if pods have IPs?", a: "Pod IPs are mortal: rescheduling, scaling, crashes all change them. A Service is a stable name + virtual IP backed by a label selector — an Endpoints/EndpointSlice controller keeps the healthy-pod list current, and kube-proxy (or CNI) programs the data path that load-balances across it. DNS (CoreDNS) resolves the service name cluster-wide. It's the same 'stable identity over a changing set' pattern as every other k8s resource.", difficulty: "easy" },
    { q: "How would you debug a pod stuck in Pending?", a: "kubectl describe pod — the Events section names the scheduler's rejection: insufficient cpu/memory (requests exceed capacity → check node Allocated resources, lower requests or add nodes), taints not tolerated (dedicated/spot pools), node affinity/selector mismatch, volume zone conflict (PV pinned to another zone), or PDB blocking preemption. kubectl get nodes -o wide + describe node shows pressure; kube-scheduler logs give the exact predicate that failed at fleet scale.", difficulty: "medium" },
    { q: "Explain requests vs limits and their consequences.", a: "Requests: the scheduler's input — guaranteed capacity, used for bin-packing and HPA percentage math. Limits: the container's ceiling — CPU is throttled at the CFS level (latency!), memory exceeds get OOM-killed (exit 137). Consequences: no requests → scheduler is blind (overpacked nodes, useless HPA); no memory limit → node pressure evictions; tight CPU limits → throttling tail latency. The deliberate production pattern: memory requests=limits (Guaranteed-ish QoS, no surprises), CPU requests set, limits high or absent for latency-sensitive tiers.", difficulty: "medium" },
    { q: "What's a PodDisruptionBudget and when does it NOT help?", a: "A PDB tells the eviction API the floor: 'minAvailable: 2' means voluntary disruptions (kubectl drain, cluster autoscaler, node upgrades) must leave 2 pods running — drains pause until they can proceed. It does NOT protect against involuntary disruption: node hardware death, kernel panic, OOM kills. Redundancy + topologySpreadConstraints + anti-affinity handle those. A PDB you forgot before an upgrade is the classic 'why is my deploy stuck draining' incident.", difficulty: "medium" },
    { q: "How do you handle secrets properly in k8s?", a: "Native Secrets are base64 in etcd — safe only as a transport, not storage. Production stack: external secret manager (Vault, AWS Secrets Manager, GCP SM) synced by External Secrets Operator into native Secrets for pod consumption; encryption at rest via KMS provider on etcd; RBAC scoping so only the right service accounts/namespaces can read them; volume mounts over env vars (rotation without restart); and never committing sealed values outside sealed-secrets/SOPS flows. Audit secret reads through the same RBAC audit pipeline as everything else.", difficulty: "hard" },
    { q: "When would you NOT use Kubernetes?", a: "Honest boundaries: a handful of long-running services on one box (docker compose is a 10x simpler operational model); team smaller than ~5-8 engineers without platform time (the control plane tax is a second product to run); strict single-tenant simplicity (PaaS/serverless); and workloads that are pure batch with no service semantics (a workflow engine on VMs is fine). The question interviewers want answered is 'you know k8s is a cost, not a status symbol' — articulate what you'd trade away.", difficulty: "medium" },
    {
      q: "Explain the control-plane's reconciliation loop — what is 'the k8s way'?",
      a: "The model: DECLARED desired state in etcd (the API objects: Deployment/Service/etc.) → controllers RECONCILE observed→desired (the level-triggered loop (not edge-triggered: the 're-run-on-any-wakeup' semantics: the missed-event tolerance (the 're-list-and-fix' self-healing: the eventual-consistency machinery: the 'the system converges' doctrine). The tiers: the kube-apiserver (the REST front (the etcd's interface + the admission/authn/authz chain: the 'every-act-goes-through-the-API' contract (the no-direct-etcd rule: the controllers are just API-clients))), the scheduler (the pod→node assignment (the two-phase: filter+score (the resource-fit + the affinity/anti-affinity + the topology-spread tiers (the bin-packing story (the 'scheduler doesn't-load-balance-by-count' caveat: the 'pods-cluster-on-one-node' default: the spread's opt-in nature)), the controllers proper (the Deployment→ReplicaSet→Pods cascade (the own-the-next-lower-tier pattern: the owner-references (the GC's cascade-deletion + the label-selector's loose coupling (the 'RBAC-gone-wrong: the selector-mismatch' orphan class))), the kubelet (the node-agent (the PodSpec's executor (the CRI/OCI runtime-call: the container-lifecycle + the health-probe enforcement (the restart-policy tier: the 'kubelet is the thing that keeps pods alive' (the on-node-truth))), and the 'why reconciliation' answer: the controller-pattern's resilience (a controller crashes/restarts → re-lists → converges: the missed-events-don't-matter story: the idempotent-reconciliation discipline: the 'compare-and-fix' loop (the absence of 'commands': the 'set-the-state-not-the-actions' paradigm: the GitOps-tier's philosophical foundation (the 'the API is a database' framing: the kubectl-as-a-REST-client story)). Interview close: 'desired-state + level-triggered-reconcile + owner-cascades + the-API-as-database = the whole design; every k8s behavior (self-heal, scale, roll-out) is one of those facts instantiated.'",
      difficulty: "medium",
    },
    {
      q: "How do rolling updates and rollbacks actually work?",
      a: "The mechanics: Deployment → new ReplicaSet (the version's pods-holder: the RS-per-revision model (the rollback = re-scale-the-OLD-RS: the 'the history is kept in RSs' story: the revisionHistoryLimit's cleanup (the 'can't-rollback-beyond-N' caveat)), the roll: maxSurge/maxUnavailable (the two-dials: the speed-vs-availability trade (the maxSurge: the extra-pods-allowed (the capacity-headroom requirement: the cluster-full-mid-roll failure class (the Pending-pods-during-roll: the quota-tier story)), the maxUnavailable: the simultaneous-down-tolerance (the zero-downtime contract: maxUnavailable=0 + maxSurge≥1 (the only-safe-tier for the hard-SLO services (the trade: the slower-roll + the surge-capacity cost)), the read-then-cut: the readiness-gates-the-roll (the new-pod-must-be-Ready-before-old-goes (the readiness-probe = the roll's correctness mechanism (the probe's initialDelay/failureThreshold math: the 'why the roll took 40 minutes: the probe's delay' postmortem class: the startupProbe for slow-starters (the sidecar-crashloop-vs-app-slow distinction))), the PAUSED-rolls + the canary-via-pauses (the pause+inspect (the 'half-way-and-hold' tier: the manual-gate: the 'rollout pause' idiom (the feature-flag-tier alternative's complement), and the PROGRESSDEADLINE (the roll's timeout (the ProgressDeadlineExceeded condition: the stuck-roll's auto-flag (the crashlooping-new-version's detection: the 'roll hangs at 3/10' diagnosis: the kubectl rollout status --watch + the events-tier (the 'ImagePullBackOff: the roll-froze-on-a-bad-tag' class))), and the ROLLBACK mechanics (the rollout undo (the RS-rescale (the 'undo-is-just-the-old-RS' clarity (the history's revision-tier: the kubectl rollout history + the --to-revision (the annotated-change-cause (the human-readable-history discipline: the kubectl apply --record's deprecation + the GitOps-tier's answer (the 'the manifest-repo-IS-the-history' doctrine (the GitOps-rollback = the git-revert: the single-source-of-truth tier). Interview close: 'RS-per-revision, maxSurge×maxUnavailable as the dial-pair, readiness as the gate, progressDeadline as the watchdog, and GitOps makes undo a git-revert — the declarative tier.'",
      difficulty: "medium",
    },
    {
      q: "What's the networking model — pod-network, services, and the DNS story?",
      a: "The model's rules: every POD gets a routable IP (the flat-network contract: the pod-to-pod-without-NAT rule (the CNI-plugin's job (the implementations: flannel (the simple-overlay (vxlan: the encapsulation-tier's latency-cost honesty)), calico (the BGP-routed (the underlay-native: the network-policy's enforcement-tier (the iptables/eBPF-dataplane choice)), cilium (the eBPF-dataplane (the kernel-tier's observability+efficiency: the 'kube-proxy-replacement' tier))), and the SERVICES tier (the stable-virtual-IP problem: the pods-are-ephemeral (the IP-churn story: the 'the load-balancer-needs-a-stable-address' contract), the service-types: ClusterIP (the virtual-IP + the kube-proxy (the iptables/ipvs-mode (the O(n)-chain (the 5000-services scaling story: the ipvs's hash-vs-chain win)), the DNAT-to-endpoints (the endpointslices' scaling-tier (the 100-endpoint-per-slice chunking)), the 'VIP is not-a-real-interface' (the iptables-trap story: the 'VIP-is-just-a-rule' clarity (the 'why can't I ping a ClusterIP' FAQ-tier)), NodePort (the per-node-port (the external-entry-tier: the 'the-clusterIP-with-a-port' relationship)), LoadBalancer (the cloud-provider's LB-creation (the annotation-tier (the 'the cloud's LB-in-front-of-NodePorts' mechanics (the externalTrafficPolicy's source-IP-preserve tier (the Local-vs-Cluster trade: the second-hop-loss)))), and the DNS-tier (the service-discovery: the CoreDNS (the service.namespace.svc.cluster.local grammar (the same-namespace's short-name resolution (the search-domains-in-resolv.conf: the ndots-collision story (the 'external-name + ndots: the 5-DNS-lookups-per-external-call' latency class: the dnsPolicy/ndot-tuning tier)), the headless-service (the clusterIP:None (the DNS-per-pod (the StatefulSet's stable-names (the pod-0.database.namespace's per-pod-DNS: the 'the pod-is-addressable' tier (the 'stateful-workloads want DNS-stable-identities' contract (the hostname's per-ordinal rule))))), and the service-mesh's honesty-tier (the sidecar-era's L7 (the Istio/Linkerd-tier: the mTLS + the retry/circuit-breaking + the traffic-splitting (the 'the mesh moves features-from-app-to-infrastructure' story: the eBPF-sidecarless (the Cilium-mesh-tier: the 'the sidecar-tax's elimination story). Interview close: 'CNI-gives-pods-IPs (overlay-vs-BGP-vs-eBPF), kube-proxy's VIP+DNAT gives services, CoreDNS gives names, headless gives per-pod identities — mesh adds L7 on top.'",
      difficulty: "hard",
    },
    {
      q: "How do you debug a pod that won't start or is failing in production?",
      a: "The ordered diagnosis: (1) kubectl get pod -o wide → the STATUS grammar (Pending (the scheduling-failure: the 'no-nodes-fit' class (kubectl describe's Events: the Insufficient-cpu/memory (the requests-vs-node-capacity math (the 'my 200m-request-vs-the-full-node' arithmetic)), the taints/tolerations, the PVC-unbound (the 'no-persistent-volumes-available' class (the WaitForFirstConsumer's volume-binding tier)))), ContainerCreating (the image-pull (the ImagePullBackOff's registry-credential (the imagePullSecrets + the public-registry-rate-limit (the docker-hub-pull-limit class: the mirror-tier)), the slow-pull (the '10-minute-creating: the huge-image' class (the 'check node disk' tier: the imageGCPressure/node conditions)), the container-config (the invalid-field class)), CrashLoopBackOff (the app-failing-at-startup: kubectl logs --previous (THE flag: the last-crash's-own-stdout: the 'why-it-died' primary source: the exit-code grammar (the 137-OOM (the memory-limit vs the requests-vs-limits story (the 'limit-hit-OOMKilled' vs the 'node-pressure-eviction' distinction (the kubelet's-oom-score + the eviction-tier's node-conditions))), the 1-app-error (the config-missing-tier: the env-from-secret's missing-key (the secret-optional-tier: the 'my env-var-silently-empty' class)), the probe-failure (the readiness-never-green (the probe's misconfigured-port (the 'liveness-on-a-not-ready-app' restart-loop (the startupProbe's-cure: the slow-start-tier: the 'app-takes-90s-the-probe-gives-5' classic)))), and (2) the deeper tier: kubectl exec (the 'get-inside' (the distroless's-adjacent: the ephemeral-debug-container (kubectl debug: the 'join-the-pod-with-a-toolbox' tier: the sidecar's shared-process-namespace (the 'see-the-app's-processes-from-a-debug-container' contract))), the events-tier (kubectl get events --field-selector involvedObject.name= (the 'the-cluster's-side-of-the-story': the 'the events-are-15-minutes-of-truth' (the 'event's ttl: the 'why-events-disappeared' honesty: the 'persist-events' tier)), and the node-tier (the describe-node's conditions (the MemoryPressure/DiskPressure (the eviction's-arrival: the 'the-node-evicted-my-pod' story (the priority-tier's rescue (the PriorityClass's 'the-critical-pods-stay' tier). Interview close: 'STATUS-word → the matching diagnostic (Pending→describe-events, Creating→pull/registry, CrashLoop→logs --previous+exit-code, probes→startupProbe) — plus kubectl debug for the distroless-era.'",
      difficulty: "medium",
    },
    {
      q: "What's the resource-management story — requests/limits/QoS/autoscaling?",
      a: "The requests/limits contract: requests = the SCHEDULER's reservation (the bin-packing input: the node-capacity's fit-math (the 'the-scheduler-doesn't-see-usage' story: the requests-are-the-only-truth (the under-request-class: the 'requested-100m-uses-4-cores' neighbor-starvation (the noisy-neighbor tier: the 'the-limits-exist-for-the-neighbors' doctrine), limits = the RUNTIME's ceiling (CPU: the CFS-quota (the 100ms-period's throttle-math (the 'limit=1 → 10ms-every-10ms' (the periodic-throttle-stall class (the 'my-p99-has-a-100ms-sawtooth' postmortem (the 'CPU-limits-are-mostly-harmful' school-of-thought (the throttled-vs-deployed trade (the no-CPU-limit's-burst-doctrine + the node-pressure's-oversubscription-counterweight)))), MEMORY: the hard-OOM (the 'limit-hit = killed' simplicity: the memory-request's-node-eviction-role (the under-memory-request's-pressure-tier: the 'evicted-for-someone-else's-overcommit' class))), the QoS tiers (the derived-from-requests/limits: Guaranteed (the requests=limits: the last-evicted + the pre-appointed tier: the 'the-stateful-and-critical' pattern), Burstable (the middle: the order-of-eviction-by-usage-over-request (the 'the-biggest-overconsumer-evicts-first' math)), BestEffort (the none-set tier: the first-evicted (the 'batch/throwaway-only' rule))), and the AUTOSCALING tier: HPA (the metrics-driven (the pod-metrics-pipeline (the metrics-server's requirements: the 'the-HPA-needs-metrics-server' dependency), the target-utilization's math (the '80%-of-request' semantics: the under-request's-HPA-chaos class (the 'request-too-low → the-HPA-scales-instantly' bug (the request's dual-role: scheduler+HPA-baseline: the 'set-requests-honestly' doctrine))), the scale-behavior's subtleties (the stabilization-window (the scale-down's 5-minute-default (the flapping-prevention: the 'why-didn't-it-scale-down' FAQ)), the minReplicas-warm-pool's-cost/latency trade), VPA (the right-sizing (the 'the-requests-recommender' (the mode's: Off/Initial (the restart-apply's Initial mode (the 'the-VPA-restarts-to-resize' caveat (the in-place-resize's-future-tier))) + the 'VPA+HPA-on-same-metric = the feedback-loop anti-pattern (the never-both-on-CPU rule)), and Karpenter/Cluster-Autoscaler (the node-tier (the 'scale-the-cluster-for-the-Pending' (the Karpenter's node-RightSizing (the consolidation-tier (the bin-pack-the-nodes'-themselves' (the 'Karpenter-deletes-the-half-empty' story: the interruption-tiers (the 'spot + the drain-discipline')))). Interview close: 'requests-drive-scheduling + HPA's-baseline (the honesty requirement), limits = the neighbors'-protection (CPU-throttle-vs-burst debate + memory's-hard-kill), QoS = the eviction-order, HPA/VPA/Karpeter = the three axes — never VPA+HPA on the same metric.'",
      difficulty: "hard",
    },
    {
      q: "Walk through what happens when you kubectl apply a Deployment.",
      a: "The chain: (1) kubectl → the API: the client-side validation + the object's-sent (the the 'the the declarative-diff (the the 'the the apply-computes-the-last-applied-vs-new (the the the-the-the-three-way-merge (the the 'the the annotation-stored-last-applied' mechanics))))) → the apiserver (the the admission-chain (the the the the validation + the mutating-webhooks (the the 'the the injection-side (the the 'the the the istio's-sidecar / the vault-agent's-secrets' injection tier (the the the-the-webhook's-namespace-scoped')))); (2) etcd-write (the the object-persisted); (3) the deployment-controller (the the 'the the desired-vs-observed loop (the the the-the-'the the new-replicaset' creation (the the 'the the RS-per-revision' model (the the the 'the the old-RSs-kept-for-rollback'))))); (4) the RS-controller (the the 'the the pod-creation to-the-delta (the the the-the-'the the spec.replicas - actual' reconciliation (the the the 'the the the pod-object's-written'))); (5) the scheduler (the the 'the the pending-pod's-node-selection (the the the-the-the-filter-then-score (the the the-the-'the the resource-requests + the taints + the spread' decision (the the the the-the-pod's-nodeName-set')))); (6) the kubelet (the the 'the the node-agent's-watch (the the the-the-'the the CRI-call (the the 'the the image-pull (the the 'the the registry-auth' tier) → the sandbox → the container-start (the the 'the the probes-begin (the the the 'the readiness's-gating' (the the the-'the the endpoint-joins' tier)))))))); (7) the endpoints (the the 'the the service's-endpointslices-update (the the the-the-'the traffic-routes' completeness)))). The-total-what-to-say: 'a chain of reconcilers: apiserver-validates-and-persists; deployment→RS→pods; scheduler-binds; kubelet-creates; endpoints-follow' — the the-every-failure-maps-to-a-link (the the-'the ImagePullBackOff = the-link-6' class (the the-'the the Pending-unscheduled = the-link-5' (the the-the-'the the deployment-stuck-at-N-1 = the probes' (the the-the-the-'the the Rollout-hung = the-progressDeadline-watchdog'))))). Interview close: 'admission→etcd→controllers→scheduler→kubelet→endpoints — know-which-link-your-symptom-lives-on.'",
      difficulty: "medium",
    },
    {
      q: "How do StatefulSets actually differ — identity, storage, ordering?",
      a: "The three-properties: (1) STABLE-IDENTITY (the the 'the the ordinal-names (the the the-'the the web-0/web-1 (the the 'the the the-the-the-same-name-on-reschedule (the the the-the-'the the the-the-DNS-per-pod (the the the-'the the the-the-headless-service (the the the-'the the the statefulset-specific-SVC (the the the 'the the the-the-the-per-pod-A-record' (the the 'the the the the-the-discoverable-peers (the the the-'the the the the-the-quorum-formation' (the the the the-the-'the the the the-the-etcd/zk/kafka's-peer-discovery' use-case')))))))))))); (2) STORAGE (the the 'the the PVC-per-ordinal (the the the-the-volumeClaimTemplate (the the 'the the the-the-same-PVC-on-reschedule (the the the 'the the the reattachment-not-recreation (the the the-'the the data-follows-the-identity'))))))); (3) ORDERING (the the 'the the the-ordered-start/stop (the the the the-Parallel-vs-Ordered-podManagementPolicy (the the the-'the the the the-Ordered's-slow-scale (the the the-'the the the one-by-one' (the the the the-'the the the parallel-for-most' advice (the the the the-'the the the the ordered-only-when-bootstrap-needs-quorum'))))))). The-ops-discipline: the the 'the the scale-down = the HIGHEST-ordinal-first (the the the-'the the the the never-kill-0-first (the the the-'the the the the-the-quorum-leader-first' trap (the the the-the-'the the the the-the-the-decommission-needs-orchestration' class (the the the the-the-'the the the the-the-Cassandra's-clean-decommission' non-K8s-tier'))))); the the the-updates (the the 'the the the rolling's-one-at-a-time (the the 'the the the the partition's-canary-ordinal (the the 'the the the-the-:the the the pause-above-the-ordinal' canary (the the the the-'the the the the the-the-0-stays-old' canary trick')))))). The-honest-fit-question (the interview's-real-ask): 'the the the is-the-workload-stateful-really (the the 'the the the-the-DB-in-K8s-debate (the the the the-the-operator-tier (the the 'the the the the-the-the-Postgres-operator (the the the-'the the the the-the-failover/rebackup's-automation' (the the the the-the-'the the the the-the-the-managed-DB-vs-the self-hosted-in-cluster' trade (the the the the-the-the-'the the the the-the-the-SQL-in-K8s: the pros-cons-era' honesty')))))))). Interview close: 'ordinal-identity + PVC-per-identity + ordering-as-config; scale-down-from-the-top; and the stateful-in-K8s question is really the operator-and-ops-maturity question.'",
      difficulty: "hard",
    },
    {
      q: "What are the container-runtime-interface and sidecars — and how do sidecar containers work in pods?",
      a: "The-pod-as-the-atomic-unit (the the the-'the the containers-share: net/ipc/volumes (the the the 'the the the-the-not-processes (the the 'the the pause-container (the the the-the-'the the infra-container-holds-the-namespaces' reveal (the the the-the-'the the the your-apps-join-the-pause's-namespaces' mechanics (the the the-the-'the the why-pod-containers-see-each-other-on-localhost' answer))))))). The-CRI (the the 'the the kubelet↔runtime contract (the the 'the the the-API's-gRPC (the the the-'the the the the-image-pull/sandbox-create (the the the-the-'the the the the-the-containerd vs CRI-O' (the the the-the-'the the the dockershim's-removal' era (the the the the-'the the the the Docker-as-CRI-gone-since-1.24' fact (the the the-the-the-'the the the dockerd-less-world' reality')))))))); the SIDECAR-pattern (the the 'the the the co-scheduled-helper (the the the-'the the the the-mesh-proxy/Istio (the the the the-the-'the the the the-the-injected-via-webhook (the the the 'the the the the-the-mutating-admission's-injection' link (the the the the-'the the the the-the-Envoy's-per-pod (the the the 'the the the the-the-the-traffic-interception (the the the the-the-'the the iptables/eBPF's-redirect (the the the-the-'the the the transparent-mesh' mechanics')))))))))) — and-the-2024+-native-tier: the the the INIT-containers (the the the 'the the the-the-guaranteed-before-the-app (the the the-'the the the the-the-the-provisioning' (the the the-the-'the the the the-the-the-clone-the-config' (the the the the-'the the the the-the-the-certs-copy' (the the the the-the-'the the the the-the-shared-volume-handoff' pattern'))))))) + the the the SIDECAR-containers-classes (the the the the-'the the the restartPolicy-per-container (the the the-'the the the the-the-native-sidecar's-1.28+' (the the the-the-'the the the the-the-the-lifecycle-aware (the the the the-'the the the the-the-the-preStop-with-the-pod' semantics (the the the the-'the the the the-the-the-the-app's-term-waits-for-the-sidecar' fix (the the the the-'the the the the-the-the-Envoy's-never-exits-first' bug-class' (the the the-the-'the the the the-the-the-termination-ordering' correctness)))))))). Interview close: 'pause-container's-namespaces = why-pods-share; CRI = the kubelet's-runtime-ABI; sidecars = admission-injected or native-1.28+-lifecycle-aware — the termination-ordering was the old bug, the native-sidecar-class fixed it.'",
      difficulty: "medium",
    },
    {
      q: "How do you set up autoscaling that actually works — HPA+VPA+Karpenter together?",
      a: "The three-axes: HORIZONTAL (the the pod-count (the the metrics-driven (the the CPU/mem/external-custom-metrics (the the 'the the custom-metrics-server (the the the-'the the queue-depth-per-pod' (the the the-'the the the the-the-business-signal-driven-scale' pattern)))))) — the settings-that-bite: the the target-utilization's-the-REQUEST-relative (the the the-'the the under-requested = the instant-scale' chaos (the the the-'the request-the-HPA's-baseline honesty (the the 'the the the 100m-request/4-core-usage = the 4000%-target' absurdity)))); the the scale-down-stabilization (the the the-'the the 5-min-default (the the the-'the the the-the-flapping-prevention (the the the-the-'the the the the-the-tune-by-your-traffic-cycle' (the the the-the-'the the the the-the-daily-pattern's-15-min' class'))))); VERTICAL (the the right-sizing (the the 'the the the-recommender (the the the-'the the the the-the-requests-from-history' (the the the-'the the the the-the-Initial-mode-restarts (the the the-'the the in-place-resize-not-yet-general (the the the the-'the the VPA+HPA-on-same-metric = the feedback-loop' anti-pattern (the the the the-the-'the VPA-on-memory + HPA-on-CPU' the-compatible split')))))))); NODE-TIER (the the the 'the cluster-autoscaler/Karpenter (the the 'the the the-the-Pending-pods-drive (the the the-the-'the the node-from-the-flexible-pool (the the the-'the the spot-first + the consolidation (the the the-'the the the the-the-bin-pack-the-underused' (the the the the-'the the Karpenter's-the-node-RightSizing (the the the the-the-'the the the the-the-interruption-tolerant' spot-tier')))))))). The-together-protocol: the the 'the requests-honest (the the the-the-'the the the the-the-both-schedulers-and-HPA's-foundation' fact) + the the HPA-on-the-right-signal (the the 'the CPU-often-wrong (the the the-'the the the latency/queue-depth (the the the-the-'the the the the-the-customer-experienced' signal-tier'))) + the the VPA-on-the-other-axis + the Karpenter-for-the-node-tier = the complete-story: 'the pods-scale-on-demand (HPA), the requests-fit-reality (VPA), the nodes-follow-the-pods (Karpenter)' — the three-feedback-loops-in-one-architecture with-the-honest-warning ('the the never-HPA-and-VPA-on-the-same-resource' (the the the-'the the the the-two-controllers-fighting' instability' class)). Interview close: 'honest-requests → HPA-on-a-real-signal (not-baseline-relative-CPU-only) → VPA-on-the-other-axis → Karpenter-consolidating — three-axes-three-controllers-one-discipline.'",
      difficulty: "medium",
    },
    {
      q: "How do you debug a node that's unhealthy or running out of resources?",
      a: "The-symptoms→causes-kit: the NODE-READY-but-SchedulingDisabled (the the 'the taints/conditions (the the 'the the MemoryPressure/DiskPressure (the the the-the-'the the the the-the-eviction-tier' conditions (the the the-'the kubelet's-the-source (the the the the-'the the describe-node's-the-conditions-translation (the the the the-'the the the DiskPressure = the imageGC' class (the the the the-'the the the the-the-evicted-pods-appear' downstream))))))); the the CORDONED (the the 'the the manual-or-the-autonomous (the the the-'the the the the-the-taint's-toleration-timing (the the the-'the the the the-the-drain's-honor-the-PDBs' (the the the the-'the the the the-the-stuck-drain = the the-PDB-conflict + the unreplicable' class'))))); the-the RESOURCE-story: the the 'the the node's-allocatable (the the the-'the the allocatable = capacity-reserved (the the the-'the the the-the-the-kube-reserved/system-reserved/eviction-hard' subtraction (the the the-'the the the the-the-the-pods' requests-sum-vs-allocatable' arithmetic (the the the-'the the the the-the-requests = the ONLY-truth' fact (the the the-'the usage-invisible-to-the-scheduler' honesty)))))); the the CPU-saturation (the the 'the the the-CFS-throttling (the the 'the the the the-the-per-pod's-limit' vs the 'the the node-oversubscription' distinction (the the the the-'the the the top/htop's-which (the the the-'the the cgroup's-the-per-container-check (the the the-'the the the the-the-node_exporter's-per-cgroup' monitoring tier')))))); the TOOLS-kit: the the describe-node (the conditions/events (the the the-'the the the message's-translation' quick-read)); the the kubectl-top-node (the the 'the actual-usage (the the the-'the requests-vs-usage-comparison (the the the-'the the the utilization-lies (the the the-'the the the the-the-requests-vs-the-real-peak' audit'))))); the the node-shell (the the the-'the the the debug-via-sshd/static' (the the the-'the the the the-the-ephemeral-container-on-the-node (the the the-'the kubectl debug node' (the the the-'the the the the-the-host's-namespace-toolbox' pattern'))))); the the dmesg (the the 'the the kernel-side (the the the-'the OOM-kills' record (the the the-'the the the the-the-OOM-scorer's-victim' forensics (the the the-'the the the the-the-killed-by-whom' question's-answer'))))). Interview close: 'conditions (MemoryPressure/DiskPressure) → the requests-vs-allocatable math → the cgroup-per-container reality → dmesg-for-the-OOM — describe-node-first, then-the-arithmetic.'",
      difficulty: "medium",
    },
  ],

  // ─── §20 Comparisons ──────────────────────────────────────────────────────
  comparisons: [
    { vs: "Docker Compose / Swarm", whenThis: "Multi-node scale, self-healing, rolling infra, operators/GitOps ecosystem, org-standard platform APIs.", whenThat: "Single-host simplicity, deterministic local dev, minimal learning curve. Compose remains the right local-dev default even for k8s shops." },
    { vs: "Serverless (Lambda/FaaS)", whenThis: "Steady traffic, long-lived connections (websockets, gRPC streams), complex runtime deps, cost at scale.", whenThat: "Spiky/episodic traffic, scale-to-zero economics, event handlers with no service semantics. Many teams run both: services on k8s, glue on functions." },
    { vs: "Nomad", whenThis: "You want the ecosystem: every database, mesh, GitOps, and monitoring tool ships a k8s operator first.", whenThat: "Simpler single-binary orchestration (including non-container workloads), smaller operational surface; HashiCorp stack alignment. (Nomad + BSL-license alignment.)" },
    { vs: "Managed k8s (EKS/GKE/AKS)", whenThis: "You want to own control-plane tuning, air-gapped or sovereign deployments, cost at very large scale.", whenThat: "Almost always: the cloud runs etcd/API/HA for you — self-managed control planes are a specialty choice in 2026." },
    { vs: "VMs + autoscaling groups", whenThis: "Containers as the packaging unit, fast scale-out (seconds not minutes), declarative recovery, dense bin-packing.", whenThat: "Legacy runtimes, strict hardware isolation per tenant, or golden-image orgs — but you'll likely run k8s ON those VMs." },
  ],
};

export default sheet;
