# Sandyboard

Sandyboard uses Expo and React Native for the mobile parent and teacher portals, and Supabase for authentication and data. This repository currently includes the parent portal sample, database-backed parent home flows, term-based syllabus tracking foundations, and a teacher syllabus plan/review screen. The centre admin portal is not implemented yet.

## Run the parent app

1. Install Node.js LTS and the project dependencies with `npm install`.
2. Create `apps/mobile/.env.local` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never put a Supabase service-role key in a mobile app.
3. Start the native app with `npm run mobile`, or start the local browser preview with `npm run mobile:web`.
4. In development only, choose **Explore a sample parent view** to preview clearly labelled fictional records. This fixture is generated in app code and is never sent to Supabase.

The browser build is for local design review and Playwright. Native builds store the Supabase session with Expo SecureStore; browser preview sessions stay in memory.

## Data and migrations

The Supabase project is configured under `supabase/`. The new syllabus engine migrations define versioned term plans, topic catalogs, durable diary jobs, reviewed topic evidence, and guardian announcement read receipts. The supplied Gravitation catalog is a limited test dataset, not a complete standard curriculum. Apply migrations and deploy the Edge Function using the steps in [SYLLABUS-ENGINE.md](docs/SYLLABUS-ENGINE.md). The migration and worker have not been applied/deployed to the connected Supabase project from this workspace.

The app uses an invite-only email one-time-code flow. Production use also needs the centre’s approved invitation process, email delivery configuration, and real parent-to-learner links. Do not add real student data to local preview fixtures.

## Checks

- `npm run typecheck:mobile` checks the mobile app’s TypeScript.
- `npm run test:e2e:install` installs Playwright’s Chromium runtime once per machine or CI image.
- `npm run test:e2e` starts the Expo web preview and uses Playwright to exercise the parent Home, attendance calendar, announcements, teacher syllabus sample, and engine behavior.
- `npm run verify:parent-web` runs the TypeScript check and current parent web-preview E2E suite together.
- `npm run verify:app` also type-checks the Supabase Edge Function with Deno before running all browser E2E tests.

These browser tests run against Expo Web in Chromium; they do not test native iOS or Android behavior. They also do not replace Supabase integration testing for migration execution, RLS policies, Edge Function scheduling or live teacher/guardian roles. The admin portal, OCR and voice diary input remain future work.

