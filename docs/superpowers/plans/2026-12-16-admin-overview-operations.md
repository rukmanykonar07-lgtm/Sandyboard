# Admin Overview Operations Upgrade

> **For agentic workers:** Follow the Superpowers test-first workflow. This plan is already approved by the user's request to redesign the Overview.

**Goal:** Turn the admin Overview's action list into a compact, filterable daily triage area.

**Architecture:** Keep the Overview in `AdminDashboardScreen.tsx` and derive action rows from existing demo requests, diary state, reported fee payments, and scoped fee metrics. Add small accessible filter controls and aggregate overdue balances into one drill-down row.

**Tech Stack:** Expo React Native, TypeScript, Playwright.

**Spec:** The user's request to make the admin Overview substantially clearer and more useful using UI UX Pro Max and Superpowers.

## Global Constraints

- Preserve the existing navigation and standard/batch scope behavior.
- Keep all figures derived from the current demo data; do not imply production data.
- Use accessible names and touch-friendly controls.

## Review Focus

- Changing the action filter must show only matching work and retain clear selection state.
- Aggregated overdue fees must retain a direct path to the Fees page in the current scope.
- Empty categories and empty class schedules must remain understandable.

### Task 1: Filterable action centre

**Files:** Modify `apps/mobile/src/features/admin/AdminDashboardScreen.tsx`; test `e2e/whole-app-ux.spec.ts`.

- [x] Add Playwright assertions for category filters and grouped overdue fees.
- [x] Run the focused admin Overview test and confirm it fails on missing filter behavior.
- [x] Implement derived action categories, an aggregated fee row, accessible touch targets, and a scoped Fees drill-down.
- [x] Run the mobile TypeScript check and focused Playwright test.
- [x] Inspect the result at desktop and mobile widths.
