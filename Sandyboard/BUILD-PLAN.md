# Sandyboard — production build plan

## Product shape

- Parent portal: native Android and iOS app.
- Teacher portal: native Android and iOS app.
- Admin portal: responsive web app for desktop and mobile.
- One organization-scoped backend and database shared by all portals.

## Stack

- Mobile: Expo, React Native, TypeScript, Expo Router, `lucide-react-native`.
- Admin: React, TypeScript, Vite, responsive component system, Lucide.
- Backend: Supabase Auth, PostgreSQL, Storage, Row Level Security, migrations, and TypeScript Edge Functions for privileged integrations.
- Build/release: Expo EAS for mobile binaries; GitHub for source control and CI; Cloudflare for admin web hosting; PostHog for privacy-conscious aggregate product analytics.
- Keep the prototype as visual reference. Do not use its JSON fixtures or calculations as production records.

## System rules

1. Every business record belongs to an organization. Branch scoping can be added where the center uses branches.
2. A person's roles come from server-controlled membership records, never a client-editable profile field.
3. Guardians see only linked learners; teachers see assigned classes; admins see only their organization.
4. Enable RLS on every exposed business table. Test allowed and denied access for each role, including cross-organization access.
5. The client may format values, but canonical attendance, academic summaries, and fee balances must derive from persisted records and documented rules.
6. Store money as integer paise. Track invoice, payment attempt, provider confirmation, refund/credit, and receipt as distinct states. Only verified provider confirmation settles a payment.
7. Never put Supabase secret/service-role keys or payment credentials in either client app. Use Edge Functions or trusted database operations for privileged work.
8. Record important edits with actor, time, and before/after context. Do not silently overwrite confirmed payments or published attendance.
9. Every flow handles loading, empty, error, retry, duplicate submit, and network loss. Teacher capture can later queue drafts for retry.
10. Motion communicates navigation or state changes, supports reduced motion, and never delays access to urgent information.

## Parent portal — build order

### 1. Home

Load the signed-in guardian's linked learners, selected learner, current attendance summary, today's published diary/assignments, recent parent-visible remarks, announcements, and next fee state. Each summary deep-links into the relevant tab. Cover multiple children, no data yet, unpublished teacher records, stale data, offline/retry, and an unlinked account. Do not replace missing records with fabricated zeros or demo averages.

### 2. Diary

Read only published diary entries and assignments for the selected learner. Calendar dates distinguish lesson posted, homework due, no class, and no diary posted. A missing diary is not proof that no lesson occurred. Add assignment submission only after file/privacy rules and teacher workflow are agreed.

### 3. Reports

Build after calculation policy is approved. Show source assessment, score/max marks, normalized percentage, date, and comparison context. Class comparisons must use the same subject, comparable assessment/cohort, and privacy threshold. Syllabus coverage derives from an approved topic list, not a manually typed percent. Remarks are private, contextual, and only visible after publication.

### 4. Fees

Read invoices and the payment ledger. Separate billed, paid/confirmed, pending verification, credit/refund, and due totals. Show due date and reminder history. Pay flow creates an attempt and waits for a signed provider webhook before marking settled. Grace request is a tracked request, not a changed invoice. Keep receipts private and accessible to the guardian.

## Shared foundation before feature screens

1. Create Git repository and workspace with `apps/mobile`, `apps/admin`, `packages/domain`, and `supabase/`.
2. Configure development, staging, and production separately; add environment templates with placeholders only.
3. Agree tenant/branch, academic year, class/batch, enrollment, guardian linking, authentication, attendance/leave policy, assessment weighting, and payment provider.
4. Create migrations for organizations/memberships, learners/guardian links, classes/enrollments, subjects/assignments, attendance sessions/records, diary/assignments, assessments/results, remarks, invoices/payment ledger, notifications, and audit events.
5. Add constraints, useful indexes, RLS policies, and pgTAP tests before exposing tables to clients.
6. Implement sign-in and invite/linking flows; verify all three roles and cross-tenant denial.
7. Deliver the attendance vertical slice end to end: teacher records, parent reads, admin reviews. Then build the parent tabs in the order above.
8. Implement teacher diary/remarks/requests and admin roster, batches, faculty, timetables, requests, announcements, then fees.
9. Add provider payments and reminder scheduling only after account/provider credentials and webhook behavior are verified.
10. Add teacher voice capture as a reviewed draft workflow; transcription must never publish attendance or remarks automatically.
11. CI checks type safety, lint, unit rules, RLS tests, web Playwright flows, and mobile simulator/device smoke flows. Release through staging before production.

## Real-world acceptance scenarios

- Parent of two children switches learner; every card and detail changes together.
- Parent cannot guess another learner ID or organization ID to read someone else's data.
- Teacher sees only assigned batches; parent never sees an unpublished correction draft.
- A late attendance correction updates the parent view and retains an audit trail.
- No-class day and approved leave do not silently become an absence.
- Duplicate taps, retries, and webhook redelivery do not duplicate attendance or money.
- Payment app returns without confirmation: status remains pending, not paid.
- Network loss preserves unsent teacher work and clearly shows retry state.
- Missing diary/result is shown as “not posted yet,” not a fabricated score or empty academic result.
- Sensitive learner data is excluded from PostHog event properties and session replay.

## Decisions to resolve before production data/migrations

- Guardian and staff sign-in method; invite and recovery policy.
- Whether each center may have branches and multiple academic years active.
- Attendance session and excused-leave rules.
- Assessment averaging and class-comparison eligibility.
- Syllabus topic weighting, if any.
- Payment provider, refunds/credits, grace policy, and reminder cadence.
- Which parent actions (leave requests, submissions, disputes) are in release one.

## Deliberately deferred

Kubernetes, microservices, and RAG are not part of the first architecture. Managed Postgres/Auth/functions are sufficient; add infrastructure only in response to measured needs. Teacher speech extraction can be added later as human-reviewed structured drafts.
