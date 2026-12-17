# Sandyboard

Sandyboard uses Expo and React Native for the mobile parent and teacher portals, and Supabase for authentication and data. This repository includes parent portal flows, syllabus tracking foundations, a teacher syllabus plan/review screen, a local teacher-workspace demo, and a local admin dashboard preview. The production centre admin portal is not implemented yet.

## Run the parent app

1. Install Node.js LTS and the project dependencies with `npm install`.
2. Create `apps/mobile/.env.local` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never put a Supabase service-role key in a mobile app.
3. Start the native app with `npm run mobile`, or start the local browser preview with `npm run mobile:web`.
4. In development only, choose **Explore a sample parent view**, **Explore the teacher workspace**, or **Explore the admin overview** to preview clearly labelled fictional records. The teacher workspace and admin preview can also be opened directly at `/teacher` and `/admin`. These fixtures stay local and are never sent to Supabase.

The teacher workspace demo has two pages: **Daily update** for student-level attendance controls, a parent-style diary entry with both the in-class note and homework, syllabus review, remarks, and a separate manual-entry form; and **Check-in** for teacher presence, a current-term plan preview, expandable work-history cards with search and date filters, leave requests by text or selected document, and announcements. The manual attendance demo suggests three students with the most previous absences and opens a searchable batch roster sorted by sample absence count; these suggestions never mark anyone absent automatically. These remain local preview interactions and do not write to Supabase. Confirming an organized update collapses it into a softly glowing updating/updated summary without tilt. The sample note is organized by local rules, not an LLM. Voice recording and speech transcription are not connected. Leave documents can be selected and previewed locally, but are not uploaded. The parent and teacher portal page backgrounds use the cool blue-gray `#F0F3FB`.

The signed-in teacher syllabus screen scopes progress to the teacher’s assigned class/subject pairs and lets them select multiple assignments to view. Its term-plan picker selects one chapter catalog and submits that chapter’s linked topic IDs together. The current schema supports only one catalog per term-plan version; planning several chapters in one term needs a schema change.

The admin portal at `/admin` is a development-only responsive preview. The overview organizes one centre as standards → batches → subjects, with shared standard/batch filters, scoped metrics, batch attendance/diary/syllabus figures, and a matching preview exception list. Faculty profiles open in a focused detail dialog with attendance, per-subject syllabus progress, remarks, requests, and parent-style published diary cards. Diary submissions group awaiting entries before published entries and open a family-facing diary preview. Student assessment activity can be filtered by period, subject, result and search. The timetable supports local sample additions with required class, time and lesson fields plus duplicate-time checks. Fee summaries use plain labels and account rows include a Call now action that explains when no guardian phone is available. These pages use synthetic values; their in-memory interactions do not read or write Supabase, and sample additions never persist. Production admin authentication, persisted records, real timetable conflict checks, calls, verified payment reconciliation, delivery, and role-scoped access remain future work.

The browser build is for local design review and Playwright. Native builds store the Supabase session with Expo SecureStore; browser preview sessions stay in memory.

## Data and migrations

The Supabase project is configured under `supabase/`. The syllabus engine migrations define versioned term plans, topic catalogs, durable diary jobs, reviewed topic evidence, and guardian announcement read receipts. The supplied Gravitation catalog is a limited test dataset, not a complete standard curriculum. The connected Supabase project currently records all 11 local migrations, including the engine schema and seed. The Edge Function is not deployed; see [SYLLABUS-ENGINE.md](docs/SYLLABUS-ENGINE.md) for current status and deployment prerequisites.

The app uses an invite-only email one-time-code flow. Production use also needs the centre’s approved invitation process, email delivery configuration, and real parent-to-learner links. Do not add real student data to local preview fixtures.

## Checks

- `npm run typecheck:mobile` checks the mobile app’s TypeScript.
- `npm run test:e2e:install` installs Playwright’s Chromium runtime once per machine or CI image.
- `npm run test:e2e` starts the Expo web preview and uses Playwright to exercise the parent Home, attendance calendar, announcements, teacher syllabus sample, and engine behavior.
- `npm run verify:parent-web` runs the TypeScript check and current parent web-preview E2E suite together.
- `npm run verify:app` also type-checks the Supabase Edge Function with Deno before running all browser E2E tests.

These browser tests run against Expo Web in Chromium; they do not test native iOS or Android behavior. They also do not replace Supabase integration testing for migration execution, RLS policies, Edge Function scheduling or live teacher/guardian roles. Production admin workflows, OCR and voice diary input remain future work.

