# Term-wise syllabus tracking

## Product rule

Parents see progress for the topics selected in the teacher-published term plan. The percentage is:

```text
round(unique, teacher-accepted completed topics in the selected term
      / unique topics selected in that term * 100)
```

An in-progress topic stays in the denominator but not the numerator. Partial teaching, revision, question practice, homework, and assessments do not complete a topic by themselves. Repeated diary entries for one topic do not raise the percentage more than once. Zero selected topics means “no syllabus shared,” not 0%.

## Evidence path

```mermaid
flowchart LR
  Catalog[Textbook topic catalog] --> Plan[Teacher selects topics for a term]
  Plan --> Published[Immutable published plan version]
  Diary[Published class diary] --> Extract[Extract subject, date and teaching claims]
  Extract --> Match[Suggest topic and event type]
  Match --> Review{Certain and allowed to auto-confirm?}
  Review -->|No or uncertain| Teacher[Teacher reviews, edits or rejects]
  Review -->|Trusted rule| Evidence[Accepted topic evidence]
  Teacher --> Evidence
  Evidence --> Calc[Distinct topic calculation]
  Published --> Calc
  Calc --> Parent[Parent covered, in-progress and remaining lists]
  Match -->|Topic outside selected plan| Reminder[Unassigned topic review for teacher]
  Reminder --> Teacher
```

## Term changes and mismatches

- A plan is a versioned snapshot. Publishing a replacement creates a new version; older plans and diary evidence stay available for history.
- Diary evidence is stored independently of the currently selected term. If it matches a catalog topic outside the active plan, keep it as an unassigned candidate and ask the teacher whether the plan needs an update. Do not guess that a new term started or silently add it to the denominator.
- When a teacher publishes the new plan, re-evaluate retained candidate evidence against that version. Accepted evidence for a selected topic can then count once.
- Multiple teachers can contribute evidence for the same topic. Count the topic once, while retaining all source entries for an audit trail.
- Reprocessing uses a stable diary-entry identifier and is idempotent. Failed extraction or matching retries without changing already confirmed progress.

## Matching and teacher control

- The sample catalog stores canonical names, aliases, concepts, exclusions and textbook references. Aliases are search hints, never proof that teaching happened.
- A production matcher must identify the diary span, subject, chapter, event type, suggested topic, explanation and confidence. It should distinguish new/continued/partial teaching, revision, practice, homework, assessment and unclear entries.
- Only accepted new or continued teaching evidence can count. Partial, unclear, ambiguous, revision, homework and assessment entries require a teacher decision or remain non-counting.
- Confidence cutoffs must be measured on real teacher diary examples before enabling any automatic acceptance. The current exact-match helper only creates suggestions; it does not accept evidence or update a database.
- Text and PDF ingestion should run in a background job with file validation, OCR where needed, deduplication, retry/backoff, dead-letter visibility and teacher correction. Do not block the teacher’s diary submission on AI availability.

## Current implementation and gaps

- Parent cards show the total selected-topic ratio. The detail sheet separates recent completions from overall progress and opens each subject into completed, in-progress and remaining topic lists.
- The shared helper `syllabus-engine.ts` validates the catalog, calculates distinct accepted-topic progress and suggests exact title/alias matches. Tests cover duplicates, pending decisions, excluded event types and the 6/10, 5/9 and 7/12 examples.
- The sample Standard 10 Gravitation JSON is stored under `apps/mobile/src/features/syllabus/catalogs/` for validation and prototype data. Current Supabase production rows still come from the legacy `syllabus_units` table, which has no term-version or topic-catalog relation. The new matching helper is not an AI model, worker, OCR pipeline or persistent evidence service.
- Before production diary-based progress, add the term-version, selected-topic, evidence/review, durable job and guardian read-receipt tables with row-level security; wire the teacher review screen and matching worker; then migrate existing syllabus rows. Keep old versions for audit.
- The notification bell currently animates without sound for up to 90 seconds while announcements are present, and stops when the parent opens the announcements sheet. Read state is currently screen-local; persistent per-parent read receipts and alerts need a database migration/service before the behaviour can survive app restarts or support alerts.

