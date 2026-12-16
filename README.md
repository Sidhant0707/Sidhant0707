<a href="https://sidcore.in"><img src="assets/hero.svg" width="100%" alt="Sidhant Kumar: full-stack developer and CS & Data Science undergraduate. I build software that runs on graphs: dependency graphs in CodeAutopsy, road networks in FleetSync, foreign-key graphs in MockMorph and prompt diffs in 0xtrace." /></a>

<p align="center">
  <a href="https://sidcore.in"><img src="assets/links/portfolio.svg" height="44" alt="Portfolio: sidcore.in" /></a>
  <a href="https://www.linkedin.com/in/sidhant07"><img src="assets/links/linkedin.svg" height="44" alt="LinkedIn" /></a>
  <a href="mailto:sidhantkumar0707@gmail.com"><img src="assets/links/email.svg" height="44" alt="Email" /></a>
  <a href="https://leetcode.com/u/Sidhant_07/"><img src="assets/links/leetcode.svg" height="44" alt="LeetCode" /></a>
</p>

I'm a Computer Science & Data Science undergraduate at **GL Bajaj Institute of Technology and Management**, Greater Noida, and a full-stack developer. Most of what I build has a graph at its core: import graphs in **CodeAutopsy**, road networks in **FleetSync**, foreign-key dependencies in **MockMorph**. I like solving the hard part with a plain, testable algorithm first, and adding an LLM only where it explains something better than code can.

<p align="center"><sub><a href="#featured-work">Featured work</a> · <a href="#more-i-have-built">More</a> · <a href="#toolkit">Toolkit</a> · <a href="#activity">Activity</a> · <a href="#now">Now</a></sub></p>

<img src="assets/divider.svg" width="100%" alt="" />

## Featured work

<a href="https://github.com/Sidhant0707/codeautopsy"><img src="assets/projects/codeautopsy.svg" width="100%" alt="CodeAutopsy: maps a GitHub repo's dependency graph, ranks its critical files and predicts what a PR can break" /></a>

**[Repository](https://github.com/Sidhant0707/codeautopsy) · [Live demo](https://codeautopsy-lyart.vercel.app) · [CLI on npm](https://www.npmjs.com/package/codeautopsy-cli)** &nbsp; <img src="https://img.shields.io/github/stars/Sidhant0707/codeautopsy?style=flat-square&labelColor=0a0f1c&color=f59e0b&label=stars" alt="GitHub stars" />

Paste a GitHub URL and CodeAutopsy returns a map of how every file depends on every other one, the risky spots, a plain-English onboarding guide and the blast radius of any pull request.

- **Graph algorithms do the analysis:** Tarjan finds articulation points and import cycles, Brandes computes betweenness centrality, and PageRank ranks the files the architecture leans on.
- **The LLM only explains:** it receives just the top-ranked files and must answer in a typed JSON schema. PR diffs are scanned for secrets locally first, and any hit forces the risk to HIGH, whatever the model says.
- **Live X-ray:** builds the repo in an E2B sandbox and replays a click in 3D: component, handler, every function called with its real arguments, the request, the route and the database query.
- **Five ways in:** web app, REST API with keys, GitHub App that comments on PRs, a GitHub Action that keeps an architecture map in your README, and a CLI.

<details>
<summary><b>Case study: how an analysis runs</b></summary>
<br />

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#0f172a","primaryTextColor":"#e2e8f0","primaryBorderColor":"#f59e0b","lineColor":"#f59e0b","secondaryColor":"#111a2e","tertiaryColor":"#0a0f1c","edgeLabelBackground":"#0a0f1c"}}}%%
flowchart TD
  A[GitHub URL or .zip] --> B[Fetch repo as one tarball]
  B --> C[Extract imports and resolve path aliases]
  C --> E[(Dependency graph)]
  E --> F[Tarjan: cut points and cycles]
  E --> G[Brandes: betweenness]
  E --> H[PageRank]
  F --> I[Top-ranked files only]
  G --> I
  H --> I
  I --> J[LLM explains, typed JSON schema]
  J --> K[(Cache: repo + commit SHA)]
```

| Decision | Why |
| --- | --- |
| Algorithms before the LLM | The structure of a repo is a graph problem with exact answers. The model is only asked to explain a ranked, much smaller context, so nothing gets "lost in the middle". |
| Cache keyed by commit SHA | Re-analysing an unchanged commit is instant and costs no API calls. |
| Secrets scanned locally | A leaked key in a PR is flagged even if the model misses it. |
| Sandboxed Live X-ray | GitHub tokens never enter the sandbox, `.env` files are never served as source, and every event-stream request needs the session's token. |

**Stack:** Next.js 16, React 19, TypeScript, Supabase (Postgres, Auth), Upstash Redis rate limiting, Groq, Gemini embeddings for repo chat, React Flow, D3, Three.js / React Three Fiber, E2B, Vercel.

</details>

<br />

<a href="https://github.com/Sidhant0707/fleetsync"><img src="assets/projects/fleetsync.svg" width="100%" alt="FleetSync: repairs live vehicle routes when roads close, instead of re-planning the whole fleet" /></a>

**[Repository](https://github.com/Sidhant0707/fleetsync) · [Paper draft (PDF)](https://github.com/Sidhant0707/fleetsync/blob/main/docs/paper/fleetsync_ieee_preview.pdf) · [Benchmark results](https://github.com/Sidhant0707/fleetsync/tree/main/docs/evaluation)**

When a road closes in the middle of a delivery run, a dispatch system has to change routes that vehicles are already driving. Re-planning everything is simple but slow and disruptive. FleetSync repairs only what the event touches, and never changes work a vehicle has already done.

- **Hand-written routing core with zero runtime dependencies:** Dijkstra on a binary min-heap for shortest paths, Clarke–Wright savings for the initial plan, and a warm-started, bounded 2-opt / Or-opt local search as the fallback.
- **An explicit commitment boundary:** completed stops and the edge a vehicle is currently on are never altered. Every plan change is checked against fleet-wide invariants and guarded against stale snapshots.
- **Deterministic by design:** search is bounded by pass and evaluation limits instead of wall-clock time, so every run is reproducible.
- **644 test cases** across 63 test files, plus a benchmark harness that compares four strategies over seeded road networks.

<details>
<summary><b>Case study: event-driven route repair, and what the benchmark shows</b></summary>
<br />

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#0f172a","primaryTextColor":"#e2e8f0","primaryBorderColor":"#f59e0b","lineColor":"#f59e0b","secondaryColor":"#111a2e","tertiaryColor":"#0a0f1c","edgeLabelBackground":"#0a0f1c"}}}%%
flowchart TD
  E[Road closed, travel time changed or order cancelled] --> V[Validate event]
  V --> A[Find affected routes past the commitment boundary]
  A --> R[Local path repair: Dijkstra, stop order kept]
  R -->|repaired| C[Check fleet-wide invariants]
  R -->|still infeasible| F[Bounded 2-opt / Or-opt for that vehicle only]
  F --> C
  C --> P[(Commit the new plan)]
```

The paper draft evaluates 1,440 deterministic simulations: three problem sizes (15 to 90 orders), six disruption scenarios and four strategies, each with 20 seeds. Against a cold re-optimization of every route:

| Metric | FleetSync vs cold re-optimization |
| --- | --- |
| Orders delivered | The same in every configuration |
| Median event-handling latency | 4.5× to 36× lower, and stays almost flat as the problem grows |
| Route sequence disruption | At most 0.37% of stop pairs reordered, versus 1.97–6.79% |
| Travel time | 0.7% to 3.7% higher, the price of not reshuffling routes |
| Invariant or committed-progress violations | None in any run |

Figures from the repository's [evaluation results](https://github.com/Sidhant0707/fleetsync/tree/main/docs/evaluation) and paper draft. Latency is wall-clock and machine-dependent; every other metric is deterministic.

**Stack:** TypeScript, Node.js (no runtime dependencies), Vitest, and a framework-free web viewer that drives the simulation through a small HTTP API.

</details>

<br />

<a href="https://github.com/Sidhant0707/mockmorph"><img src="assets/projects/mockmorph.svg" width="100%" alt="MockMorph: turns CREATE TABLE statements into valid INSERT data with foreign keys that point at real rows" /></a>

**[Repository](https://github.com/Sidhant0707/mockmorph)**

Paste `CREATE TABLE` statements and MockMorph streams back ready-to-run `INSERT` statements for PostgreSQL or MySQL.

- **Structure is computed, not guessed:** a custom SQL parser plus Kahn's topological sort orders tables so parents are always inserted before children. Cycles are rejected unless a nullable foreign key can break them.
- **Foreign keys always resolve:** each table keeps a pool of the primary keys it generated, and foreign keys sample from the referenced table's pool. Self-references, 1:1 tables and single-column `UNIQUE` constraints are enforced, not just parsed.
- **The AI has one narrow job:** it labels text columns (email, name, price, …). Every other value's shape comes from the column's declared SQL type.
- **Tested against a real engine:** end-to-end tests run the generated SQL in an in-process PostgreSQL (PGlite).

<details>
<summary><b>Case study: from DDL to valid rows</b></summary>
<br />

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#0f172a","primaryTextColor":"#e2e8f0","primaryBorderColor":"#f59e0b","lineColor":"#f59e0b","secondaryColor":"#111a2e","tertiaryColor":"#0a0f1c","edgeLabelBackground":"#0a0f1c"}}}%%
flowchart TD
  S[CREATE TABLE statements] --> P[SQL parser: tables, keys, UNIQUE]
  P --> K[Kahn's algorithm: insert order and cycle check]
  K --> Q[Validate plan: every FK targets a PK]
  Q --> G[Generate type-correct rows from PK pools]
  L[Groq labels text columns only] -.-> G
  G --> O[Stream INSERT statements]
```

- Identifiers are checked against a strict allowlist before they can appear in generated SQL.
- Table order, keys and relationships are always recomputed on the server; the client cannot supply them.
- AI calls are rate-limited per user, and schemas that can never be generated are rejected before any AI call is spent.

**Stack:** Next.js 16, TypeScript, Prisma, PostgreSQL, NextAuth (GitHub, Google), Groq, Vitest, PGlite.

</details>

<br />

<a href="https://github.com/Sidhant0707/0xtrace"><img src="assets/projects/0xtrace.svg" width="100%" alt="0xtrace: LLM observability that stores prompt snapshots as diffs and replays what changed between agent steps" /></a>

**[Repository](https://github.com/Sidhant0707/0xtrace) · [Live demo](https://0xtrace-mu.vercel.app) · [SDK on npm](https://www.npmjs.com/package/0xtrace)** &nbsp; <img src="https://img.shields.io/npm/v/0xtrace?style=flat-square&labelColor=0a0f1c&color=f59e0b&label=npm" alt="npm version" />

In a multi-step agent, prompts quietly grow with every tool result and retrieved document. 0xtrace shows exactly what changed between one step and the next.

- **`wrapOpenAI(client, tracer)`** wraps any OpenAI-compatible client. Traces are sent in a microtask, so the agent never waits on them.
- **Keyframe + diff storage:** step 1 stores the full prompt; later steps store only what was added and removed, replayed in a step-by-step diff view.
- **Built for bursty agent loops:** ingest goes into an Upstash Redis buffer and a cron worker drains it into Supabase in batches, scoped per project with row-level security.
- Dashboard for sessions, cost, latency and anomalies, plus a prompt registry and outgoing webhooks.

<details>
<summary><b>Case study: the ingest pipeline</b></summary>
<br />

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#0f172a","primaryTextColor":"#e2e8f0","primaryBorderColor":"#f59e0b","lineColor":"#f59e0b","secondaryColor":"#111a2e","tertiaryColor":"#0a0f1c","edgeLabelBackground":"#0a0f1c"}}}%%
flowchart TD
  A[Your agent] --> W["wrapOpenAI()"]
  W -.->|microtask, non-blocking| I[POST /api/ingest: API key to project]
  I --> R[(Upstash Redis buffer)]
  R --> C[Cron drain in batches]
  C --> DB[(Supabase Postgres, RLS per project)]
  DB --> D[Dashboard: sessions, cost, diff replay]
```

Writing straight to Postgres from inside an agent loop would put database latency on every model call. The Redis buffer absorbs bursts, and batching keeps the database writes small and predictable.

**Stack:** Next.js 16, TypeScript, Supabase (Postgres, Auth, RLS), Upstash Redis and QStash, D3, Recharts, a tsup-built SDK.

</details>

<img src="assets/divider.svg" width="100%" alt="" />

## More I have built

| Project | What it is |
| --- | --- |
| **[OfferVault](https://github.com/Sidhant0707/offervault)** · [live](https://offervault.vercel.app) | Anonymous placement offers for engineering students, with sign-up limited to college email domains. Offers are normalised to one yearly figure and held for review. Next.js, Supabase. |
| **[codeautopsy-cli](https://www.npmjs.com/package/codeautopsy-cli)** | Runs a CodeAutopsy analysis from the terminal, with no clone: `codeautopsy analyze <repo-url>` |
| **[codeautopsy-action](https://github.com/Sidhant0707/codeautopsy-action)** | GitHub Action that keeps an auto-generated architecture map up to date in a README on every push. |
| **[sidcore.in](https://sidcore.in)** | My portfolio, with project deep-dives. |

<img src="assets/divider.svg" width="100%" alt="" />

## Toolkit

<img src="assets/stack.svg" width="100%" alt="Tech stack: C++, TypeScript, JavaScript, Python, React, Next.js, Tailwind CSS, Three.js, D3, Node.js, PostgreSQL, Supabase, Prisma, Redis, GitHub Actions, Vercel, Vitest, Git, Linux" />

<details>
<summary><b>Where each one shows up in my code</b></summary>
<br />

| Area | Evidence |
| --- | --- |
| **Algorithms** | Tarjan, Brandes and PageRank on import graphs (CodeAutopsy) · Dijkstra on a binary heap, Clarke–Wright savings, 2-opt / Or-opt (FleetSync) · Kahn's topological sort (MockMorph) · DSA practice in C++ |
| **TypeScript / Node.js** | Every featured project; FleetSync's engine runs with no runtime dependencies |
| **Next.js / React** | App Router apps with streaming responses (MockMorph), 3D replay with React Three Fiber and interactive graphs with React Flow and D3 (CodeAutopsy) |
| **PostgreSQL** | Supabase with row-level security (0xtrace), Prisma schema (MockMorph), analysis cache keyed by commit SHA (CodeAutopsy) |
| **Redis** | Rate limiting (CodeAutopsy) and a burst buffer in front of Postgres (0xtrace) |
| **LLM integration** | Typed JSON outputs, ranked context selection and embeddings-based repo chat (CodeAutopsy); column labelling with a strict, cached scope (MockMorph) |
| **Testing** | Vitest throughout; 644 test cases in FleetSync; SQL executed in PGlite (MockMorph) |
| **Shipping** | Vercel deploys, GitHub Apps and Actions, two packages on npm, E2B sandboxes |

</details>

<img src="assets/divider.svg" width="100%" alt="" />

## Activity

<img src="assets/generated/dashboard.svg" width="100%" alt="GitHub and LeetCode activity: contributions, commits, streaks, languages and problems solved, refreshed daily by GitHub Actions" />

<img src="assets/divider.svg" width="100%" alt="" />

## Now

- Growing **CodeAutopsy**: more languages in the static analysis engine and more frameworks in Live X-ray
- Extending **FleetSync** past cancellations into order reassignment
- Practising **graphs, dynamic programming and system design** in C++

<br />

<p align="center">
  <a href="https://sidcore.in"><img src="assets/links/portfolio.svg" height="40" alt="Portfolio: sidcore.in" /></a>
  <a href="https://www.linkedin.com/in/sidhant07"><img src="assets/links/linkedin.svg" height="40" alt="LinkedIn" /></a>
  <a href="mailto:sidhantkumar0707@gmail.com"><img src="assets/links/email.svg" height="40" alt="Email" /></a>
  <a href="https://leetcode.com/u/Sidhant_07/"><img src="assets/links/leetcode.svg" height="40" alt="LeetCode" /></a>
</p>

<p align="center"><sub>Every graphic on this page is a hand-built SVG generated by the scripts in this repository. The activity panel refreshes daily from live data.</sub></p>
