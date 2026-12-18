# Admin Students Workspace Upgrade

> **For agentic workers:** Use a test-first implementation. The user requested a full redesign of all five Students views.

**Goal:** Make Overview, Student directory, Reports, Remarks, and Timetable feel like one clear student operations workspace, with direct paths to student detail.

**Architecture:** Keep the five views and their existing demo data in `StudentOperations` and its child workspaces. Derive class attendance summaries from scoped activity, add at-a-glance facts to student rows, and pass an explicit profile-open request from Reports/Remarks into the Directory detail modal.

**Tech Stack:** Expo React Native, TypeScript, SVG, Playwright.

**Design direction:** UI UX Pro Max App Shell: calm high-contrast surfaces, dense but readable class data, visible selection state, wrapped mobile filters, accessible labels, and no invented historical trends.

**Review Focus:** Scope changes, empty periods, unknown student details, phone-width wrapping, and selecting a student from another tab.

### Task 1: Five-view navigation and cross-view details

**Files:** Modify `apps/mobile/src/features/admin/AdminDashboardScreen.tsx`; test `e2e/whole-app-ux.spec.ts`.

- [x] Add failing Playwright coverage for class attendance breakdowns, enriched directory rows, and opening a full student profile directly from Reports.
- [x] Run the focused Student test to confirm those expectations fail.
- [x] Implement the redesigned shared student workspace and tab-specific improvements using existing values only.
- [x] Run mobile TypeScript and Students Playwright checks; verify all five tabs fit on a phone and admin workflows pass.
