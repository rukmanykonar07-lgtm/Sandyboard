# Sandyboard change map

This is the human-readable project map and conversation-to-code ledger. Add a row for each implementation request and update the commit links after every commit. Keep this file in Git so it survives chat compaction and handoffs.

## System map

```mermaid
flowchart LR
  Parent[Parent mobile portal]
  Home[Home and attendance]
  Syllabus[Shared syllabus progress sheet]
  Catalog[Textbook topic catalog and term plan]
  Matcher[Diary topic suggestions and review]
  Reports[Reports and assessments]
  Fees[Fee ledger, invoices and receipts]
  UPI[UPI intent handoff]
  Supabase[(Supabase: published records and confirmed payments)]
  Centre[Centre/admin confirmation]

  Parent --> Home
  Parent --> Reports
  Parent --> Fees
  Home --> Syllabus
  Syllabus --> Catalog
  Diary[Teacher diary] --> Matcher
  Catalog --> Matcher
  Matcher --> Syllabus
  Reports --> Syllabus
  Home --> Supabase
  Reports --> Supabase
  Fees --> Supabase
  Fees --> UPI
  UPI --> Centre
  Centre -->|confirms and records settlement| Supabase
```

## Conversation and commit ledger

| User request / milestone | Implementation area | Commit |
|---|---|---|
| Set up parent portal screens and real data access | Expo Router mobile app, Supabase schema, auth and parent data services | `81356b5` — initial app upload |
| Put app folders at repository root and prepare the GitHub project | Repository layout and root docs | `fd8d8ac` — move project files to repository root |
| Refine report results, remarks, syllabus coverage and quarterly fees | Parent reports, home labels, fee sample data and Playwright coverage | `f7743b9` — polish report detail views; `ceb0ad6` — refine parent reports and fee schedule |
| Correct syllabus percentages, term grouping and shared syllabus detail view | Shared syllabus math and sheet, report term selector, Supabase term migration, E2E checks | `30cc3e4` — align syllabus progress and group results by term |
| This request: fix period-bar scale, rename Home progress heading, distinguish remaining from overdue, improve receipt and add UPI handoff | `ParentHomeScreen.tsx`, `SyllabusDetailSheet.tsx`, `ParentFeesScreen.tsx`, parent E2E specs | `38f7687` — clarify fee states and payment flow |
| Follow-up alignment: make the sample invoices match the requested ₹3,250 overdue and ₹3,500 upcoming balance | `demo-fees.ts`, fee E2E spec | `b2c30f4` — align sample fees with overdue and upcoming states |
| Latest request: fix syllabus ratio, show topic lists by term, remove assessment type filters, add overdue/pre-pay choices, ring for unread announcements, and validate the uploaded Gravitation topic file | `SyllabusDetailSheet.tsx`, parent home/reports/fees, `syllabus-engine.ts`, sample catalog, E2E specs and syllabus docs | `6751f7e` — correct syllabus topic progress and parent payment filters; `2b86117` — correct textbook section labels; `f97910d` — update change map |

## Decisions and source of truth

- Syllabus coverage percentage is `distinct completed topics / distinct topics selected for the chosen term`; the parent detail bar uses the same overall ratio shown in its label.
- Recent coverage is a separate date-range count. It never changes the overall progress bar or percentage.
- The fee payment sheet separates overdue invoices from upcoming invoices labelled “Pre-pay”.
- Assessment results are filtered by term only; each result still says whether it was a test or an exam.
- The sample Gravitation catalog's seven chapter-outline headings were compared with the [official Balbharati Science Part 1 textbook](https://books.ebalbharati.in/pdfs/1003000265.pdf). Its 17 atomic tracking topics are a proposed Sandyboard breakdown, not official numbered topics.
- Fee colors describe the invoice state: settled/paid is green, remaining balance is blue, and only amounts past their due date are red.
- Opening a UPI app is not proof of payment. Only a settled payment recorded by the centre can reduce the fee balance or produce a confirmed receipt.
- UPI requires centre-specific payee details. The current preview reads `EXPO_PUBLIC_CENTRE_UPI_VPA` and optional `EXPO_PUBLIC_CENTRE_UPI_NAME`, and intentionally blocks payment without a valid VPA. These build-time values are suitable only for a single-centre preview. Before multi-centre production use, move payment destinations to organization-scoped Supabase settings with admin-only updates.

## Updating this map

For each user request, record a short request summary, affected files or services, validation performed, and resulting implementation commit hash. Keep user-message summaries concise and do not copy private credentials or personal data here. The entries above cover the user-facing commits currently in this repository; routine documentation-only edits are visible in Git history.

Latest validation: `npm run verify:parent-web` passed TypeScript and all 10 Playwright checks, including ratio calculations (6/10, 5/9, 7/12), duplicate-evidence handling, catalog outline, topic expansion, term-only results, and fee tabs.
