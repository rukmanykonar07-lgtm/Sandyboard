# Sandyboard agent guide

## Project context

- Sandyboard is a real coaching-class management app, not a static prototype.
- Parent and teacher experiences are mobile-first Expo/React Native. The admin experience must work on desktop and mobile.
- Supabase is the backend for authentication, Postgres data, authorization, and background work. Keep demo fixtures separate from production data.
- Use the existing design language and app architecture. Check the relevant screen and service before adding another implementation of the same behavior.

## Working rules

1. Read `README.md`, `BUILD-PLAN.md`, `docs/CHANGE-MAP.md`, and the relevant feature document before changing behavior.
2. Keep personal information and credentials out of commits, logs, documentation, tests, and chat. Use synthetic test data.
3. For Supabase changes, inspect the live schema and migration history first. Compare live migration versions with local files before applying anything. Keep row-level security enabled and validate access paths for each role.
4. Do not treat a UPI app handoff as payment confirmation. A receipt or balance change requires a verified, persisted settlement.
5. Use Expo and Supabase integrations for supported tasks. Prefer local checks for routine validation; use billable cloud builds or simulators only when needed for the requested verification.
6. Run the relevant verification command after code changes. Report exactly what passed, failed, or could not be checked.

## Durable project notes

- `docs/CHANGE-MAP.md` is the detailed user-request-to-code and validation ledger. Add a concise entry for each meaningful request and update it after implementation and verification.
- Update this `AGENTS.md` after each meaningful work session with the latest status, files/services changed, validation, and remaining blockers. Keep history short here and link to the change map for detail.
- Never claim remote deployment from local migrations, or claim production behavior from fixture-only tests.

## Latest status — 2026-12-07

- The connected Supabase project is `Sandyboard` (`pllvfzmhrixthtvammcq`). It currently has 21 public tables with zero rows, RLS enabled, three public report functions, no views, no Edge Functions, no Auth users, and no Storage buckets or objects.
- The remote migration history contains nine entries. The two local syllabus-engine migrations are not applied. Three fees/assessment migration versions differ between remote history and local filenames; reconcile before deployment.
- The current working tree already contains uncommitted syllabus-engine, teacher-flow, test, and documentation changes. Preserve and review them; do not overwrite them.
- Expo tools are available in this session. The mobile `app.json` has no EAS project ID, so cloud build/monitoring actions are not yet tied to this app.
- This session added this guide and updated `docs/CHANGE-MAP.md` and `docs/SYLLABUS-ENGINE.md` with live Supabase inventory and migration drift findings. No remote database writes were made.
- Added `docs/HANDOFF.md` as the full start-to-finish project record: product requirements, architecture, implementation, Graphify state, connected services/tool visibility, skills, live backend inventory, Git state and prioritized remaining work.
- Current connector permission records confirm Supabase, Cloudflare, PostHog and GitHub account connections, but their service tool namespaces are not present in this handoff-writing turn. The earlier Supabase MCP tool session did perform read-only live inventory. Expo SDK is configured in source; Expo app permission currently says not installed and the Expo tools are not exposed. Check active tools before claiming availability.
- Fresh mobile TypeScript, Deno worker type-check, and Expo web export passed. Playwright browser installation completed, but a fresh end-to-end run stalled before the configured web server became reachable; browser behavior is not verified in this session.
- Next: inspect and fix the Playwright server startup/environment issue, run all 18 E2E tests, review syllabus SQL/worker against live schema and RLS, safely reconcile migration-history drift, then deploy and verify the engine only after migration plan is proven safe.
- Read `docs/HANDOFF.md` for full product history and delivery roadmap; keep this status section concise and update it after each meaningful implementation session.

## Follow-up — 2026-12-07 teacher workspace demo

- The latest live inventory recorded in `docs/HANDOFF.md` supersedes the earlier 21-table/no-syllabus-migration snapshot above: it records the syllabus schema and Gravitation catalog as applied to `pllvfzmhrixthtvammcq`; the worker still is not deployed and there are no Auth users for live teacher testing.
- Added a local-only interactive teacher portal demo at `/teacher/index`: schedule, sample attendance, typed and simulated-voice draft review, student lookup/remarks, requests, announcements, self-attendance, work history, and syllabus navigation. Voice is simulated only; sample teacher actions do not write to Supabase.
- `npm run typecheck:mobile` passed after the route update. E2E tests were not run. A user screenshot showed “Unmatched Route” at `/teacher/index`. The existing Expo process predated the teacher route, so it was restarted from this checkout and is listening on port 8082. Browser access to localhost is still denied by a saved permission, so visual confirmation is pending.
- Remaining: real teacher role-scoped data and writes, actual microphone/transcription, deployed syllabus worker, and end-to-end verification with synthetic records. See `docs/CHANGE-MAP.md`.
- Updated the Graphify requirements graph with a 34-line implementation addendum for the teacher demo: 53 nodes, 67 edges, 8 communities; diagnostic found no missing endpoints, dangling links, self-loops, or duplicates. Both `outputs/graphify-out/` and the release-package graph copy were refreshed.
- The browser origin gate still blocks this session despite the user's authorization message. The user supplied the error screenshot; it shows “Unmatched Route.” The Expo server restart may resolve the stale route table, but the route must be reloaded in the browser to confirm.

## Follow-up — 2026-12-08 teacher two-page flow

- The `/teacher` demo now has two primary pages: **Daily update** and **Check-in**. Daily update has per-student present/absent/add/remove controls; added learners start unmarked and prevent confirmation until explicitly set. It also has the parent diary entry structure with both the in-class note and homework, syllabus review, student remarks, and a separate manual-entry form. Check-in shows sample syllabus progress, expandable date-grouped work history, self-attendance, leave text/document options, and one-time read state within the open demo screen.
- Mobile TypeScript check passed. All actions remain local in-memory preview data; no teacher-authenticated Supabase services/tables are wired to this route. The text organizer is deterministic, not an LLM. The voice control explains that transcription is not connected. Syllabus completion still requires exact topic selection and explicit teacher review in the existing syllabus workflow.
- See `docs/CHANGE-MAP.md` for details. E2E and visual browser checks were not run in this follow-up.
- Prior teacher UI correction: removed the green check-circle and hero dot; copied the parent diary entry’s “IN CLASS” and “HOMEWORK” sections into one preview; renamed the staff-only field and history item to **Remark**; replaced the “Start a manual update” button with a direct manual-entry form below the organized review; and made the organized review collapse into a grey shimmer card while its local preview save runs, then return as an **UPDATED** card. The latest follow-up removes its tilt animation.

## Follow-up — 2026-12-08 attendance and workspace refinements

- Manual attendance now shows three fictional frequent-absence suggestions and a searchable Batch B roster picker ranked by prior absence count. Suggestions and roster counts are sample data; selecting a student leaves their status unmarked. The current-term preview can expand to show its planned topics, with a separate action to open the syllabus tracker for updates.
- Work history now uses separate cards; **View all** reveals search and from/to date filters. The updating summary keeps a soft moving highlight without tilting. Shared portal canvas token changed to `#EAEAEA` for parent and teacher screens.
- `npm run typecheck:mobile` and `git diff --check` passed. Browser visual review was not performed. Teacher attendance, term preview, history, and leave actions are still local demo data and do not write to Supabase. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-08 admin portal preview

- Added `/admin` as a development-only responsive Admin overview preview, entered from the sign-in demo choices. The dashboard uses fictional sample data for metrics, faculty attendance, diary status, requests and syllabus coverage; no Supabase reads or writes occur. Non-demo sessions see an access-not-configured message.
- `npm run typecheck:mobile` and `git diff --check` passed. Expo Web served the route and Chrome accessibility snapshot exposed its headings and controls. Screenshot capture timed out. Production admin authentication, backend services, policies, and missing timetable/application/reminder workflows remain unimplemented. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-08 teacher review flow

- Renamed the capture panel to **Class update**; the **Manual update** form now follows it. The **Review and edit** section appears only after **Prepare review**; editing the note hides the stale review. Skipped sections use a muted gray style and return to their regular color when included again.
- `npm run typecheck:mobile` and `git diff --check` passed. Browser snapshots verified both hidden and prepared review states; computed styles confirmed a skipped card uses reduced opacity and a gray background. All teacher actions remain local preview behavior. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-09 admin preview workflows

- Expanded `/admin` beyond the overview with sample-only Faculty, Students, Timetable, Requests, Fees, and Announcements workspaces. Faculty and roster searches, weekday selection, local request decisions, reminder draft feedback, and announcement composition are interactive in memory only.
- `npm run typecheck:mobile` and `git diff --check` passed. Chrome reloaded and reopened the development admin preview, visually checked Faculty at desktop width, and left the browser on `/admin`. Production admin authentication, scoped data access, persistence, and delivery are not implemented. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-09 admin navigation and operations detail

- Overview cards now open matching Faculty, Students, Diary submissions, and Fees pages. Diary submissions has class/subject rows. Syllabus shows whole-centre and per-grade coverage plus subject detail. Request decisions settle into accepted/declined states with a small check animation; asking for more information reveals an optional question input. Fees preview includes collection states and recovery context (age, grace, reminder/read state, expected date).
- Graphify’s release `graph.json`, report, and admin product/action specifications were found in the workspace sibling `work/release-package/`; their admin guidance informed this update. The graph package is not in the Sandyboard repository itself. `npm run typecheck:mobile` and `git diff --check` passed. Every value/action remains fictional and in-memory; no live admin API or database service exists. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-09 attached admin page specification

- Read the attached `Admin Portal Faculty, Students and Fees.docx` end to end and cross-checked it against the Graphify admin action spec. Faculty and Students now expose the requested collapsible detail-bar structure; Fees has collection/recovery summaries, status filters, overdue details and preview cadence controls. Reopened `/admin`; the expanded Fees page rendered in the browser accessibility snapshot.
- `npm run typecheck:mobile` and `git diff --check` pass. Actions and values remain fictional in-memory preview data. Real attendance, enrollment/export, guardian alerts, payment reconciliation, and scheduled fee recovery remain unimplemented. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-10 Stitch screen information architecture

- Reviewed the three Stitch exports for Students, Fees, and Faculty. Reworked admin section hierarchy so Faculty uses summary metrics/detail selection/course coverage, Students separates roster and expanded learner details, and Fees presents collection/recovery information with distinct statuses. Reopened `/admin` in the existing Expo Web server.
- Mobile TypeScript and diff checks pass. Reference data and actions remain preview-only; the production admin backend and authorization are not wired. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-10 Centre Course Index

- Refined the admin overview into a standard → batch course index with scoped summary/exception lists, per-standard expand/collapse, and batch-specific subject progress. Added a top mobile exception action, fixed index width and nav contrast, and set page headings in locally packaged IBM Plex Sans Bold. The mobile root layout places bottom navigation below content and keeps the metrics in two columns.
- `npm run typecheck:mobile`, `git diff --check`, and the structural Impeccable detector pass. Desktop and mobile sample admin renders were inspected and the finish reviewer scored the listed fixes resolved. All values/actions remain local fictional preview data; no Supabase admin connection was added. DESIGN.md refresh awaits the user's choice. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-10 whole-app UX verification

- Parent learner choice stays synchronized across tabs; admin filters use modal pickers and desktop navigation expands on hover; the teacher announcement reply control has an accessible button role. Added end-to-end coverage for parent, admin, and teacher flows.
- Mobile TypeScript passed. The complete Playwright suite passed all 22 tests. See docs/CHANGE-MAP.md. Admin and teacher fixtures remain local-only; this verification does not certify production database workflows.

## Follow-up — 2026-12-11 Faculty workspace clarity

- Course Index defaults to collapsed. Faculty shows its four operational summaries together and expands details inline; section expansion stays when navigating away and back. Faculty and Students use a more distinctive navy/teal hierarchy, metric headers, clear pressed/focus states, and responsive layout. Students has a searchable/filterable roster, inline learner snapshots, separate class roll-ups, and a local add-learner form that leaves attendance unmarked; added preview learners stay during navigation. Faculty request decisions persist across sections in the preview session. Sidebar hover transitions are eased.
- Mobile TypeScript and `git diff --check` pass. Browser review remains blocked by the saved localhost permission; all admin records/actions remain local sample state. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-11 Students roster refinement

- Reworked the Students preview around a scope-aware attendance summary and a class-grouped learner roster. Search and attendance filters now have an explicit reset action; “Not marked” has a neutral avatar treatment and correct status typing. Learners are keyed and expanded by roll number so the same name in separate classes does not collide. Removed the unrelated batch attendance/diary aggregate that was visually mixed with the six sample learner records. Class workspace links remain available as plain actions.
- `npm run typecheck:mobile` passed. Impeccable source detection ran and reported a pre-existing DESIGN.md font mismatch plus palette advisories; these were not silently changed. The browser visual check remains blocked by the saved localhost permission. All rows and actions are still fictional, local preview state; no admin database access was added. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-11 admin workflow expansion

- Faculty profiles now expose attendance history, per-subject syllabus progress, chapter counts, remarks, requests and a parent-style published-diary modal. Students has scoped attendance overview, absence/leave follow-up, sample learner details, searchable report history and class timetable tabs. Fees has reconciled sample centre/cohort totals, expandable batches and searchable account actions.
- Mobile TypeScript passed; full Playwright suite passed 24/24, including desktop workflows and phone-width no-overflow. Desktop and mobile renders were reviewed. Demo remains fictional/local with no Supabase reads/writes or real message delivery; Expo Web is running on port 8082. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-11 fee layout and verification

- Fixed the fee cohort and account sections collapsing and overlapping each other; both now grow to fit their content so cohort cards remain tappable.
- Mobile TypeScript passed, all 24 Playwright tests passed, `git diff --check` passed, and the running admin demo responds at `http://localhost:8082/admin`. Fee and student records/actions remain local sample previews.

## Follow-up — 2026-12-11 student activity views

- Reports and Remarks are separate Students tabs. Reports include subject averages and assessment rows; Remarks include date filters and newest/most-notes sorting. Both link to the learner profile and use scoped sample data.
- Student activity views use the shared Inter font, semantic status colors, simplified summary strip, and reduced-motion-aware list reveals. Mobile TypeScript and all 24 Playwright tests pass, including 390px reflow coverage. `http://localhost:8082/admin` returns HTTP 200.

## Follow-up — 2026-12-12 admin workflows

- Admin Overview now summarizes diary completion by grade; Diary submissions separates outstanding and published entries with status/search filters and a family diary preview. Teacher Directory opens a focused profile dialog; assessment rows lead with learner identity and expose subject/result filters; timetable sample additions have an editor and duplicate-time check; fee labels are clearer and Call now reports when sample data has no phone number.
- `npm run typecheck:mobile` and `git diff --check` passed. Visual browser review and Playwright are blocked by the saved localhost origin permission, which explicitly prohibits alternate browser routes. All flows remain fictional and in-memory; no Supabase access or actual calls were added. See `docs/CHANGE-MAP.md`.


## Follow-up — 2026-12-12 Faculty dashboard workflow

- Replaced the Faculty page’s repeated accordion blocks with three independent Attendance, Class diary and Requests tabs. Summary tiles navigate to those tabs; attendance can be sorted by most absent/present and filtered by week/month. Monthly preview counts use the explicitly synthetic teacher fixtures; the week view clearly reports that weekly history is not connected. Selecting a teacher in Class diary opens the family-style diary preview; Requests provides a direct route to the review workspace. Removed the syllabus progress module from Faculty.
- `npm run typecheck:mobile` and `git diff --check` pass. Browser rendering could not be checked because the saved localhost permission blocks this session. All faculty records remain sample-only.

## Follow-up — 2026-12-12 admin visual hierarchy

- Fixed the desktop rail overlay by changing the content inset with the expanded rail, and improved narrow-screen header/filter reflow, metric spacing, and shared panel readability in `apps/mobile/src/features/admin/AdminDashboardScreen.tsx`.
- Updated `apps/mobile/DESIGN.md` to match the current admin font and color direction. Mobile TypeScript, `git diff --check`, and the Impeccable source scan passed; rendered browser inspection remains blocked by the saved localhost permission. See `docs/CHANGE-MAP.md`.

## Follow-up — 2026-12-12 Faculty and student directories

- Faculty is organized into Faculty overview, Attendance and Class diary. Pending requests are visible from Faculty overview, and faculty can be added from the directory header. Student directory is a flat searchable roster with grade/batch labels, four initial records, Show more, and a selected profile panel on wider screens. Teacher/student directory entries use portraits with initials as fallback; visible demo/preview labels were removed. All figures and interactions remain illustrative and local-only.
- Mobile TypeScript passed. Browser visual review is blocked by the saved localhost permission. See `docs/CHANGE-MAP.md`.
