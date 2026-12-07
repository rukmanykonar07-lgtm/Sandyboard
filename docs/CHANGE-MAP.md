# Sandyboard change map

This is the human-readable project map and conversation-to-code ledger. Add a row for each implementation request and update the commit links after every commit. Keep this file in Git so it survives chat compaction and handoffs.

## System map

```mermaid
flowchart LR
  Parent[Parent mobile portal]
  Home[Home and attendance]
  Syllabus[Shared syllabus progress sheet]
  Catalog[Textbook topic catalog and term plan]
  Matcher[Diary topic suggestions and review]
  Reports[Reports and assessments]
  Fees[Fee ledger, invoices and receipts]
  UPI[UPI intent handoff]
  Supabase[(Supabase: published records and confirmed payments)]
  Centre[Centre/admin confirmation]

  Parent --> Home
  Parent --> Reports
  Parent --> Fees
  Home --> Syllabus
  Syllabus --> Catalog
  Diary[Teacher diary] --> Matcher
  Catalog --> Matcher
  Matcher --> Syllabus
  Reports --> Syllabus
  Home --> Supabase
  Reports --> Supabase
  Fees --> Supabase
  Fees --> UPI
  UPI --> Centre
  Centre -->|confirms and records settlement| Supabase
```

## Conversation and commit ledger

| User request / milestone | Implementation area | Commit |
|---|---|---|
| Set up parent portal screens and real data access | Expo Router mobile app, Supabase schema, auth and parent data services | `81356b5` — initial app upload |
| Put app folders at repository root and prepare the GitHub project | Repository layout and root docs | `fd8d8ac` — move project files to repository root |
| Refine report results, remarks, syllabus coverage and quarterly fees | Parent reports, home labels, fee sample data and Playwright coverage | `f7743b9` — polish report detail views; `ceb0ad6` — refine parent reports and fee schedule |
| Correct syllabus percentages, term grouping and shared syllabus detail view | Shared syllabus math and sheet, report term selector, Supabase term migration, E2E checks | `30cc3e4` — align syllabus progress and group results by term |
| This request: fix period-bar scale, rename Home progress heading, distinguish remaining from overdue, improve receipt and add UPI handoff | `ParentHomeScreen.tsx`, `SyllabusDetailSheet.tsx`, `ParentFeesScreen.tsx`, parent E2E specs | `38f7687` — clarify fee states and payment flow |
| Follow-up alignment: make the sample invoices match the requested ₹3,250 overdue and ₹3,500 upcoming balance | `demo-fees.ts`, fee E2E spec | `b2c30f4` — align sample fees with overdue and upcoming states |
| Latest request: fix syllabus ratio, show topic lists by term, remove assessment type filters, add overdue/pre-pay choices, ring for unread announcements, and validate the uploaded Gravitation topic file | `SyllabusDetailSheet.tsx`, parent home/reports/fees, `syllabus-engine.ts`, sample catalog, E2E specs and syllabus docs | `6751f7e` — correct syllabus topic progress and parent payment filters; `2b86117` — correct textbook section labels; `f97910d` — update change map |
| Current request: build the syllabus tracking engine, real teacher plan/review flow, persistent read receipts, fake class scenarios, and test/fix edge cases | shared `packages/syllabus-engine`, syllabus Supabase migrations and Edge Function, teacher syllabus screen, parent home syllabus/read-receipt services, and Playwright fixtures | Implemented in the working tree; Supabase migration/deployment still needs project access |
| Current follow-up: inspect the connected Supabase project, use the Expo integration, add durable agent instructions, and resume unfinished engine work and verification | `AGENTS.md`, this change map, `docs/SYLLABUS-ENGINE.md`, syllabus engine, Expo mobile app and Supabase project | Added durable instructions and corrected backend docs. Mobile TypeScript, worker type-check, and Expo web export passed; Playwright remains unverified because its web server stalled before tests started. Remote inventory found an empty database and migration-history drift |
| Create a full project handoff from the pasted chat and current repository/tool state | `docs/HANDOFF.md`, `AGENTS.md`, this change map | Recorded product requirements, architecture, completed/partial work, live Supabase inventory and drift, Graphify outputs, connector/skill visibility, Git status, verification evidence and prioritized roadmap. No app/database behavior changed |
| Build the missing teacher portal experience and open its demo | `apps/mobile/app/teacher/index.tsx`, `apps/mobile/app/_layout.tsx`, `apps/mobile/src/features/teacher/TeacherPortalScreen.tsx`, `SignInScreen.tsx`, README | Added a local-only teacher workspace demo with daily schedule, attendance, reviewed typed/simulated-voice draft, student lookup/remarks, requests, announcements, self-attendance, history, and syllabus navigation. TypeScript passed. A user screenshot showed “Unmatched Route” at `/teacher/index`. Refreshed Expo Router types show the canonical URL for `apps/mobile/app/teacher/index.tsx` is `/teacher`; the sign-in demo link and README now use that URL. Visual confirmation is still blocked by the saved browser-origin denial. |
| Update the teacher Graphify view with the new workspace | `outputs/04-Teacher-Workspace-Implementation-Status.md`, `outputs/graphify-out/`, `work/release-package/graphify/` | Added a sourced implementation addendum and merged 12 teacher-demo concepts, 20 links, and one local-only review-flow hyperedge into the existing requirements graph. Reclustered with descriptive communities: 53 nodes, 67 edges, 8 communities. `graphify diagnose multigraph` reports no missing/dangling endpoints, self-loops, or duplicate edges. Packaged HTML/JSON/report were refreshed. Browser still blocks localhost inspection, so the visible runtime error remains unknown. |
| Reshape the teacher experience into two focused pages | `apps/mobile/app/teacher/index.tsx`, `apps/mobile/src/features/teacher/TeacherTwoPageScreen.tsx`, README | Replaced the route’s primary screen with **Daily update** (whole-note editor, editable attendance/diary/syllabus/homework/private-note previews, include/skip, manual entry, confirmation/loading state) and **My workspace** (staff check-in, activity history, leave request, announcement read/reply). TypeScript passed. This remains a local demo: the note organizer uses deterministic local rules, not AI; all writes are in-memory and do not reach Supabase; voice capture/transcription is not wired. Syllabus topic progress remains teacher-reviewed in the existing syllabus screen. |

## Decisions and source of truth

- Syllabus coverage percentage is `distinct completed topics / distinct topics selected for the chosen term`; the parent detail bar uses the same overall ratio shown in its label.
- Recent coverage is a separate date-range count. It never changes the overall progress bar or percentage.
- The fee payment sheet separates overdue invoices from upcoming invoices labelled “Pre-pay”.
- Assessment results are filtered by term only; each result still says whether it was a test or an exam.
- The sample Gravitation catalog's seven chapter-outline headings were compared with the [official Balbharati Science Part 1 textbook](https://books.ebalbharati.in/pdfs/1003000265.pdf). Its 17 atomic tracking topics are a proposed Sandyboard breakdown, not official numbered topics.
- Fee colors describe the invoice state: settled/paid is green, remaining balance is blue, and only amounts past their due date are red.
- Opening a UPI app is not proof of payment. Only a settled payment recorded by the centre can reduce the fee balance or produce a confirmed receipt.
- UPI requires centre-specific payee details. The current preview reads `EXPO_PUBLIC_CENTRE_UPI_VPA` and optional `EXPO_PUBLIC_CENTRE_UPI_NAME`, and intentionally blocks payment without a valid VPA. These build-time values are suitable only for a single-centre preview. Before multi-centre production use, move payment destinations to organization-scoped Supabase settings with admin-only updates.

## Updating this map

For each user request, record a short request summary, affected files or services, validation performed, and resulting implementation commit hash. Keep user-message summaries concise and do not copy private credentials or personal data here. The entries above cover the user-facing commits currently in this repository; routine documentation-only edits are visible in Git history.

Latest recorded validation: mobile TypeScript and Deno worker type-check passed; `npx expo export --platform web --output-dir .expo/verification-export --no-minify --max-workers 1` bundled all routes. Chromium installation completed. A fresh `npm run verify:app` reached Playwright but stalled before the web server/test run became available; the suite is not verified in this session. The 18-test suite covers realistic diary edge cases, unique topic calculations, uncertain and partial suggestions, retry/idempotency, parent progress, and teacher plan, review, and typed-diary flows.

## Live backend inventory — 2026-12-07

- Supabase project `Sandyboard` (`pllvfzmhrixthtvammcq`) is `ACTIVE_HEALTHY` on PostgreSQL 17.
- The live `public` schema has 21 tables. Exact counts for all 21 are zero; RLS is enabled on every listed table. `auth.users`, Storage buckets, and Storage objects also have zero rows.
- Three public functions exist: `get_parent_assessment_report`, `get_parent_assessment_terms`, and `get_parent_assessment_units`. There are no public views and no deployed Edge Functions.
- Nine remote migration records are present. The local syllabus engine and Gravitation seed migrations (`20261207130000` and `20261207140000`) are absent remotely.
- Three related remote migration IDs differ from the local filename prefixes: `fees_and_assessment_units` (remote `20261206101542`, local `20261206110000`), `parent_assessment_unit_details` (remote `20261206101545`, local `20261206153000`), and `restrict_parent_assessment_unit_rows` (remote `20261206104034`, local `20261206170000`). Reconcile these before any migration push; no remote writes have been made.
