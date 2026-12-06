# Sandyboard

Sandyboard is being built as a real app: Expo and React Native for the mobile parent and teacher portals, a separate responsive web portal for centre administrators, and Supabase for authentication and data. The first implementation slice is the parent Home screen, attendance detail flow, and structured syllabus progress.

## Run the parent app

1. Install Node.js LTS and the project dependencies with `npm install`.
2. Copy `apps/mobile/.env.example` to `apps/mobile/.env.local` and fill in the Supabase project URL and publishable key. Never put a Supabase service-role key in a mobile app.
3. Start the native app with `npm run mobile`, or start the local browser preview with `npm run mobile:web`.
4. In development only, choose **Explore a sample parent view** to preview clearly labelled fictional records. This fixture is generated in app code and is never sent to Supabase.

The browser build is for local design review and Playwright. Native builds store the Supabase session with Expo SecureStore; browser preview sessions stay in memory.

## Data and migrations

The Supabase project is configured under `supabase/`. Versioned SQL migrations in `supabase/migrations/` define the schema; row-level security is enabled on the exposed tables. Syllabus units are structured by batch and subject, with completed, in-progress, and planned states. Home coverage percentages count completed units only. Apply reviewed migrations with the Supabase CLI. The project currently has schema but no learner, syllabus, or attendance records, so a parent account must be invited and linked to real centre data before the live Home feed can show a learner.

The app uses an invite-only email one-time-code flow. Production use also needs the centre’s approved invitation process, email delivery configuration, and real parent-to-learner links. Do not add real student data to local preview fixtures.

## Checks

- `npm run typecheck:mobile` checks the mobile app’s TypeScript.
- `npm run test:e2e:install` installs Playwright’s Chromium runtime once per machine or CI image.
- `npm run test:e2e` starts the Expo web preview and uses Playwright to exercise the parent Home, attendance calendar, announcements, and sample exit flow.
- `npm run verify:parent-web` runs the TypeScript check and current parent web-preview E2E suite together.

These browser tests run against Expo Web in Chromium; they do not test native iOS or Android behavior. Diary, reports, and fees routes are navigation scaffolding for the planned parent-portal sequence, and the teacher/admin portals and real data actions are not implemented yet. Native device E2E and Supabase integration tests should be added as those flows become real.

