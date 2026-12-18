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

- A plan is a versioned snapshot with an explicit start date. Publishing a replacement creates a new version; older plans stay archived. Reprocessing is limited to diaries dated on or after the selected start date, so a late term update can backfill that term without counting earlier teaching.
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

## Implemented flow

- The migration `20261207130000_syllabus_engine.sql` adds textbook catalogs, immutable published term-plan versions, selected topics, diary matching jobs, topic evidence, teacher review RPCs, a parent progress view, and per-guardian announcement read receipts. RLS limits staff to assigned subjects, parents to published plans and accepted evidence for linked learners, and read receipts to the guardian who created them.
- `20261207140000_seed_gravitation_catalog.sql` loads the provided Standard 10 Gravitation example into the catalog tables. Its 17 topic records are app tracking units, not official textbook numbering. The seven grouped chapter headings were checked against the official Balbharati outline; the topics follow chapter order, with Weightlessness in space and Gravitational waves identified as supplementary callouts.
- A published class diary creates a deduplicated durable job. `process-syllabus-jobs` uses exact textbook aliases by default and can request structured suggestions from OpenAI when configured. Model confidence never approves a claim. Only literal diary quotes, allowed topic IDs and explicit teaching wording can qualify for automatic confirmation. Partial teaching, revision, question practice, homework, tests, future plans and uncertain wording do not increase completed progress.
- The teacher screen supports term-plan selection, term start date, publishing, pending suggestion review and explicit confirmation of a partial topic as complete. A single plan is active for each batch and subject; the previous version is archived for review. Publishing queues eligible historical diaries again so the chosen start date can be backfilled. The sample path contains realistic diary edge cases and stays local to the development preview.
- Each `term_syllabus_versions` row references one catalog, and its selected topics must belong to that catalog. The teacher screen therefore selects a chapter and submits its linked topic IDs together. Multiple chapters in a single term plan need a schema and RPC change; a multi-select UI alone would be rejected by the current database constraints.
- Parent progress reads the active published plan and counts distinct accepted teaching topics. Legacy `syllabus_units` are used only when no topic plan is published for that class and subject.
- Announcement receipts are stored per guardian. A tap marks the item read in the app immediately, then saves that state in Supabase; a later fetch restores it.

## Deploy and configure

The live project `Sandyboard` (`pllvfzmhrixthtvammcq`) is healthy. It has 28 public tables with RLS enabled, 50 policies, one view, 10 public functions, and all 11 local migration versions recorded. The syllabus engine schema and Gravitation seed are present: one catalog and 17 topics. The other 26 public tables are empty, there are no Auth users or Storage buckets, and no Edge Functions are deployed. The local migration set matches the remote migration versions; earlier notes describing 21 tables, nine versions, or migration drift are stale.

No remote migration changes were made during this inventory. Before production role testing, create a safe synthetic organization and test identities in a dedicated test environment, then exercise the RLS paths for guardians, assigned teachers, and admins. Do not add real student records to the current empty project as a substitute for a test plan.

To deploy the worker after its operational configuration is reviewed:

1. Review the local worker against the current database schema and its security advisories.
2. Deploy `process-syllabus-jobs` only after setting `SYLLABUS_WORKER_SECRET` as an Edge Function secret. Add `OPENAI_API_KEY` only if meaning-based matching is desired; exact alias matching still runs without it. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Never put the worker secret, model key, or service-role key in Expo/mobile environment variables.
3. Configure a Supabase scheduled function to POST to the function URL with the `x-worker-secret` header. A short schedule drains the durable queue in small batches. Do not expose the secret in source control or app logs.
4. Confirm a teacher has an assigned `batch_subjects` record, the correct catalog is loaded, and each parent has a guardian link before checking real role-scoped data.

Local Playwright and type checks do not prove live SQL/RLS/worker behavior. The remote integration checks above are still outstanding.

## Known limits to resolve before broad rollout

- The uploaded catalog covers one Science chapter only. Each standard, subject, book edition, language and term needs its own verified catalog. Do not treat its sample aliases as a complete language model.
- The current upload path processes published text diary entries; PDF extraction/OCR and voice transcription are not part of this worker.
- A teacher must explicitly publish each new term plan. Out-of-plan diary topics are retained as review items; the engine will not silently infer calendar term boundaries.
- The browser E2E suite exercises local preview flows and pure engine rules. It does not prove that the remote migration, RLS policies, scheduled function, OpenAI credentials, native notification behavior or real guardian/teacher roles work. Those need a Supabase integration environment and native-device checks.

