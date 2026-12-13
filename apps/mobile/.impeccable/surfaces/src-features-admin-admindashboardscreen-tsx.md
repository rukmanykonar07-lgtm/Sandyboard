---
version: 1
slug: "src-features-admin-admindashboardscreen-tsx"
primary_target: "src/features/admin/AdminDashboardScreen.tsx"
related_targets: []
---

# Sandyboard admin portal

Mode: Operate. Target: the complete `/admin` workspace: overview, faculty, students, diary submissions, timetable, requests, fees, syllabus, and announcements.

Audience and job: An administrator runs one coaching centre serving multiple standards and batches. They need a reliable centre-wide view, then consistent standard and batch detail, with operational exceptions easy to act on.

Content and action: Preserve the existing admin sections and demo interactions. Make the standard → batch → subject hierarchy explicit and keep the selected scope visible. Prioritize attendance, missing diary work, requests, fee exceptions, and subject-level syllabus status.

Constraints: Responsive desktop and mobile Expo web. The current portal uses synthetic local preview data only; do not imply Supabase reads, writes, notice delivery, or real decisions. Keep all shown values visibly identified as preview data. Avoid exposing detailed learner information on overview.

## Direction contract

THESIS: The Centre Course Index treats the coaching centre as an academic index: standards open into batches, and batches reveal faculty, subjects, diary and syllabus status. It refuses a different dashboard metaphor on each page.

OWN-WORLD: Ink-blue navigation and index headers anchor the portal; cool paper surfaces carry the records; teal marks subject identity and confirmed progress; amber and red carry pending and urgent states. Use compact ruled groups and one shared course hierarchy, with familiar web and native controls.

STORY: The admin first sees centre-wide work, chooses a standard and batch without losing context, then finds the specific subject or person behind each count and records or reviews an action.

FIRST VIEWPORT: On desktop, a blue navigation rail frames a heading row with persistent standard and batch filters. A compact operational summary sits above the main standards/batches index; a narrow action list holds urgent attendance, diary, request and fee exceptions. On mobile, the index becomes stacked standard groups whose batches expand in place; filters and one next action remain above the fold, with no horizontal table scrolling.

FORM: The Centre Course Index, position 1 among the grounded directions; selected by Ruk from the decision round. Seed reference: seed:ac159c28cbae5f17.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Open decisions: Production admin authentication, live database reads and writes, message delivery, and audit history remain out of scope for this visual redesign.
