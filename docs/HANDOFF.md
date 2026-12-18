# Sandyboard — complete project handoff

**Prepared:** 2026-12-07 (Asia/Kolkata)  
**Repository:** `https://github.com/rukmanykonar07-lgtm/Sandyboard`  
**Local checkout:** `C:\Users\acer\Documents\Codex\2026-12-03\can-x20\sandyboard`  
**Branch at handoff:** `codex/syllabus-topic-progress`, tracking `origin/codex/syllabus-topic-progress`  
**Purpose:** Durable project context for continuing work across chats and context resets. Read this with `AGENTS.md`, `BUILD-PLAN.md`, `docs/CHANGE-MAP.md`, and the feature notes linked below.

---

## 1. Executive status

Sandyboard is intended to be a real, multi-role coaching-class management product that gives parents clear academic and fee information while reducing administrative work for teachers and class owners.

The current codebase is an Expo/React Native app for the parent mobile experience, with a small teacher syllabus planning/review experience, a Supabase/Postgres schema and service layer, a shared syllabus-matching package, and a background Edge Function draft. It is not yet a complete production app. The admin portal is not implemented, most teacher workflows are not implemented, and the syllabus engine migration/worker are not deployed to the connected Supabase project.

### Current state at a glance

| Area | State |
|---|---|
| Parent Home | Implemented in Expo Router; reads the parent home service and has labeled fictional sample mode |
| Parent Diary | Dedicated mobile screen exists; calendar, week selection, lessons and homework are in the app |
| Parent Reports | Dedicated screen/data service exists; term-based assessment and progress UI is in the app |
| Parent Fees | Dedicated screen/data service and payment-intent preview exist; settlement still requires trusted confirmation |
| Teacher portal | Only syllabus planning/review and typed sample diary path are implemented; attendance, full diary, remarks, requests, history, announcements, voice capture and teacher self-attendance remain |
| Admin portal | Not implemented; responsive desktop/mobile admin experience remains a major product milestone |
| Syllabus engine | Shared rules, teacher plan/review UI, queue migration/worker draft, sample catalog and fake scenarios exist locally; not live in Supabase |
| Live Supabase | Project is active; existing 21 public tables are empty; syllabus tables and worker are absent; migration history needs reconciliation |
| Verification | Mobile TypeScript, worker Deno check and Expo web export passed in the latest recorded check; latest full Playwright rerun stalled before the web server/test run. An earlier run recorded 18 passing tests, but the latest tree still needs a clean rerun |
| Graphify | Existing output is a graph of the three requirements docs, not the app code; generated 2026-12-04 and stale relative to the engine work |
| Cloudflare | Account connection is present; web deployment target/output mode is not decided or deployed |
| Expo EAS | Expo SDK is in the app; there is no EAS project ID in `apps/mobile/app.json`, so this checkout is not tied to an EAS build project |

**No production database writes were made during the last Supabase inventory.** Do not apply pending migrations until the remote/local migration-history discrepancy is understood.

---

## 2. Product goal and agreed experience

### Why Sandyboard exists

Parents often pay for tuition while receiving little visibility into attendance, lessons, syllabus progress, results, remarks, or fees. Class owners and managers spend time tracking staff and students, handling leave, collecting fees, and repeatedly contacting families. Sandyboard should make this information clear and timely, and make everyday class operations simpler.

### Portals and devices

- **Parents:** mobile-first iOS and Android app.
- **Teachers:** mobile-first iOS and Android app.
- **Class owner/admin:** responsive desktop and mobile portal.
- All portals use one organization-scoped backend. A parent only sees linked learners, a teacher only sees assigned classes, and an admin only sees their organization.

### Parent portal decisions

The four parent areas are Home, Diary, Reports and Fees.

- **Home:** an approachable, data-aware greeting/hero; clear learner/sibling selection; attendance gets strong prominence; weekly attendance with present/absent indicators; monthly calendar only when requested; a simple monthly explanation; today's subjects/lessons/homework; term syllabus progress; recent remarks and announcements; relevant actions lead to full details. Missing information must read as not posted/no data, not as fabricated zeroes.
- **Diary:** a compact week-first view. Parents can open the full month calendar when wanted. A selected day shows published lessons and homework. A missing diary entry is not proof that class did not happen.
- **Reports:** assessment results are filtered by term (Term 1–4), not a separate test/exam filter. Each result still identifies whether it was a test or exam. Latest results appear first; View all and past-result comparison use a consistent, clean detail sheet. Remarks are chronological and distinguish their content without reducing them to a simplistic good/bad label. Progress by subject should show syllabus/topic progress, not unrelated batch/average bars.
- **Fees:** plain-language billed/paid/remaining/overdue states; paid green, remaining blue, overdue red with clear warning label. The example fixture used ₹3,250 overdue and ₹3,500 remaining. Receipts should look like receipts and be available after confirmation. Payment offers overdue first, then “Pre-pay”. UPI deep linking may prefill amount/payee, but leaving the UPI app is not proof of payment and cannot settle the invoice.
- **Motion and notifications:** animation should make state changes legible and support reduced motion. An unread announcement/alert may use a repeated ringing visual for a fixed time while the app is open; no sound. Stop ringing once read. Read state should persist per guardian.

### Teacher portal decisions

The original intended teacher Home includes text or held/tapped voice capture that builds a structured draft from everyday speech. The teacher reviews/edits attendance, lessons/homework and remarks before upload. Attendance defaults unmentioned students to present; the teacher marks absences, can search, undo selections and confirm. Pending uploads need visible retry/pause/edit states, and published records need an audit trail.

Other requested areas include attendance, class diary, student lookup/details, remarks, leave/other requests to admin, teacher work history grouped by date/week/month, teacher self-attendance, and announcements/alerts. **Only the syllabus plan/review screen is currently implemented in the teacher route.** Voice transcription, PDF/OCR extraction and the other teacher sections are not complete.

### Admin portal decisions

Admin requirements include organization-wide and standard/batch dashboards, faculty attendance and diary completion, syllabus coverage and alerts, student attendance/performance, enrollment/export, timetables, announcements, leave/request handling, and a fee collection/recovery workflow with overdue/grace/recovery status and reminder cadence. **The admin portal has not been implemented.**

### Syllabus progress rules

The user clarified that “units” were not useful as a parent-facing syllabus measure. Progress must be based on textbook topics selected for the active term and confirmed as taught:

```text
rounded percentage = distinct accepted completed selected topics / distinct selected topics × 100
```

Examples: 6/10 = 60%, 5/9 = 56%, 7/12 = 58%. In-progress topics stay in the denominator and do not count as complete. Recent activity is shown separately. Repeated diary evidence must not double-count a topic. A zero-topic plan means “No syllabus shared,” not 0%.

The teacher chooses topics for a term and publishes a versioned plan with a start date. Plans are immutable once published; changes create a version. Diary evidence is retained independently so out-of-plan teaching can be reviewed and matched after a new plan is published. Do not infer term boundaries from the calendar or silently change a published plan.

Three responsibilities must remain separate:

1. **Language/matching:** proposes subject, topic, event type, quote/span, explanation and confidence from diary language.
2. **Academic source of truth:** knows the correct standard, subject, book, chapter, topic and term plan.
3. **Calculation:** counts only distinct selected topics with accepted teaching evidence.

AI confidence never publishes progress on its own. Revision, practice, homework, tests, future plans, partial teaching and unclear text do not automatically complete topics. Uncertain results go to teacher review. Confidence thresholds must be calibrated on real diaries before any automatic acceptance is broadened.

---

## 3. Architecture and engineering choices

### Chosen stack

- **Mobile:** Expo SDK 58, React Native 0.88, React 19, TypeScript 6, Expo Router, TanStack Query, Supabase JS, SecureStore, Reanimated, SVG, Lucide React Native, Inter fonts.
- **Admin web:** React + TypeScript responsive web app is the direction in `BUILD-PLAN.md`; it is not present in the current `apps/` workspace yet.
- **Backend:** Supabase Auth, PostgreSQL, RLS, SQL migrations and TypeScript/Deno Edge Functions.
- **Native builds:** Expo EAS is planned; EAS project has not been configured in this app config.
- **Web hosting:** Cloudflare is connected as an account, but the web deployment target needs a decision. The prior discussion recommended connecting Cloudflare early for preview/staging and waiting for production deployment until the portals are ready. Expo SDK 58 web output mode must be chosen (Cloudflare Workers vs a static Pages output) before relying on deployment assumptions.
- **Source control/CI:** GitHub repository exists; GitHub connector status is present but no scopes were reported by the permissions inspection. The branch is pushed, while current working-tree changes are uncommitted.
- **Analytics:** PostHog connector exists; there is no confirmed PostHog app integration in the mobile dependency list. Keep learner names, grades, scores, attendance and payment details out of analytics properties/session replay.

### Data/security rules

- Every business record is organization-scoped.
- Role authorization comes from server-controlled membership records, not user-editable profile metadata.
- RLS is enabled on exposed tables; test both allowed and denied access for guardian, teacher, admin and cross-organization access.
- Store money as integer minor units (paise for INR). Invoice, payment intent/attempt, provider confirmation, refund/credit and receipt are distinct states.
- Never expose Supabase service-role keys, worker secrets, model keys or payment secrets in mobile code or public environment variables.
- A payment app handoff does not settle a fee. Only a verified trusted confirmation updates balance and receipt.
- Preserve audit events for important edits; do not silently overwrite confirmed attendance or payments.
- Use synthetic data for local previews and tests. Never use real children’s information as fixtures.
- Loading, empty, retry, error, offline and duplicate-submit paths are product behavior, not optional polish.

Kubernetes, microservices and RAG are deliberately deferred. The initial scale and product do not justify operating them; use managed Supabase until measured requirements change.

---

## 4. What is implemented in the repository

### Parent app

Routes under `apps/mobile/app/(parent)/` are Home, Diary, Reports and Fees. The screens/services/types are organized under `apps/mobile/src/features/`.

- Home has attendance detail, syllabus detail, learner switching, announcement/remark content and demo sample handling.
- Diary has a week-first selection flow and a calendar that can be opened on demand.
- Reports have term assessment/progress behavior and demo records.
- Fees have calculations, a service and UI including overdue/prepay choices and UPI intent behavior. Treat sample/test state separately from verified production payment state.
- Sample records are explicitly labeled and intended to stay local to development mode.

### Syllabus engine and teacher slice

- `packages/syllabus-engine/src/index.ts`: shared domain rules for diary event classification, evidence decisions, suggestions and unique-topic calculation.
- `apps/mobile/src/features/syllabus/TeacherSyllabusScreen.tsx`: teacher syllabus plan creation/publishing and suggestion review path.
- `apps/mobile/src/features/syllabus/syllabus-demo-data.ts`: synthetic class and diary edge cases.
- `apps/mobile/src/features/syllabus/catalogs/MH_SSC_Standard10_SciencePart1_Chapter01_Gravitation.json`: current sample textbook catalog.
- `supabase/migrations/20261207130000_syllabus_engine.sql`: intended catalog, immutable term plans, queue, evidence, read receipts, view/RPCs and RLS.
- `supabase/migrations/20261207140000_seed_gravitation_catalog.sql`: test catalog seed.
- `supabase/functions/process-syllabus-jobs/index.ts`: background diary processing worker draft.

The sample dataset was checked against the official Balbharati Science Part 1 Chapter 1 outline. Seven broad chapter-outline headings align with the book. The 17 atomic items are Sandyboard's proposed tracking topics, not official numbered syllabus topics. Weightlessness in space and gravitational waves are marked as supplementary callouts. More textbook data is required for other standards, subjects, languages and terms.

### Tests and checks

- E2E specs: `e2e/parent-home.spec.ts`, `e2e/parent-reports.spec.ts`, `e2e/parent-fees.spec.ts`, `e2e/syllabus-engine.spec.ts`.
- The 18-test suite covers progress math, diary classification, exact/semantic suggestion guardrails, duplicates/retry, out-of-plan topics, batch isolation, parent detail and teacher planning/review sample flows.
- Scripts are in root `package.json`: `typecheck:mobile`, `test:e2e`, `verify:parent-web`, and `verify:app`.
- Earlier conversation recorded a passing 18-test `npm run verify:app`. In the most recent session, TypeScript and Deno worker checks passed and `npx expo export --platform web --output-dir .expo\verification-export --no-minify --max-workers 1` bundled the web routes. Chromium was installed. A fresh Playwright run stalled before tests started because the configured local web server was not reachable. Therefore current full E2E status is **not freshly verified**.
- Browser E2E is Expo Web/Chromium. It does not prove native iOS/Android behavior, live Supabase RLS, Edge scheduling, role access or provider payments.

---

## 5. Live Supabase inventory and deployment blocker

Project used for the inspection: **Sandyboard**, ref `pllvfzmhrixthtvammcq`, region `ap-northeast-1`, status `ACTIVE_HEALTHY`, PostgreSQL 17.

### Existing live data/schema

Live `public` tables (all had exact row count 0; RLS enabled):

`organizations`, `profiles`, `organization_memberships`, `learners`, `guardian_links`, `batches`, `learner_enrollments`, `subjects`, `batch_subjects`, `class_sessions`, `attendance_records`, `diary_entries`, `remarks`, `announcements`, `audit_events`, `syllabus_units`, `assessments`, `assessment_scores`, `fee_invoices`, `fee_payment_events`, `fee_extension_requests`.

Additional checks: `auth.users` has 0 users; Storage has 0 buckets and 0 objects. Three public functions exist: `get_parent_assessment_report`, `get_parent_assessment_terms`, and `get_parent_assessment_units`. There are no public views and no deployed Edge Functions. The new curriculum catalog / topic plan / syllabus job / evidence tables are absent.

### Migration history drift

There are 11 local migration files and 9 remote migration records. The two local syllabus migrations (`20261207130000_syllabus_engine.sql`, `20261207140000_seed_gravitation_catalog.sql`) are not applied remotely.

Three earlier migrations have a version mismatch between local names and the remote history:

| Migration | Remote version recorded | Local file version |
|---|---:|---:|
| fees and assessment units | `20261206101542` | `20261206110000` |
| parent assessment unit details | `20261206101545` | `20261206153000` |
| restrict parent assessment unit rows | `20261206104034` | `20261206170000` |

Other remote versions were recorded at `20261206084438`, `20261206084450`, `20261206084453`, `20261206084455`, `20261206084643`, and `20261206190527`. Compare actual migration SQL and live schema before changing history. Do not blindly run `db push`, mark migrations applied, reset, or rename files: a wrong reconciliation can hide drift or rerun DDL. No remote writes have been made in the inventory session.

### Connector vs local CLI distinction

- Supabase account connection was verified. During the previous tool session, the Supabase MCP exposed project/table/migration/SQL tools and the live inventory above was run read-only.
- In the current handoff-writing turn, the permission record still shows a Primary Supabase connection with 12 scopes, including project/database read/write and Edge Function read/write, but the actual Supabase namespace is not currently present in the callable tool list. Recheck tools before claiming live access; an account connection does not guarantee tools are exposed in every turn.
- The local Supabase CLI is installed (`3.5.0`), but no CLI access token is present, and this checkout has no `supabase/.temp/project-ref`. This is separate from MCP access.
- `apps/mobile/.env.local` is read by Expo and contains the configured public Supabase URL/publishable key; never print or copy its values into chat/docs. A publishable client key is not a service-role credential.

### Safe deploy sequence

1. Inspect/reconcile the three mismatched historical migration versions using the live schema and exact SQL. Keep the database unchanged until there is a clear non-destructive reconciliation plan.
2. Review the new syllabus migration for dependencies, constraints, RLS, grants, security-definer functions and views. Use Supabase/Postgres skills before database edits.
3. Apply the schema and seed to the intended project only after the migration history is correct; verify tables, seed count (17), policies, view/RPC and queue functions.
4. Deploy the Edge Function and test job claim/success/retry/dead-letter paths. Store `SYLLABUS_WORKER_SECRET` in Supabase Dashboard secrets, not source control. `OPENAI_API_KEY` is optional for semantic suggestions; model confidence must never publish evidence by itself. Supabase injects URL/service-role credentials inside the function environment.
5. Add a scheduled POST to the worker with `x-worker-secret`; verify batching and retry. Check least privilege and logs.
6. Create synthetic tenant/users only in an agreed non-production test environment, then test guardian, teacher, admin and cross-tenant allow/deny paths. Existing project currently has no Auth users or domain data.

See `docs/SYLLABUS-ENGINE.md` for product rules and worker details.

---

## 6. Graphify inventory and change tracking

Two identical Graphify output copies are present:

- `../outputs/graphify-out/GRAPH_REPORT.md`, `graph.json`, `graph.html`, sidecars and `GRAPH_HEALTH.txt`.
- `../work/release-package/graphify/GRAPH_REPORT.md`, `graph.json`, `graph.html` and selected sidecars.

The generated graph copies matched exactly when checked. They represent **three product documents** in the `outputs/` folder: PRD, TRD and app-building/actions specification. The graph report says 41 nodes, 47 links, 3 hyperedges and 10 communities; 10 links are inferred. It notes 20 weakly connected concepts. The health output reports no missing endpoints, dangling edges, self-loops or duplicate endpoint pairs in the saved graph. The graph was generated 2026-12-04 and does not include the current implementation/code or all subsequent product decisions.

The main output's `.graphify_root` points at the `outputs` document folder. Graphify is a local skill/tool workflow, not a cloud connector. User intent is to use Graphify as the durable conversation/change map for requests and commits. `docs/CHANGE-MAP.md` currently provides a Mermaid system map and request-to-code ledger, but it does not yet record every user message and every implementation detail. Update that ledger for meaningful changes and link commits. When the code and current docs stabilize, rebuild a code+docs graph for the Sandyboard repository in a dedicated output path; preserve the requirements-doc graph as a separate source graph and avoid ingesting `.env`, credentials, generated build output or `node_modules`.

---

## 7. Connector, plugin and skill inventory

Statuses below distinguish a saved account connection, a tool namespace exposed in this turn, and a local skill file. They are not interchangeable.

### Account connections inspected

| Service | Observed status | What it is useful for | Current limitation |
|---|---|---|---|
| Supabase | Primary account connection found; 12 recorded scopes include project/database read/write and Edge Function read/write | Inspect schema/data, migration history, SQL, functions, security and deploy work | Tools were exposed and used in the prior inspection turn, but are not exposed in the current handoff-writing turn. CLI is separately unlinked/no token. |
| Cloudflare | Primary account connection found; broad Cloudflare scopes recorded | Account/Worker/Pages inspection and eventual preview/staging deployment/security review | No Cloudflare deployment has been made. Decide Expo Web output mode and Worker vs static hosting first. Tool namespace not currently exposed. |
| PostHog | Primary account connection found; analytics project scopes recorded | Aggregate usage/funnel/error/feature-flag analysis after instrumentation | App does not have confirmed PostHog client integration; no production learner data should enter analytics. Tool namespace not currently exposed. |
| GitHub | Primary connection found, 0 scopes recorded in the permission check | Repository/issue/PR actions when GitHub tools are actually available | A local Git remote and pushed branch exist. Current GitHub tool namespace is not exposed; connection scope record is empty, so recheck before PR actions. |
| Expo | Expo SDK/toolchain is in the repository. Expo build/device/observe tools were visible during a previous session. Current permission lookup says Expo app is not installed, and no Expo namespace is exposed in this turn. | Official Expo documentation; EAS builds, simulators, device automation, release/observe tools when available | `extra.eas.projectId` is missing from `apps/mobile/app.json`; no app-linked EAS build or native device verification recorded. |

The Supabase, Cloudflare and PostHog app permission default observed was “Allow low-risk actions”; connector access still depends on which tool namespace the runtime exposes. Avoid putting secrets in tool arguments or docs. Cloudflare permissions are broad; use project/account scopes only where needed.

### Skills and plugins

| Skill/plugin | Availability evidence | Intended Sandyboard use / guardrail |
|---|---|---|
| Supabase skill | Local file exists at `C:\Users\acer\.agents\skills\supabase\SKILL.md` | Any Supabase/Auth/Storage/Edge/MCP task. Check current docs, inspect schema first, maintain RLS, never expose service-role keys. |
| Supabase Postgres Best Practices | Local file exists at `C:\Users\acer\.agents\skills\supabase-postgres-best-practices\SKILL.md` | Load before SQL/migrations/RLS/indexes/functions/triggers/jobs; use for both performance and security. |
| Graphify | Local file exists at `C:\Users\acer\.codex\skills\graphify\SKILL.md` | Query an existing graph before codebase relationship questions; update/rebuild separate requirement/code graphs; maintain auditable extracted/inferred links. |
| UI UX Pro Max | Local file exists at `C:\Users\acer\.agents\skills\ui-ux-pro-max\SKILL.md` | Interface design/review: hierarchy, layout, type, palette, accessibility, interaction, charts, motion and responsive behavior. |
| Impeccable | Local file exists at `C:\Users\acer\.agents\skills\impeccable\SKILL.md` | Per user's preference, use it as a design critique/review pass after a screen is implemented, not as the sole screen-generation method. |
| Karpathy Guidelines | Local file exists at `C:\Users\acer\.agents\skills\karpathy-guidelines\SKILL.md` | Keep code changes small, explicit and verifiable; avoid unsupported assumptions and unnecessary complexity. |
| Expo skills | Expo skill pack was available in a previous tool catalog; `expo-design-system` and `expo-web-to-native` skill files exist in the local plugin cache | Use Expo design-system guidance for reusable theme/tokens, and web-to-native guidance only if migrating web UI to native. This app is already RN-first; do not blindly apply a web migration playbook. |
| Cloudflare skills | Cloudflare skill pack was listed in the available skill catalog: Workers, Wrangler, web performance, security-related guidance | Use for deployment architecture, Wrangler, Worker implementation and security once the hosting target is chosen. Exact separate `cloudflare-security-audit` skill path was not found in the current filesystem check. |
| ECC | ECC plugin/skill catalog is available and includes React Native, React, accessibility, E2E, security, database migration, Postgres, design system and browser QA skills | Select relevant skills per task; do not load/use unrelated entries. |
| Matt Pocock Skills | User previously reported installing this plugin globally. The corresponding skill paths were available in an earlier session, but are not listed in the current compact skill catalog. | Use code review, domain modeling, bug diagnosis and testing skills when they are available; verify availability before claiming invocation. |
| Superpowers | User previously reported installing this plugin globally. Availability varies with the current skill catalog. | Use relevant engineering workflow guidance when exposed; don't claim it ran if it was not loaded. |
| Apple Design Skill | User previously shared `dickwu/apple-design-skill`; installation was discussed, but current installed status was not verified. | Could guide iOS micro-interactions if installed; do not assume it is active. |
| Impeccable/UI tool connectors | Skills are available locally; a dedicated design app/plugin is not confirmed in the active tool list | Skills are workflow instructions, not direct access to external apps. |

### Tools actually used in the recent work

- Supabase MCP: project listing, table inventory with RLS/columns, migration history, read-only SQL counts and object/function inventory, Edge Function listing.
- Expo CLI: app typecheck through the package script, `deno check`, web export, Playwright Chromium install. Expo integration tool list was inspected but no EAS build was run.
- Playwright: test listing and attempted full verification; latest run stalled before test execution.
- Chrome DevTools: inspected open preview and Supabase dashboard tabs in earlier work; the dashboard was at sign-in then, so it did not verify database state (later Supabase MCP access did).
- Graphify: existing generated report/graph was inspected; no graph rebuild was run during the latest changes.
- Plugin manager: checked connection records and scopes. No secrets were read into this document.

---

## 8. Repository map and key files

| Path | Purpose |
|---|---|
| `AGENTS.md` | Rules for future coding sessions and latest project state; update after meaningful work |
| `BUILD-PLAN.md` | Product/engineering architecture, build order, security rules and acceptance scenarios |
| `MOBILE-README.md` | Mobile app overview and local start notes; some text about “project not linked” refers to local CLI, not the connected MCP account |
| `docs/HANDOFF.md` | This full durable handoff |
| `docs/CHANGE-MAP.md` | Mermaid product/system map and conversation-to-code/commit ledger |
| `docs/SYLLABUS-ENGINE.md` | Syllabus tracking math, matching rules, deployment steps and limits |
| `apps/mobile/app/` | Expo Router screens and navigation |
| `apps/mobile/src/features/home/` | Parent Home, attendance and syllabus detail, fixtures and services |
| `apps/mobile/src/features/reports/` | Parent results/progress screen, service and types |
| `apps/mobile/src/features/fees/` | Fee screen, calculation, types, service and demo fee data |
| `apps/mobile/src/features/syllabus/` | Teacher plan/review screen, catalog and demo diary cases |
| `apps/mobile/src/lib/` | Supabase client and generated DB types |
| `packages/syllabus-engine/src/index.ts` | Shared engine rules |
| `supabase/migrations/` | 11 local SQL migrations, including two pending syllabus migrations |
| `supabase/functions/process-syllabus-jobs/` | Background syllabus worker |
| `e2e/` | Playwright browser scenarios |
| `outputs/graphify-out/` | Existing requirements-only Graphify report, JSON and visualization |
| `work/release-package/graphify/` | Duplicate release copy of requirements graph output |
| `outputs/parent-portal-prototype/` | Older HTML prototype, kept as a visual/reference artifact, not the production app |

Root scripts: `npm run mobile`, `npm run mobile:web`, `npm run typecheck:mobile`, `npm run test:e2e`, `npm run verify:parent-web`, `npm run verify:app`.

---

## 9. Git and change history

The checked-out branch was `codex/syllabus-topic-progress`, tracking the same named origin branch. The last recorded commits included:

- `0017566` — Map syllabus catalog accuracy correction (HEAD at inspection)
- `2b86117` — Correct Gravitation catalog section labels
- `f97910d` — Record syllabus progress implementation
- `6751f7e` — Fix syllabus topic progress and parent payment filters
- `3f2e2c2` — Record syllabus progress implementation on branch history
- `f24d4df` — Fix syllabus topic progress and parent payment filters on main history
- `b2c30f4` — Align sample fees with overdue and upcoming states
- `deddc20` — Record fee sample alignment in change map

The working tree had substantial uncommitted work at handoff: parent Home and services, syllabus catalog/engine/type updates, teacher syllabus route and sample scenarios, shared package, Edge Function, pending migrations, Expo Metro/workspace config, E2E specs, README/docs, and this handoff. Inspect `git status` before editing, committing, resetting, switching branches or pushing. Do not discard the user's changes. `docs/CHANGE-MAP.md` has older milestones/commit mappings.

---

## 10. Remaining work — recommended order

### A. Stabilize local verification and inspect current implementation

1. Diagnose why Playwright's `webServer` cannot start/reach `http://127.0.0.1:8082` in the current environment. Expo web export itself succeeded, so use the failing server-start details rather than changing import paths speculatively.
2. Run `npm run verify:app` on the exact current tree and record the actual count/results. Fix discovered defects and rerun. Include subject/term ratios, duplicate diary evidence, partial/revision/homework/test/future/out-of-plan statements, two batches, late term publication/backfill, duplicate retries, no plan, pending review and model-invented quote/topic rejection.
3. Review actual animation/read receipt behavior, teacher controls and parent screens on a native device/simulator when Expo/EAS access is genuinely available. Web E2E is not native proof.
4. Review current uncommitted changes for TypeScript, Metro workspace, data boundary, error/empty states and accidental secrets. Update `AGENTS.md` and `docs/CHANGE-MAP.md` with evidence/results.

### B. Reconcile and deploy the syllabus backend safely

1. Read all 11 local migrations and compare the affected statements with the live Supabase schema/history; resolve the three timestamp conflicts without resetting or rerunning DDL.
2. Review syllabus migration security: every exposed table RLS, policies scoped by organization/assignment/guardian link, least-privilege grants, safe views/functions, idempotent seed and worker service-role boundaries.
3. Only then apply the two syllabus migrations. Confirm 17 sample topics and inspect migrations/tables/RLS/functions with read-only SQL.
4. Deploy the worker, configure secrets only through Supabase secret entry, set schedule, and exercise success/retry/dead-letter/idempotency behavior. Test as guardian/teacher/admin and denied cross-tenant actor.
5. Seed only synthetic test fixtures in an agreed test environment. The current live project has zero app/auth records.

### C. Finish real product surfaces

1. Build the rest of the Teacher portal: daily text/voice capture into editable draft, attendance search/absent selection and confirmation, student lookup, remarks, teacher leave/request form, work history, announcement inbox, self-attendance, upload/retry state.
2. Build the full Admin portal responsive on desktop/mobile: faculty/student operations, attendance and diary completion, syllabus coverage/review alerts, timetable, broadcast, request queue, exports and fee ledger/recovery.
3. Complete full syllabus coverage for standards/subjects from source textbook data as the user provides it. Validate edition/language/section details; don't invent official topic numbering.
4. Finish payment provider decision and server-confirmed webhook. The user previously raised a payment gateway (Youpi/UPI PG) as a way to confirm UPI payments, but no provider has been selected or integrated. UPI intent is an app handoff only; don't show “paid” or produce a receipt before verified settlement. Configure tenant-specific owner/payee info and admin confirmation safely.
5. Confirm auth/invitation flow, email delivery, parent-to-learner links, leave/attendance rules, academic year/branch semantics and privacy model before real data.

### D. Delivery and operations

1. Decide web hosting output: Expo web static vs server output, then Cloudflare Pages vs Workers for preview/staging. Deploy staging first; production only after route/error/security checks.
2. Connect app to an EAS project (`extra.eas.projectId`/EAS configuration) and run native iOS/Android smoke checks/builds when appropriate.
3. Instrument PostHog with aggregate, privacy-safe events and no direct student identifiers/sensitive records.
4. Set up GitHub CI for typecheck, lint, unit rules, E2E, DB migrations/RLS tests, and mobile smoke checks. Review branch state before commits or PRs.
5. Rebuild Graphify with two deliberate sources: requirements documents and Sandyboard implementation/docs. Keep `CHANGE-MAP.md` as the readable request/commit ledger and verify graph sources avoid `.env`, build artifacts, dependencies and user data.

---

## 11. Working rules for whoever continues

- Start by reading `AGENTS.md`, this handoff, `docs/CHANGE-MAP.md`, and the feature-specific doc.
- Preserve the existing uncommitted work. Do not reset/rebase/clean or force push without first checking current changes and user intent.
- Separate local implementation, local passing checks, live Supabase schema, live data and production deployment claims.
- Use the Supabase and Postgres skills before schema edits; inspect live state first and test RLS with both allowed and denied identities.
- Use UI UX Pro Max when designing/building/reviewing a screen. Use Impeccable as a separate review pass per the user's preference.
- Use Graphify for architecture/change questions when its graph is current. Rebuild it after significant code changes; the current saved graph is stale and requirements-only.
- Use Expo tooling for Expo documentation/device/build actions when exposed, but check EAS app linkage before billing/building. Do not claim the Expo connector is available just because the Expo SDK is in the repo.
- Never place secrets, service-role tokens, real children’s data or payment credentials in this document, tests, analytics, source control or chat.
- Report validations honestly. A web export, typecheck or fixture test is not proof of production database behavior.

