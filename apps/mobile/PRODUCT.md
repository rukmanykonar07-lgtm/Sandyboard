# Sandyboard Admin Product Context

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is the owner or administrator of one coaching centre with multiple standards and batches. They use a desktop or mobile browser during daily operations to monitor staff, learners, attendance, class diaries, syllabus progress, requests, announcements, and fee recovery.

## Product Purpose

Sandyboard brings centre operations and parent/teacher communication into one role-aware product. The admin portal should help an administrator see what needs action, understand the underlying records, and carry out authorized work without losing context across standards and batches.

## Positioning

The product joins learner-facing academic and fee information with the operational work that creates and maintains those records. Admin summaries should link to the class, subject, person, or transaction detail behind them.

## Operating Context

The administrator works across multiple standards and batches. Daily work includes checking faculty presence and subject-level diary submissions; reviewing learner attendance and performance; viewing batch timetables; processing staff and family requests; publishing announcements; and reviewing collections, balances, grace requests, and recovery activity.

## Capabilities and Constraints

- Admin pages require an all-standards view and filters for standards/batches; selections should scope related summaries and lists consistently.
- Summary metrics link to detailed records. Faculty diary logging is tracked per subject. Attendance and fee actions need visible status and history.
- Fee payments stay pending until trusted evidence confirms settlement. Reminder previews do not send messages, and grace requests do not alter an invoice until approved.
- Administrators are organization-scoped. Branching is optional and is not part of this redesign's assumed centre model.
- The current admin route is an Expo development preview. Its records and actions are synthetic and local; production admin authentication, database reads/writes, message delivery, and audit history are not connected.
- Keep sensitive learner and guardian details minimal in overview surfaces. Deep detail access must be permission-checked in production.

## Evidence on Hand

- Product requirements and admin page actions: `../../work/release-package/01-Product-Requirements-Document.md` and `../../work/release-package/03-App-Building-and-Actions-Specification.md` (workspace sibling reference package).
- User-provided information references: Stitch exports for Faculty, Students, and Fees. Their layouts are not binding; their information and actions are relevant.
- Existing demo implementation: `src/features/admin/AdminDashboardScreen.tsx`.
- No production admin data or successful live admin workflows are available in this workspace.

## Product Principles

1. Show the whole centre first, then make class and subject detail easy to reach.
2. Put urgent exceptions ahead of routine records while preserving a clear route to the full list.
3. Keep status changes explicit, attributable, and reversible where policy permits.
4. Never display a payment as settled without verified confirmation.
5. Label sample data and unavailable production actions honestly.
