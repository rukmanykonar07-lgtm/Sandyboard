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
