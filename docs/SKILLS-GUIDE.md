# Skills Guide (Taglish) — lahat ng skills mula sa video, 2026-12-09

**Ano ito:** Lahat ng skills mula sa 7 repo sa video ay naka-install na bilang totoong Claude Code skills, **378 lahat**. Naka-pin sila sa eksaktong commit na binasa at sinuri ko, kaya walang biglang magbabago.

**Saan sila nakalagay:** `/root/.claude/skills/` ng cloud session.

**Paano sila nananatili:** Nasa **setup script ng "Empire" cloud environment** na sila. Bawat bagong session sa Empire ay awtomatikong kukunin ulit ang parehong naka-pin na bersyon, mga 15 segundo lang. Hindi ito naka-commit sa site code, kaya walang epekto sa website mismo.

> **Hindi pa nasubukan:** Ang setup script ay tumatakbo lang kapag gumawa ng **bagong** session. Pinatakbo ko ang buong script dito sa session na ito at gumana. Pero ang unang tunay na patunay ay kapag nagbukas ka ng bagong Empire session.

---

## 1. Paano gamitin (simple lang)

1. **Sabihin lang ang gusto mo.** Halimbawa: "i-audit mo ang security ng payments", "gawan mo ng isometric figure kung paano gumagana ang live coach", "gawin mong mas premium ang pricing page". Ako na ang pipili ng tamang skill.
2. **O i-type ang pangalan:** `/hallmark`, `/impeccable`, `/anatomy`, `/ponytail-audit`, `/security-audit`, `/tdd`, `/grill-me`.
3. **25 skills ang tumatakbo lang kapag ikaw mismo ang nag-type.** Naka-set ito ng gumawa (`disable-model-invocation`). May markang *type it* sila sa listahan sa ibaba. Halimbawa: `/grill-me`, `/teach`, `/handoff`, `/to-spec`, `/to-tickets`, `/retro`, `/wait-what`.

### Dalawang pinalitan ng pangalan

May built-in na `/code-review` at `/security-review` ang Claude Code, kaya nilagyan ko ng prefix ang dalawang skill na may parehong pangalan para walang magbanggaan:

| Original | Pangalan ngayon | Galing sa |
|---|---|---|
| `code-review` | **`matt-code-review`** | mattpocock/skills |
| `security-review` | **`ecc-security-review`** | affaan-m/ECC |

Nandiyan pa rin ang built-in na `/code-review` at `/security-review`, walang binago.

---

## 2. Ang 7 pack, sa isang tingin

| Pack | Ilan | License | Para saan, maikli |
|---|---|---|---|
| [Ponytail](https://github.com/DietrichGebert/ponytail) | 6 | MIT | Pinakamaliit na pagbabago na buo ang ayos; audit at review sa simpleng English |
| [Hallmark](https://github.com/Nutlope/hallmark) | 1 | MIT | Bagong pages na mukhang dinisenyo, hindi AI-generated |
| [Cloudflare Security Audit](https://github.com/cloudflare/security-audit-skill) | 1 | MIT | Malalim na security audit ng code, API at services |
| [Impeccable](https://github.com/pbakaus/impeccable) | 1 | Apache-2.0 | Design, redesign, critique, polish at animation ng frontend |
| [Anatomy](https://github.com/wheresryan22/anatomy) | 1 | MIT | Interactive na isometric SVG figures na nagpapaliwanag ng teknikal na ideya |
| [Matt Pocock skills](https://github.com/mattpocock/skills) | 40 | MIT | Engineering workflow: diagnose, TDD, prototype, spec, tickets, grilling |
| [ECC](https://github.com/affaan-m/ECC) | 328 | MIT | Malaking library: React, Vite, TypeScript, Postgres, security, SEO, video, at marami pang iba |

Kinopya ang LICENSE file ng bawat repo sa loob ng bawat skill folder. Kasama rin ang NOTICE ng Impeccable.

---

## 3. Mga pinakamagagamit para sa InterviewMate site natin

Ito ang mga talagang tutulong sa *ating* stack (React 19 + Vite + TypeScript + Netlify Functions + Supabase + PayMongo).

### Disenyo at itsura
| Gusto mo… | Gamitin |
|---|---|
| Bagong page na premium ang dating (halimbawa bagong landing section) | `hallmark` (para sa bago lang; sa luma, kapag sinabi mo lang ang "Hallmark") |
| I-critique o i-polish ang kasalukuyang design | `impeccable` (may `critique`, `audit`, `polish`, `animate`) |
| Larawan na nagpapaliwanag, halimbawa "paano naririnig ng coach ang interview" | **`anatomy`**: isometric, interactive, may live readout |
| Maliliit na detalye na nagpapaganda (spacing, shadow, hit area, wrap) | `make-interfaces-feel-better` |
| Animation na smooth at accessible | `motion-foundations` → `motion-patterns` → `motion-advanced` |
| I-extract ang design tokens o tingnan kung consistent | `design-system` |

### Code quality at bugs
| Gusto mo… | Gamitin |
|---|---|
| Pinakasimpleng ayos, walang sobra | `ponytail` |
| Buong audit ng repo (bugs, security, bagal, walang test) | `ponytail-audit` (report lang, walang binabago) |
| I-review ang isang pagbabago | `ponytail-review` o `matt-code-review` |
| May sira at hindi alam kung bakit | `diagnosing-bugs` |
| Test muna bago code | `tdd` o `tdd-workflow` |
| Subukan muna ang ideya bago buuin | `prototype` |
| React, Vite, TypeScript best practices | `react-patterns`, `react-performance`, `react-testing`, `vite-patterns`, `typescript-patterns` |
| Accessibility (WCAG 2.2 AA) | `accessibility`, `frontend-a11y` |
| Bawat button, sundan hanggang dulo kung tama ang resulta | `click-path-audit` |
| Final check bago i-ship (build, types, tests, security grep) | `verification-loop`, `production-audit` |

### Security at payments (pinakamahalaga sa atin)
| Gusto mo… | Gamitin |
|---|---|
| Malalim na audit ng auth, PayMongo webhook, Pro gating | `security-audit` (Cloudflare) |
| Checklist sa auth, input, secrets, payments | `ecc-security-review` |
| Supabase/Postgres schema, index, RLS | `postgres-patterns`, `database-migrations` |
| API endpoints (status codes, rate limit, errors) | `api-design`, `backend-patterns`, `error-handling` |

### Pagkatapos mag-deploy
| Gusto mo… | Gamitin |
|---|---|
| I-test ang deployed site sa browser (console, forms, 3 screen sizes, axe) | `browser-qa` |
| Bantayan ang live URL pagkatapos ng release | `canary-watch` |
| Sukatin ang bilis (LCP, INP, CLS) | `benchmark` |
| SEO | `seo` |

### Content, video at pagpaplano
| Gusto mo… | Gamitin |
|---|---|
| Demo video ng site gamit ang Playwright (walang bayad) | `ui-demo` |
| Animated explainer | `manim-video`, `remotion-video-creation` |
| Slides | `frontend-slides` |
| Hasain ang plano mo sa pamamagitan ng sunod-sunod na tanong | `/grill-me`, `grilling` |
| Turuan ka ng bagong konsepto | `/teach` |
| Gawing spec o tickets ang usapan | `/to-spec`, `/to-tickets` |

---

## 4. Kaligtasan: ano ang sinuri ko, at ano ang hindi

**Ginawa ko:**
- Naka-pin sa eksaktong commit ang bawat repo. Nasa setup script ang listahan ng commit.
- **Automated scan** ng lahat ng 378 skill para sa mapanganib na pattern (curl-to-shell, pagbasa ng secrets, nakatagong network calls). Lahat ng nakita ay depensiba, halimbawa mga paliwanag tungkol sa pag-iwas sa mga atake.
- Binasa ko ang SKILL.md ng Ponytail, Hallmark, Cloudflare at Impeccable (ginamit ko na sila sa site noong v3.9), at ang mga script na tumatawag sa labas (ECC, Impeccable launcher, Anatomy).
- Lokal lang ang mga script ng Anatomy: nagbubukas sila ng headless Chrome sa sariling makina para kumuha ng screenshot at mag-check ng figure. May isang `publish.mjs` na nagpo-post sa public na Anatomy gallery sa GitHub, pero tumatakbo lang ito kapag hiniling. **Hindi ko ito gagamitin nang walang malinaw na OK mo**, dahil public iyon.
- **Skill folders lang ang kinopya.** Walang hooks, walang `settings.json`, walang MCP servers. Halimbawa, ang hooks ng `continuous-learning-v2`, ang design hook ng Impeccable, at ang git hooks ng `git-guardrails-claude-code` ay **hindi naka-activate**. Tatakbo lang sila kung sasabihin mo at ise-set up ko nang hiwalay.
- Dahil walang hooks: **hindi kusang naka-on ang Ponytail** sa bawat session, at walang "band" sa itaas ng prompt (mga feature iyon ng plugin version). I-type ang `/ponytail` para i-on, at "stop ponytail" para i-off.
- Ang Impeccable launcher ay nagda-download ng sarili niyang engine mula sa GitHub releases na may sha256 check, at tumatanggi sa download na hindi verified.

**Hindi ko ginawa (para malinaw):**
- **Hindi ko binasa nang linya-linya ang lahat ng 328 ECC skill.** Automated scan ang ginawa, kasama ang manual na pagbasa sa mga flagged at sa mga may script.

**May bayad o kailangan ng sariling API key** (hindi ko gagamitin nang walang OK mo):
- `fal-ai-media`, `video-editing` (ElevenLabs, fal.ai), `videodb`
- `exa-search`, `deep-research` (Exa, Firecrawl), `lead-intelligence`, `data-scraper-agent`
- `x-api`, `social-publisher`, `mailtrap-email-integration`, `nutrient-document-processing`
- `ito-*`, `agent-payment-x402`, `roundhouse-x402`, `codehealth-mcp`, `council-multi-model` (nagpapadala sa OpenAI)

**Para sa ibang industriya at hindi kailangan sa atin** (nandiyan lang, hindi makakasama): healthcare, logistics, homelab networking, Cisco, Kotlin, Laravel, Rails, Django, Spring Boot, Swift, Flutter, at iba pa.

---

## 5. Isang tapat na babala: bigat sa context

Sa simula ng bawat session, binabasa ni Claude ang pangalan at maikling description ng bawat skill. Sa 378 skills, mga **111,000 characters** ng descriptions iyon, kaya:
- Medyo mas maraming context ang nagagamit sa bawat session.
- Pinapaikli o tinatanggal na ng Claude Code ang description ng ibang skill sa listahan. Nakita ko ito sa session na ito: pangalan na lang ang nakikita para sa marami.

**Kung gusto mong gumaan:** sabihin mo lang ang "trim natin" at iiwan ko lang ang mga para sa web, React, security, design at content, mga 60 hanggang 80 skills. Aalisin ang mga para sa ibang industriya. Maibabalik pa rin anumang oras dahil naka-pin ang lahat.

---

## 6. Paano i-update o tanggalin

- **I-update sa mas bagong bersyon:** palitan ang commit sa setup script ng Empire environment pagkatapos ko itong i-review ulit. Huwag basta "latest".
- **Tanggalin ang isang pack:** alisin ang linya nito sa setup script, at burahin ang mga folder nito sa `/root/.claude/skills/`.
- **Pilitin mag-install ulit:** burahin ang marker file na `/root/.claude/skills/.video-skills-2026-12-09`.

---

## 7. Buong listahan (378)

Ang mga description ay galing sa bawat skill mismo, sa English, pinaikli sa unang pangungusap. Ang *type it* ay tumatakbo lang kapag ikaw ang nag-type. Ang _in-progress_ ay sinasabi ng gumawa (Matt Pocock) na ginagawa pa.

### Ponytail — DietrichGebert/ponytail (6)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `ponytail` | Lazy senior dev mode: the smallest change that fully solves the task, and a reply a busy human understands in one read. |
| `ponytail-audit` | Quality audit of a whole repo: bugs, security holes, what breaks under real load, risky code without tests, slow paths, and what to delete, merge… |
| `ponytail-debt` | List every `shortcut:` comment (and older `ponytail:` ones) as a debt ledger. |
| `ponytail-gain` | Show ponytail's measured savings (code, cost, speed) from the benchmark. |
| `ponytail-help` | Quick reference for ponytail levels, skills and commands. |
| `ponytail-review` | Quality review of a change: is the logic right, is it safe, does it hold under real load, is risky code tested, is it fast enough, and is every… |

### Hallmark — Nutlope/hallmark (1)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `hallmark` | Design skill for websites and new pages that look designed, not generated. |

### Security Audit — cloudflare/security-audit-skill (1)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `security-audit` | Security guidance and vulnerability review for codebases, APIs, services, CLI tools, libraries, and daemons. |

### Impeccable — pbakaus/impeccable (1)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `impeccable` | Use to design, redesign, critique, audit, polish or animate a frontend: websites, landing pages, dashboards, app UI, components, native… |

### Anatomy — wheresryan22/anatomy (1)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `anatomy` | Build crafted, highly detailed, interactive isometric SVG figures that explain a technical idea as a real physical object (a test rig, a dial… |

### Matt Pocock skills — mattpocock/skills (40)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `ask-matt` | Ask which skill or flow fits your situation. · *type it: `/ask-matt`* |
| `chief-of-staff` | Delegate the work to fresh subagents and remember what it taught you in a dated wiki, so the next session picks up the thread. · *type it: `/chief-of-staff`* · _in-progress_ |
| `claude-handoff` | Hand the current conversation off to a fresh background agent that picks up the work immediately. · *type it: `/claude-handoff`* · _in-progress_ |
| `codebase-design` | Shared vocabulary for designing deep modules. |
| `diagnosing-bugs` | Diagnosis loop for hard bugs and performance regressions. |
| `domain-modeling` | Build and sharpen a project's domain model. |
| `git-guardrails-claude-code` | Set up Claude Code hooks to block dangerous git commands (push, reset --hard, clean, branch -D, etc.) before they execute. |
| `grill-me` | A relentless interview to sharpen a plan or design. · *type it: `/grill-me`* |
| `grill-with-docs` | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. · *type it: `/grill-with-docs`* |
| `grilling` | Grill the user relentlessly about a plan, decision, or idea. |
| `handoff` | Compact the current conversation into a handoff document for another agent to pick up. · *type it: `/handoff`* |
| `implement` | Implement a piece of work based on a spec or set of tickets. · *type it: `/implement`* |
| `implement-spec` | Implement the result of /to-spec and /to-tickets in code. · *type it: `/implement-spec`* |
| `improve-codebase-architecture` | Scan a codebase for deepening opportunities, present them as a visual HTML report, then grill through whichever one you pick. · *type it: `/improve-codebase-architecture`* |
| `loop-me` | Grill me about specs for the workflows I want to build, within this workspace. · *type it: `/loop-me`* · _in-progress_ |
| `matt-code-review` | Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes: Standards (does the code follow this repo's documented… |
| `migrate-to-shoehorn` | Migrate test files from `as` type assertions to @total-typescript/shoehorn. |
| `perfect-docs` | The target state for a library's documentation site: quick starts, Learn, Guides and Reference, one home per fact, concepts taught in… · _in-progress_ |
| `pr` | Use when writing a PR body. |
| `prototype` | Build a throwaway prototype to answer a design question. |
| `research` | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. |
| `retro` | Conduct a retrospective on a coding session. · *type it: `/retro`* |
| `scaffold-exercises` | Create exercise directory structures with sections, problems, solutions, and explainers that pass linting. |
| `setup-matt-pocock-skills` | Configure this repo for the engineering skills: set up its issue tracker, triage label vocabulary, and domain doc layout. · *type it: `/setup-matt-pocock-skills`* |
| `setup-pre-commit` | Set up Husky pre-commit hooks with lint-staged (Prettier), type checking, and tests in the current repo. |
| `setup-ts-deep-modules` | Wire dependency-cruiser into a TypeScript repo so each package is a deep module, with implementation hidden in subfolders and reachable only… · *type it: `/setup-ts-deep-modules`* · _in-progress_ |
| `software-factory` | Shared language for designing a software factory: the tasks it runs and the services it plugs into. · *type it: `/software-factory`* · _in-progress_ |
| `tdd` | Test-driven development. |
| `teach` | Teach the user a new skill or concept, within this workspace. · *type it: `/teach`* |
| `to-questionnaire` | Turn a decision you can't fully answer into a questionnaire for someone else to fill in. · *type it: `/to-questionnaire`* |
| `to-spec` | Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed. · *type it: `/to-spec`* |
| `to-tickets` | Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each declaring its blocking edges, published to the… · *type it: `/to-tickets`* |
| `triage` | Move issues and external PRs through a state machine of triage roles, categorise, verify, grill if needed, and write agent-ready briefs. · *type it: `/triage`* |
| `wait-what` | Stop. · *type it: `/wait-what`* |
| `wayfinder` | Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets on your issue tracker, and resolve them one… · *type it: `/wayfinder`* |
| `wizard` | Generate an interactive bash wizard that walks a human through steps only they can perform. |
| `writing-beats` | Writing, exploit; assemble raw material into a journey of beats, grounding each term before a beat leans on it. · *type it: `/writing-beats`* · _in-progress_ |
| `writing-for-agents` | Writing documents for agents. |
| `writing-fragments` | Writing, explore: mine raw fragments, no structure yet. · *type it: `/writing-fragments`* · _in-progress_ |
| `writing-shape` | Writing, exploit: shape raw material into an article, paragraph by paragraph. · *type it: `/writing-shape`* · _in-progress_ |

### ECC — affaan-m/ECC (328)

| Skill | Para saan (galing sa sarili niyang description) |
|---|---|
| `accessibility` | Design, implement, and audit accessible UI to WCAG 2.2 Level AA across Web, iOS, and Android — semantic ARIA roles and labels, accessibility… |
| `agent-architecture-audit` | Full-stack diagnostic for agent and LLM applications. |
| `agent-eval` | Head-to-head comparison of coding agents (Claude Code, Aider, Codex, etc.) on custom tasks with pass rate, cost, time, and consistency metrics. |
| `agent-harness-construction` | Design and optimize AI agent action spaces, tool definitions, and observation formatting for higher completion rates. |
| `agent-introspection-debugging` | Structured self-debugging workflow for AI agent failures using capture, diagnosis, contained recovery, and introspection reports. |
| `agent-payment-x402` | Add x402 payment execution to AI agents with per-task budgets, spending controls, and non-custodial wallets. |
| `agent-runtime-gateway-smoke-test` | Verify a local agent API, temporary gateway tunnel, and remote sandbox callback with a tool-free task, then restore the original app connection. |
| `agent-security-hardening` | Security hardening guidance for AI agent frameworks that process untrusted content, invoke tools, write workspace files, manage runtime… |
| `agent-self-evaluation` | Use after completing any non-trivial task. |
| `agent-sort` | Build an evidence-backed ECC install plan for a specific repo by sorting skills, commands, rules, hooks, and extras into DAILY vs LIBRARY buckets… |
| `agentic-engineering` | Operate as an agentic engineer using eval-first execution, decomposition, and cost-aware model routing. |
| `agentic-os` | Build persistent multi-agent operating systems on Claude Code. |
| `ai-first-engineering` | Engineering operating model for teams where AI agents generate a large share of implementation output. |
| `ai-regression-testing` | Regression testing strategies for AI-assisted development. |
| `android-clean-architecture` | Clean Architecture patterns for Android and Kotlin Multiplatform projects — module structure, dependency rules, UseCases, Repositories, and data… |
| `angular-developer` | Generates Angular code and provides architectural guidance. |
| `api-connector-builder` | Build a new API connector or provider by matching the target repo's existing integration pattern exactly. |
| `api-design` | REST API design patterns including resource naming, status codes, pagination, filtering, error responses, versioning, and rate limiting for… |
| `architecture-decision-records` | Capture architectural decisions as numbered ADR markdown files in docs/adr/ with context, alternatives considered, consequences, and an index README. |
| `article-writing` | Write articles, guides, blog posts, tutorials, newsletter issues, and other long-form content in a distinctive voice derived from supplied… |
| `automation-audit-ops` | Evidence-first automation inventory and overlap audit workflow for ECC. |
| `autonomous-agent-harness` | Transform Claude Code into a fully autonomous agent system with persistent memory, scheduled operations, computer use, and task queuing. |
| `autonomous-loops` | Patterns and architectures for autonomous Claude Code loops — from simple sequential pipelines to RFC-driven multi-agent DAG systems. |
| `backend-patterns` | Backend architecture patterns, API design, database optimization, and server-side best practices for Node.js, Express, and Next.js API routes. |
| `benchmark` | Measure performance baselines and detect regressions across browser Core Web Vitals (LCP, INP, CLS, page weight), API endpoint latency… |
| `benchmark-methodology` | Score a scoped competitor set into comparable profile cards: nine weighted dimensions (positioning, voice, visual craft, offer packaging,… |
| `benchmark-optimization-loop` | Turn a user's improvement goal into a bounded benchmark-guided loop: define success and hard constraints, establish a baseline, test… |
| `bengali-nlp` | Bengali (Bangla) text processing patterns including Unicode normalization, script detection, tokenization, conjunct handling, and Bangla-specific… |
| `blender-motion-state-inspection` | Inspects Blender characters, rigs, poses, animation retargeting, ground contact, facing direction, or model-vs-motion alignment where screenshots… |
| `blueprint` | Turn a one-line objective into a step-by-step construction plan for multi-session, multi-agent engineering projects: one-PR-sized steps with… |
| `brand-discovery` | Run a structured, resumable multi-session brand identity interview across 8 modules (purpose, positioning, audience, personality, voice,… |
| `brand-voice` | Build a source-derived writing style profile from real posts, essays, launch notes, docs, or site copy, then reuse that profile across content,… |
| `brownfield-retrospective` | Run the ECC engineering process retroactively against an existing project slice. |
| `browser-qa` | Run automated post-deploy UI verification with a browser automation MCP (claude-in-chrome, Playwright, or Puppeteer): console-error and Core Web… |
| `bun-runtime` | Bun as runtime, package manager, bundler, and test runner. |
| `canary-watch` | Monitors and verifies deployed URLs after releases by checking HTTP endpoints, SSE streams, static assets, console errors, and performance… |
| `carrier-relationship-management` | Manage truckload, LTL, and intermodal carrier portfolios: sourcing and FMCSA vetting, freight rate and fuel-surcharge negotiation, RFPs and… |
| `change-impact` | Perform evidence-backed impact analysis before changing code, data, interfaces, or governance documents, then compare the planned impact with the… |
| `cisco-ios-patterns` | Cisco IOS and IOS-XE review patterns for show commands, config hierarchy, wildcard masks, ACL placement, interface hygiene, and safe change-window… |
| `ck` | Persistent per-project memory for Claude Code (Context Keeper) driven by deterministic Node.js /ck commands: init, save, resume, info, list,… |
| `click-path-audit` | Trace every user-facing button/touchpoint through its full state change sequence to find bugs where functions individually work but cancel each… |
| `clickhouse-io` | ClickHouse database patterns, query optimization, analytics, and data engineering best practices for high-performance analytical workloads. |
| `code-tour` | Create CodeTour `.tour` files — persona-targeted, step-by-step walkthroughs with real file and line anchors. |
| `codebase-onboarding` | Analyze an unfamiliar codebase and generate a structured onboarding guide with architecture map, key entry points, conventions, and a starter… |
| `codehealth-mcp` | Real-time structural Code Health via CodeScene MCP — review before edits, verify score deltas after changes, gate commits and PRs. |
| `coding-standards` | Baseline cross-project coding conventions for naming, readability, immutability, and code-quality review. |
| `competitive-platform-analysis` | Use when scoping a competitive landscape — identifying, categorising, and score-filtering a competitor set before any benchmarking begins. |
| `competitive-report-structure` | Assemble scored competitor profile cards (from benchmark-methodology) into a decision-grade competitive report with landscape map, competitor… |
| `compose-multiplatform-patterns` | Compose Multiplatform and Jetpack Compose patterns for KMP projects — state management, navigation, theming, performance, and platform-specific UI. |
| `config-gc` | Garbage collection for your Claude Code configuration. |
| `config-health` | Runtime configuration integrity monitoring for Claude Code. |
| `configure-ecc` | Run the conversational ECC setup wizard inside the current harness: inventory the install, collect scope (user/project/local) and hook mode… |
| `connections-optimizer` | Reorganize the user's X and LinkedIn network with review-first pruning, add/follow recommendations, and channel-specific warm outreach drafted in… |
| `content-engine` | Create platform-native content systems for X, LinkedIn, TikTok, YouTube, newsletters, and repurposed multi-platform campaigns. |
| `content-hash-cache-pattern` | Cache expensive file processing results using SHA-256 content hashes — path-independent, auto-invalidating, with service layer separation. |
| `context-and-decisions` | Govern stable domain context with a narrowly scoped CONTEXT.md when needed, and route hard-to-reverse decisions to ECC's existing… |
| `context-budget` | Routes live context checks to the native Codex or Claude Code meter without scanning files, and performs a bounded static component audit only… |
| `continuous-agent-loop` | Patterns for continuous autonomous agent loops with quality gates, evals, and recovery controls. |
| `continuous-learning` | [DEPRECATED - use continuous-learning-v2] Legacy v1 stop-hook skill extractor. |
| `continuous-learning-v2` | Instinct-based learning system that observes sessions via hooks, creates atomic instincts with confidence scoring, and evolves them into… |
| `contract-first` | Coordinate frontend/backend or service-to-service work through one authoritative machine-checkable contract (OpenAPI, AsyncAPI, Protocol Buffers,… |
| `conventional-commit-review` | Reviews staged changes and drafts a Conventional Commits-compliant commit message with the right type, scope, and length. |
| `cost-aware-llm-pipeline` | Cost optimization patterns for LLM API usage — model routing by task complexity, budget tracking, retry logic, and prompt caching. |
| `cost-tracking` | Track and report Claude Code token usage, spending, and budgets from the local ECC cost-tracker metrics log. |
| `council` | Convene a four-voice council for ambiguous decisions, tradeoffs, and go/no-go calls. |
| `council-multi-model` | Add one optional external Codex critique after the existing council has produced a decision draft. |
| `counterparty-channel-discipline` | Per-channel strict prompts, mention gating, silent observation, and a communication autonomy policy for agents that sit in shared channels with… |
| `cpp-coding-standards` | C++ coding standards based on the C++ Core Guidelines (isocpp.github.io). |
| `cpp-testing` | Use only when writing/updating/fixing C++ tests, configuring GoogleTest/CTest, diagnosing failing or flaky tests, or adding coverage/sanitizers. |
| `crosspost` | Multi-platform content distribution across X, LinkedIn, Threads, and Bluesky. |
| `csharp-testing` | C# and .NET testing patterns with xUnit, FluentAssertions, mocking, integration tests, and test organization best practices. |
| `customer-billing-ops` | Operate customer billing workflows such as subscriptions, refunds, churn triage, billing-portal recovery, and plan analysis using connected… |
| `customs-trade-compliance` | Codified customs and trade compliance expertise — HS/HTS tariff classification with GRI rules, commercial invoices and entry documentation,… |
| `dart-flutter-patterns` | Production-ready Dart and Flutter patterns covering null safety, immutable state with Freezed, async composition, widget architecture, state… |
| `dashboard-builder` | Build monitoring dashboards that answer real operator questions for Grafana, SigNoz, and similar platforms. |
| `data-scraper-agent` | Build a fully automated AI-powered data collection agent for any public source — job boards, prices, news, GitHub, sports, anything. |
| `data-throughput-accelerator` | Diagnose and accelerate large data movement — ingestion, backfill, export, ETL, warehouse loading, manifest catch-up, and table synchronization —… |
| `database-migrations` | Safe, reversible database migration patterns: forward-only production changes, expand-contract zero-downtime renames, concurrent indexes, batched… |
| `deep-research` | Produce cited research reports from multiple web sources using firecrawl and exa MCP tools — plan sub-questions, search and deep-read sources,… |
| `deepseek-harness-setup` | Install and operate Everything Claude Code (ECC) on the DeepSeek Harness (DSH): native skill roots (~/.dsh/skills, .agents/skills), the… |
| `defi-amm-security` | Security checklist for Solidity AMM contracts, liquidity pools, and swap flows. |
| `delivery-gate` | Stop hook that blocks Claude from finishing until quality checks pass. |
| `deployment-patterns` | Deployment workflows, CI/CD pipeline patterns, Docker containerization, health checks, rollback strategies, and production readiness checklists… |
| `design-system` | Generate a design system from an existing codebase or audit one for visual consistency: extract tokens (colors, typography, spacing, shadows) into… |
| `dev-team` | Simulate a collaborative dev team session where multiple role-based personas (PM, Architect, Developer, QA) respond to the same problem together… |
| `devfleet` | Orchestrate multi-agent coding tasks via Claude DevFleet — plan projects, dispatch parallel agents in isolated worktrees, monitor progress, and… |
| `django-celery` | Django + Celery async task patterns — configuration, task design, beat scheduling, retries, canvas workflows, monitoring, and testing. |
| `django-patterns` | Django architecture patterns, REST API design with DRF, ORM best practices, caching, signals, middleware, and production-grade Django apps. |
| `django-security` | Django security best practices, authentication, authorization, CSRF protection, SQL injection prevention, XSS prevention, and secure deployment… |
| `django-tdd` | Django testing strategies with pytest-django, TDD methodology, factory_boy, mocking, coverage, and testing Django REST Framework APIs. |
| `django-verification` | Run the full Django verification loop — environment check, mypy/ruff/black linting, migration safety, pytest with coverage targets, pip-audit and… |
| `dmux-workflows` | Multi-agent orchestration using dmux (tmux pane manager for AI agents). |
| `docker-patterns` | Docker and Docker Compose patterns for local development, hardened CLI installer harnesses, container security, networking, volumes, and… |
| `docs-governance` | Route broad documentation-governance requests to existing ECC skills and run an opt-in, read-only audit of mapped documentation roles, links, ADR… |
| `documentation-lookup` | Use up-to-date library and framework docs via Context7 MCP instead of training data. |
| `dotnet-patterns` | Idiomatic C# and .NET patterns, conventions, dependency injection, async/await, and best practices for building robust, maintainable .NET… |
| `dynamic-workflow-mode` | Design task-local harnesses, eval gates, and reusable skill extraction for Claude dynamic workflow mode and other adaptive agent harnesses. |
| `e2e-testing` | Playwright E2E testing patterns, Page Object Model, configuration, CI/CD integration, artifact management, and flaky test strategies. |
| `ecc-contribution-review` | Prepare an ECC skill contribution for review by organizing repository, install-surface, cross-harness, validation, security, and commit… |
| `ecc-guide` | Answer questions about ECC by reading the live repo surface — agents, skills, commands, hooks, rules, install profiles, and docs — instead of memory. |
| `ecc-recipes` | Map a described workflow to the right ECC command group with run-order and stop condition, or browse all command-group recipe families read live… |
| `ecc-security-review` | Security review checklist and patterns for adding authentication, handling user input, managing secrets, creating API endpoints, or implementing… |
| `ecc-tools-cost-audit` | Evidence-first ECC Tools burn and billing audit workflow. |
| `email-ops` | Evidence-first mailbox triage, drafting, send verification, and sent-mail-safe follow-up workflow for ECC. |
| `energy-procurement` | Procure electricity and natural gas for commercial and industrial facilities: tariff and rate-schedule optimization, demand-charge mitigation,… |
| `enterprise-agent-ops` | Operational controls for long-lived or cloud-hosted agent systems — runtime lifecycle (start, pause, stop, restart), observability (logs, metrics,… |
| `error-handling` | Patterns for robust error handling across TypeScript, Python, and Go. |
| `esign-field-placement` | Deterministic method for placing signature, date, and text fields in a web e-signature composer through a browser automation session, using a… |
| `eval-harness` | Eval-driven development (EDD) framework for AI coding sessions — define capability and regression evals before coding, grade with code-based,… |
| `evm-token-decimals` | Prevent silent decimal mismatch bugs across EVM chains. |
| `exa-search` | Neural search via Exa MCP for web, code, and company research. |
| `fal-ai-media` | Unified media generation via fal.ai MCP — image, video, and audio. |
| `fastapi-patterns` | FastAPI best practices covering project structure, Pydantic v2 schemas, dependency injection, async handlers, authentication, authorization,… |
| `finance-billing-ops` | Evidence-first revenue, pricing, refunds, team-billing, and billing-model truth workflow for ECC. |
| `flox-environments` | Create reproducible, cross-platform (macOS/Linux) development environments with Flox, a declarative Nix-based environment manager. |
| `flutter-dart-code-review` | Library-agnostic Flutter/Dart code review checklist covering widget best practices, state management patterns (BLoC, Riverpod, Provider, GetX,… |
| `foundation-models-on-device` | Apple FoundationModels framework for on-device LLM — text generation, guided generation with @Generable, tool calling, and snapshot streaming in… |
| `frontend-a11y` | Accessibility patterns for React and Next.js — semantic HTML, ARIA attributes, form labeling, keyboard navigation, focus management, and screen… |
| `frontend-design-direction` | Set an ECC-specific frontend design direction for production UI work. |
| `frontend-patterns` | Frontend development patterns for React, Next.js, state management, performance optimization, and UI best practices. |
| `frontend-slides` | Create stunning, animation-rich HTML presentations from scratch or by converting PowerPoint files. |
| `fsharp-testing` | F# testing patterns with xUnit, FsUnit, Unquote, FsCheck property-based testing, integration tests, and test organization best practices. |
| `gan-style-harness` | GAN-inspired Generator-Evaluator agent harness for building high-quality applications autonomously. |
| `gateguard` | PreToolUse fact-forcing gate that denies the first Edit/Write/Bash (including MultiEdit and NotebookEdit) attempt until the agent presents… |
| `generating-python-installer` | Commercial-grade Python installer expert for Windows: Nuitka extreme compilation, dist slimming, DLL footprint analysis, and Inno Setup packaging… |
| `git-workflow` | Git workflow patterns including branching strategies, commit conventions, keeping history clean and readable, tidying local commits before… |
| `github-ops` | GitHub repository operations, automation, and management. |
| `godot-patterns` | Idiomatic Godot 4 GDScript patterns - static typing, scene and node design, signals, resources, autoloads, input, and lifecycle safety. |
| `godot-testing` | Testing Godot 4 GDScript projects - a zero-dependency headless check scene, gdUnit4 and GUT suites, scene-runner tests, signal assertions, and CI… |
| `golang-patterns` | Idiomatic Go patterns, best practices, and conventions for building robust, efficient, and maintainable Go applications. |
| `golang-testing` | Go testing patterns including table-driven tests, subtests, benchmarks, fuzzing, and test coverage. |
| `google-workspace-ops` | Operate across Google Drive, Docs, Sheets, and Slides as one workflow surface for plans, trackers, decks, and shared documents. |
| `growth-log` | Write growth log entries that extract reusable patterns from completed work — root cause, transferable rule, and a recognizable signal — instead… |
| `healthcare-cdss-patterns` | Clinical Decision Support System (CDSS) development patterns. |
| `healthcare-emr-patterns` | EMR/EHR development patterns for healthcare applications. |
| `healthcare-eval-harness` | Patient safety evaluation harness for healthcare application deployments. |
| `healthcare-phi-compliance` | Protected Health Information (PHI) and PII compliance patterns for healthcare applications: data classification, row-level access control,… |
| `hermes-imports` | Convert local Hermes operator workflows into sanitized ECC skills and release-pack artifacts. |
| `hexagonal-architecture` | Design, implement, and refactor Ports & Adapters systems with clear domain boundaries, dependency inversion, and testable use-case orchestration… |
| `hipaa-compliance` | HIPAA-specific entrypoint for healthcare privacy and security work. |
| `homelab-network-readiness` | Readiness checklist for homelab VLAN segmentation, local DNS filtering (Pi-hole, AdGuard Home), and WireGuard-style remote access. |
| `homelab-network-setup` | Practical home and homelab network planning for gateways, switches, access points, IP ranges, DHCP reservations, DNS, cabling, and common beginner… |
| `homelab-pihole-dns` | Pi-hole installation, blocklist management, DNS-over-HTTPS setup, DHCP integration, local DNS records, and troubleshooting broken DNS resolution… |
| `homelab-vlan-segmentation` | Segmenting home networks into VLANs for IoT, guest, trusted, and server traffic using UniFi, pfSense/OPNsense, and MikroTik — including switch… |
| `homelab-wireguard-vpn` | WireGuard VPN server setup, peer configuration, key generation, split tunneling vs full tunnel routing, and remote access to a home network from… |
| `hookify-rules` | Create and configure hookify rules — markdown files with YAML frontmatter that match bash, file, prompt, or stop events by regex or conditions and… |
| `i18n-sync` | Translate and synchronize application JSON locale files using source-key usage, project terminology, and focused validation. |
| `inherit-legacy-style` | Prevent AI style drift on legacy projects by scanning the codebase for implicit conventions, resolving conflicts with the operator one at a time,… |
| `intent-driven-development` | Turn ambiguous or high-impact product and engineering changes into scoped, verifiable acceptance criteria before or alongside implementation. |
| `inventory-demand-planning` | Codified demand planning expertise for multi-location retailers: demand forecasting method selection, ABC/XYZ segmentation, safety stock and… |
| `investor-materials` | Create and update pitch decks, one-pagers, investor memos, accelerator applications, financial models, and fundraising materials. |
| `investor-outreach` | Draft cold emails, warm intro blurbs, follow-ups, update emails, and investor communications for fundraising. |
| `ios-icon-gen` | Generate iOS app icons as PNG imagesets for Xcode asset catalogs from SF Symbols (5000+ Apple-native) or Iconify API (275k+ open source icons from… |
| `issue-review` | Review a GitHub issue the way /code-review reviews a PR. |
| `iterative-retrieval` | Pattern for progressively refining context retrieval to solve the subagent context problem. |
| `ito-baskets` | Read-only Itô basket and prediction-market data skill. |
| `ito-compute` | Query live GPU inventory, submit an authenticated Itô fixed-rate RFQ, inspect RFQ or procurement status, revoke device credentials, and run… |
| `ito-inference` | Inspect the availability of model serving on a completed Itô compute booking and, when the canonical backend becomes available, hand off an… |
| `ito-training` | Inspect the availability of ML training on a completed Itô compute booking and, when the canonical backend becomes available, hand off an… |
| `java-coding-standards` | Java coding standards for Spring Boot and Quarkus services: naming, immutability, Optional usage, streams, exceptions, generics, CDI, reactive… |
| `jira-integration` | Retrieves Jira tickets, analyzes requirements, updates ticket status, adds comments, or transitions issues via MCP or direct REST API patterns. |
| `jpa-patterns` | JPA/Hibernate patterns for entity design, relationships, query optimization, transactions, auditing, indexing, pagination, and pooling in Spring Boot. |
| `knowledge-ops` | Knowledge base management, ingestion, sync, and retrieval across multiple storage layers (local files, MCP memory, vector stores, Git repos). |
| `kotlin-coroutines-flows` | Kotlin Coroutines and Flow patterns for Android and KMP — structured concurrency, Flow operators, StateFlow, error handling, and testing. |
| `kotlin-exposed-patterns` | JetBrains Exposed ORM patterns including DSL queries, DAO pattern, transactions, HikariCP connection pooling, Flyway migrations, and repository… |
| `kotlin-ktor-patterns` | Ktor server patterns including routing DSL, plugins, authentication, Koin DI, kotlinx.serialization, WebSockets, and testApplication testing. |
| `kotlin-patterns` | Idiomatic Kotlin patterns, best practices, and conventions for building robust, efficient, and maintainable Kotlin applications with coroutines,… |
| `kotlin-testing` | Kotlin testing patterns with Kotest, MockK, coroutine testing, property-based testing, and Kover coverage. |
| `kubernetes-patterns` | Kubernetes workload patterns, resource management, RBAC, probes, autoscaling, ConfigMap/Secret handling, and kubectl debugging for… |
| `laravel-patterns` | Laravel architecture patterns, routing/controllers, Eloquent ORM, service layers, queues, events, caching, and API resources for production apps. |
| `laravel-plugin-discovery` | Discover and evaluate Laravel packages via LaraPlugins.io MCP. |
| `laravel-security` | Laravel security best practices — authentication, authorization, Eloquent safety, CSRF, XSS prevention, API security, and secure deployment… |
| `laravel-tdd` | Laravel testing strategies with PHPUnit, Pest, model factories, HTTP tests, Sanctum authentication testing, mocking, and coverage. |
| `laravel-verification` | Verification loop for Laravel projects: env checks, linting, static analysis, tests with coverage, security scans, and deployment readiness. |
| `latency-critical-systems` | Optimize and verify latency-sensitive systems — realtime dashboards, market data feeds, streaming agents, execution gateways, queues, and caches —… |
| `lead-intelligence` | AI-native lead intelligence and outreach pipeline. |
| `leanrea` | Reverse engineers shipped software with bounded local CLI inspection. |
| `liquid-glass-design` | iOS 26 Liquid Glass design system — dynamic glass material with blur, reflection, and interactive morphing for SwiftUI, UIKit, and WidgetKit. |
| `living-docs-governance` | Keep a long-lived project's documentation from rotting by assigning existing project docs clear constitution, map, status, and history roles, then… |
| `llm-trading-agent-security` | Security patterns for autonomous trading agents with wallet or transaction authority. |
| `logistics-exception-management` | Codified freight-exception handling expertise for shipment delays, damages, losses, shortages, and carrier disputes, with escalation protocols,… |
| `loop-design-check` | Design a goal-oriented agent loop or review one for failure modes: spinning, Goodhart-gaming the verifier, or running a wrong answer to completion. |
| `mailtrap-email-integration` | Guides agents through integrating transactional email sending via Mailtrap's Email API, including sandbox testing, domain verification, and API… |
| `make-interfaces-feel-better` | Apply concrete design-engineering details that make interfaces feel polished. |
| `manim-video` | Build reusable Manim explainers for technical concepts, graphs, system diagrams, and product walkthroughs, then hand off to the wider ECC video… |
| `market-research` | Conduct market research, competitive analysis, investor due diligence, and industry intelligence with source attribution and decision-oriented… |
| `marketing-campaign` | End-to-end marketing campaign planning and execution. |
| `master-agreement-generator` | Generate review drafts of counterparty master agreements from one template plus a JSON spec, with role-selected clauses and a Schedule A workflow… |
| `mcp-dependency-review` | Statically review MCP configuration for mutable package references before approval or CI, without executing discovered MCP servers. |
| `mcp-server-patterns` | Build MCP servers with Node/TypeScript SDK — tools, resources, prompts, Zod validation, stdio vs Streamable HTTP. |
| `messages-ops` | Evidence-first live messaging workflow for ECC. |
| `ml-adoption-playbook` | End-to-end methodology for AI agents and software engineers to add machine learning algorithms to existing non-ML codebases. |
| `mle-workflow` | Production machine-learning engineering workflow for data contracts, reproducible training, model evaluation, deployment, monitoring, and rollback. |
| `module-governance` | Establish or maintain a business module's local agent instructions, domain-context links, and interface ownership when implementing a new module… |
| `module-regression` | Govern cross-module regression in large repositories with a REGRESSION.md ledger that records each module's downstream consumers and executable… |
| `motion-advanced` | Advanced motion patterns for React / Next.js — drag & drop, gestures, text animations, SVG path drawing, custom hooks, imperative sequences… |
| `motion-foundations` | Motion tokens, spring presets, performance rules, device adaptation, accessibility enforcement, and SSR safety for React / Next.js using motion/react. |
| `motion-patterns` | Production-ready animation patterns for React / Next.js — button, modal, toast, stagger, page transitions, exit animations, scroll, and layout —… |
| `mybatis-patterns` | MyBatis and MyBatis-Spring patterns for mapper design, XML and annotation SQL, result mapping, dynamic SQL safety, transactions, batching,… |
| `mysql-patterns` | MySQL and MariaDB schema, query, indexing, transaction, replication, and connection-pool patterns for production backends. |
| `nanoclaw-repl` | Operate and extend NanoClaw, ECC's zero-dependency session-aware REPL, with persistent markdown-backed sessions and slash commands for model… |
| `nasiko-control-plane` | Manage the experimental Nasiko CLI lifecycle through ECC — read-only status checks, consent-gated install of the pinned qualified version with… |
| `nestjs-patterns` | NestJS architecture patterns for modules, controllers, providers, DTO validation, guards, interceptors, config, and production-grade TypeScript… |
| `netmiko-ssh-automation` | Safe Python Netmiko patterns for read-only collection, bounded batch SSH, TextFSM parsing, guarded config changes, timeouts, and network… |
| `network-bgp-diagnostics` | Diagnostics-only BGP troubleshooting patterns for neighbor state, route exchange, prefix policy, AS path inspection, and safe evidence collection. |
| `network-config-validation` | Pre-deployment checks for router and switch configuration, including dangerous commands, duplicate addresses, subnet overlaps, stale references,… |
| `network-interface-health` | Diagnose interface errors, drops, CRCs, duplex mismatches, flapping, speed negotiation issues, and counter trends on routers, switches, and Linux… |
| `nextjs-turbopack` | Next.js 16+ and Turbopack guidance — incremental Rust bundling, file-system caching, faster dev startup and HMR, Turbopack vs webpack tradeoffs,… |
| `nodejs-keccak256` | Prevent Ethereum hashing bugs in JavaScript and TypeScript. |
| `nutrient-document-processing` | Process, convert, OCR, extract, redact, sign, and fill documents using the Nutrient DWS API. |
| `nuxt4-patterns` | Nuxt 4 app patterns for hydration safety, performance, route rules, lazy loading, and SSR-safe data fetching with useFetch and useAsyncData. |
| `openclaw-persona-forge` | 为 OpenClaw AI Agent 锻造完整的龙虾灵魂方案。根据用户偏好或随机抽卡， 输出身份定位、灵魂描述(SOUL.md)、角色化底线规则、名字和头像生图提示词。 如当前环境提供已审核的生图 skill，可自动生成统一风格头像图片。 当用户需要创建、设计或定制 OpenClaw… |
| `opensource-pipeline` | Open-source pipeline: fork, sanitize, and package private projects for safe public release. |
| `operator-approval-loop` | Operator approval contract with internal filing notices for agent-drafted outbound messages, hashed drafts, epoch-keyed decisions, durable… |
| `orch-add-feature` | Orchestrate building a brand-new feature end to end — research, plan, TDD implementation, review, and gated commit — by delegating each phase to… |
| `orch-build-mvp` | Orchestrate bootstrapping a working MVP from a design or spec document — ingest the SDD/PRD, plan thin vertical slices, scaffold the first… |
| `orch-change-feature` | Orchestrate altering an existing, working feature to new desired behavior — update its tests to the new spec, change the implementation to match,… |
| `orch-fix-defect` | Orchestrate fixing a bug — reproduce it as a failing regression test, fix to green, review, and gated commit — by delegating each phase to the… |
| `orch-pipeline` | Shared orchestration engine behind the orch-* skill family — the gated Research-Plan-TDD-Review-Commit pipeline, size classifier, agent and… |
| `orch-refine-code` | Orchestrate a behavior-preserving refactor — confirm tests are green, restructure without changing behavior, keep tests green, review, and gated… |
| `osint-investigation` | Sparse-clue OSINT investigation methodology for extracting overlooked leads, connecting fragmented evidence, and testing explanations across sources. |
| `parallel-execution-optimizer` | Speed up a task by turning it into a dependency graph of parallel lanes with a lane matrix, batched reads and checks, write surfaces isolated by… |
| `perl-patterns` | Modern Perl 5.36+ idioms, best practices, and conventions for building robust, maintainable Perl applications. |
| `perl-security` | Comprehensive Perl security covering taint mode, input validation, safe process execution, DBI parameterized queries, web security… |
| `perl-testing` | Perl testing patterns using Test2::V0, Test::More, prove runner, mocking, coverage with Devel::Cover, and TDD methodology. |
| `plan-canvas` | Open plans and HTML artifacts in a local browser canvas where the human annotates elements, chats, and approves or requests changes without… |
| `plan-orchestrate` | Read a plan document, decompose it into steps, classify each step, and emit the ready-to-paste ECC slash command for that step, carrying the step… |
| `plankton-code-quality` | Write-time code quality enforcement using Plankton — auto-formatting, linting, and Claude-powered fixes on every file edit via hooks. |
| `platform-factory` | Build deterministic OCI images, SBOM/provenance evidence and hardened container or microVM runs from a compiled executable with the Platform… |
| `postgres-patterns` | PostgreSQL database patterns for query optimization, schema design, indexing, and security. |
| `prediction-market-oracle-research` | Research prediction markets as data sources or oracle signals for products, agents, dashboards, and corporate decision intelligence. |
| `prediction-market-risk-review` | Review prediction-market, basket, oracle, and trading-agent workflows for compliance, safety, data-quality, privacy, and execution risk. |
| `prisma-patterns` | Prisma ORM patterns for TypeScript backends — schema design, query optimization, transactions, pagination, and critical traps like updateMany… |
| `product-capability` | Translate PRD intent, roadmap asks, or product discussions into an implementation-ready capability plan that exposes constraints, invariants,… |
| `product-lens` | Validate the why before building through four product diagnostics — a YC-style product diagnostic that produces PRODUCT-BRIEF.md with a go/no-go… |
| `production-audit` | Local-evidence production readiness audit for shipped apps, pre-launch reviews, post-merge checks, and "what breaks in prod?" questions without… |
| `production-scheduling` | Codified expertise for production scheduling, job sequencing, line balancing, changeover optimization, and bottleneck resolution in discrete and… |
| `project-flow-ops` | Operate execution flow across GitHub and Linear by triaging issues and pull requests, linking active work, and keeping GitHub public-facing while… |
| `prompt-caching-strategy` | Optimize LLM prompt caching hit rate to reduce API costs and improve latency. |
| `prompt-optimizer` | Analyze draft prompts, detect intent and missing context, match ECC commands, skills, and agents, and output a ready-to-paste optimized prompt… |
| `python-patterns` | Pythonic idioms, PEP 8 standards, type hints, and best practices for building robust, efficient, and maintainable Python applications. |
| `python-testing` | Python testing strategies using pytest, TDD methodology, fixtures, mocking, parametrization, and coverage requirements. |
| `pytorch-patterns` | PyTorch deep learning patterns and best practices for building robust, efficient, and reproducible training pipelines, model architectures, and… |
| `quality-nonconformance` | Quality control and non-conformance management for regulated manufacturing (FDA 21 CFR 820, IATF 16949, AS9100): NCR lifecycle and disposition,… |
| `quarkus-patterns` | Quarkus 3.x LTS architecture patterns with Camel for messaging, RESTful API design, CDI services, data access with Panache, and async processing. |
| `quarkus-security` | Quarkus security implementation patterns: JWT and OIDC authentication, @RolesAllowed RBAC and SecurityIdentity checks, Bean Validation and custom… |
| `quarkus-tdd` | Test-driven development for Quarkus 3.x LTS using JUnit 5, Mockito, REST Assured, Camel testing, and JaCoCo. |
| `quarkus-verification` | Verification loop for Quarkus projects: build, static analysis (Checkstyle, PMD, SpotBugs), tests with JaCoCo coverage, OWASP dependency and… |
| `rails-patterns` | Ruby on Rails framework patterns for Rails 7.1+ and 8.x apps. |
| `rails-security` | Ruby on Rails security practices for Rails 7.1+ and 8.x apps. |
| `ralphinho-rfc-pipeline` | Split an RFC into a multi-agent execution DAG — decompose into work units with dependencies and acceptance tests, run research, plan, implement,… |
| `react-native-patterns` | React Native and Expo app patterns — Expo Router navigation, state separation (server/client/route/form), TanStack Query data fetching with Zod,… |
| `react-patterns` | React 18/19 patterns including hooks discipline, server/client component boundaries, Suspense + error boundaries, form actions, data fetching,… |
| `react-performance` | React and Next.js performance optimization patterns adapted from Vercel Engineering's React Best Practices… |
| `react-testing` | React component testing with React Testing Library, Vitest/Jest, MSW for network mocking, accessibility assertions with axe, and the decision… |
| `recsys-pipeline-architect` | Design composable recommendation, ranking, and feed pipelines using the six-stage Source→Hydrator→Filter→Scorer→Selector→SideEffect framework… |
| `recursive-decision-ledger` | Run repeated rollouts ("Prime Gauss" style recursive prompting) while keeping an append-only decision ledger of trials, marks, coherence checks,… |
| `redis-patterns` | Redis data structure patterns, caching strategies, distributed locks, rate limiting, pub/sub, and connection management for production applications. |
| `regex-vs-llm-structured-text` | Decision framework for parsing structured text (quizzes, forms, invoices, receipts, tables) with a hybrid regex-first pipeline — regex extraction… |
| `remotion-video-creation` | Best practices for Remotion - Video creation in React. |
| `repo-scan` | Bootstrap pointer that installs the external repo-scan skill from a pinned, reviewable commit. |
| `research-ops` | Evidence-first current-state research workflow for ECC. |
| `returns-reverse-logistics` | Codified expertise for returns authorization, receipt and inspection, disposition decisions, refund processing, fraud detection, and warranty… |
| `roundhouse-x402` | Discover x402-paid services and ERC-8004 agent identity via Roundhouse (open catalog, paid SQL, MCP server, rh-x402 CLI), and optionally settle… |
| `rules-distill` | Scan skills to extract cross-cutting principles and distill them into rules — append, revise, or create new rule files. |
| `rust-patterns` | Idiomatic Rust patterns, ownership, error handling, traits, concurrency, and best practices for building safe, performant applications. |
| `rust-testing` | Rust testing patterns including unit tests, integration tests, async testing, property-based testing, mocking, and coverage. |
| `safety-guard` | Guard against destructive operations with three modes: Careful intercepts dangerous commands (rm -rf, git push --force, DROP TABLE) for… |
| `santa-method` | Multi-agent adversarial verification: two independent reviewers with the same rubric must both pass before output ships, with a fix-and-re-review… |
| `scientific-db-openalex-database` | OpenAlex REST API workflows for cross-disciplinary literature search, DOI/PMID lookup, open-access links, citation counts, and reproducible search… |
| `scientific-db-pubmed-database` | Direct PubMed and NCBI E-utilities search workflows for biomedical literature, MeSH queries, PMID lookup, citation retrieval, and API-backed… |
| `scientific-db-uspto-database` | USPTO patent and trademark data workflow for official record lookup, PatentSearch queries, TSDR checks, assignment data, and reproducible IP… |
| `scientific-pkg-gget` | gget CLI and Python workflow for quick genomic database queries, sequence lookup, BLAST-style searches, enrichment checks, and reproducible… |
| `scientific-thinking-literature-review` | Systematic literature-review workflow for academic, biomedical, technical, and scientific topics, including search planning, source screening,… |
| `scientific-thinking-scholar-evaluation` | Structured scholarly-work evaluation for papers, proposals, literature reviews, methods sections, evidence quality, citation support, and… |
| `search-first` | Research-before-coding workflow: search npm/PyPI, MCP servers, skills, and GitHub for existing tools before writing custom code, then adopt,… |
| `security-bounty-hunter` | Hunt for exploitable, bounty-worthy security issues in repositories. |
| `security-scan` | Scan your Claude Code configuration (.claude/ directory) for security vulnerabilities, misconfigurations, and injection risks using AgentShield. |
| `seo` | Audit, plan, and implement SEO improvements across technical SEO, on-page optimization, structured data, Core Web Vitals, and content strategy. |
| `short-video-distribution` | Ship a finished vertical video to TikTok, YouTube Shorts, and Instagram Reels. |
| `skill-comply` | Visualize whether skills, rules, and agent definitions are actually followed — auto-generates scenarios at 3 prompt strictness levels, runs… |
| `skill-host-compat` | Lint ECC skills for Codex/Cursor-safe frontmatter and Claude-only substitutions before a skill PR. |
| `skill-scout` | Search existing local, marketplace, GitHub, and web skill sources before creating a new skill. |
| `skill-stocktake` | Use when auditing Claude skills and commands for quality. |
| `social-graph-ranker` | Weighted social-graph ranking for warm intro discovery, bridge scoring, and network gap analysis across X and LinkedIn. |
| `social-publisher` | Agent-driven scheduling and publishing of social media posts across 13 platforms via SocialClaw. |
| `springboot-patterns` | Spring Boot architecture patterns, REST API design, layered services, data access, caching, async processing, and logging. |
| `springboot-security` | Spring Security best practices for authn/authz, validation, CSRF, secrets, headers, rate limiting, and dependency security in Java Spring Boot… |
| `springboot-tdd` | Test-driven development for Spring Boot using JUnit 5, Mockito, MockMvc, Testcontainers, and JaCoCo. |
| `springboot-verification` | Run the full Spring Boot verification loop — Maven or Gradle build, SpotBugs, PMD, and Checkstyle static analysis, unit and Testcontainers… |
| `story-lifecycle` | Manage a file-based epic → story → sprint development loop without requiring an external project management tool. |
| `strategic-compact` | Suggests manual context compaction at logical intervals to preserve context through task phases rather than arbitrary auto-compaction. |
| `swift-actor-persistence` | Thread-safe data persistence in Swift using actors — in-memory cache with file-backed storage, eliminating data races by design. |
| `swift-concurrency-6-2` | Swift 6.2 Approachable Concurrency — single-threaded by default, @concurrent for explicit background offloading, isolated conformances for main… |
| `swift-protocol-di-testing` | Protocol-based dependency injection for testable Swift code — mock file system, network, and external APIs using focused protocols and Swift Testing. |
| `swiftui-patterns` | SwiftUI architecture patterns, state management with @Observable, view composition, navigation, performance optimization, and modern iOS/macOS UI… |
| `taste` | Creative-direction layer for music videos and short-form edits in the angelcore / cloud-trance / hyperpop family — a named-genre aesthetic… |
| `taste-application` | Generate new video against a distilled style pack and cut it into a finished piece - plan takes from the reference's cut rhythm, generate on fal,… |
| `taste-distillation` | Measure a set of reference videos into a reusable style pack - colour grade as a 3D LUT, cut rhythm as a shot-length distribution, hero stills,… |
| `tasteforge-video` | Use for file-driven multimodal image, video, and 3D-asset discovery; taste interviews; distill or apply workflows; style-pack validation; editable… |
| `tdd-workflow` | Test-driven development workflow: write a failing test first, watch it fail, implement the smallest change to green, then refactor with 80%+… |
| `team-agent-orchestration` | Run team-based orchestration for agent squads: work items with owners and scope, agent Kanban state, branch isolation, control pane visibility,… |
| `team-builder` | Interactive picker that discovers available agent personas via the claude agents command and agents/ markdown globs, groups them into domains, has… |
| `terminal-opener` | Open an executable and its argument array in a visible terminal window through a reusable, shell-free launch plan with dry-run, JSON, capability… |
| `terminal-ops` | Evidence-first repo execution workflow for ECC. |
| `terraform-patterns` | Terraform and OpenTofu infrastructure-as-code patterns for project layout, remote state, modules, variables, secrets, safe plan/apply workflows,… |
| `test-collaboration` | Inventory and govern a project's test assets. |
| `tinystruct-patterns` | Expert guidance for developing with the tinystruct Java framework. |
| `token-budget-advisor` | Offer a choice of response depth (25%/50%/75%/100%) with token estimates before answering, then answer at that level. |
| `token-card` | Render a token-usage stat card from local Claude Code, Codex, Gemini CLI, and OpenCode session logs and commit it into the repository as a file. |
| `typescript-patterns` | TypeScript patterns for strict, type-safe, maintainable code in modern TypeScript and JavaScript applications. |
| `ui-canvas` | Preview a UI component mockup in a local browser canvas where the human directly edits it (move, resize, edit text, delete, restyle), switches… |
| `ui-demo` | Record polished UI demo videos using Playwright. |
| `ui-to-vue` | Use when the user has UI screenshots or design exports that need batch conversion into Vue 3 components, especially with Vant, Element Plus, or… |
| `uncloud` | Use when managing an Uncloud cluster — deploying services, configuring Caddy ingress, adding static proxy routes for non-cluster devices,… |
| `unified-memory` | Share durable, inspectable context and handoffs between Claude, Codex, Hermes, Cursor, OpenCode, and other agents through the local ECC Memory Vault. |
| `unified-notifications-ops` | Operate notifications as one ECC-native workflow across GitHub, Linear, desktop alerts, hooks, and connected communication surfaces. |
| `verification-loop` | Run a six-phase verification of a Claude Code session's work — build, type check, lint, tests with coverage, security grep, and diff review — then… |
| `video-editing` | AI-assisted video editing workflows for cutting, structuring, and augmenting real footage. |
| `videodb` | Ingest, index, search, edit, and monitor video and audio with the VideoDB Python SDK — upload from files, URLs, or RTSP feeds, build spoken and… |
| `visa-doc-translate` | Translate visa document images (bank deposit, employment, income, and retirement certificates; HEIC, PNG, or JPG) into English via OCR and produce… |
| `vite-patterns` | Vite build tool patterns including config, plugins, HMR, env variables, proxy setup, SSR, library mode, dependency pre-bundling, and build… |
| `vue-patterns` | Vue.js 3 Composition API patterns, component architecture, reactivity best practices, Pinia state management, Vue Router navigation, and Nuxt SSR… |
| `web-perimeter-owasp-2025-audit` | Passive, non-destructive web perimeter security auditing mapped to OWASP Top 10:2025 surface leads, CDN Unkeyed Header Web Cache Poisoning… |
| `windows-desktop-e2e` | E2E testing for Windows native desktop apps (WPF, WinForms, Win32/MFC, Qt) using pywinauto and Windows UI Automation. |
| `workspace-surface-audit` | Audit the active repo, MCP servers, plugins, connectors, env surfaces, and harness setup, then recommend the highest-value ECC-native skills,… |
| `x-api` | X/Twitter API integration for posting tweets, threads, reading timelines, search, and analytics. |
| `yoruba-localization-testing` | Test Yoruba (yo) and English bilingual interfaces for tone marks, underdots, Unicode normalization, translation fallback, and accessibility. |
