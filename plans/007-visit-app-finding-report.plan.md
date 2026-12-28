# Plan 007 — Finding for the customer, sorted task list and printable report

Status: draft
Depends-on: 006
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

The visit must end with one clear message, an honest view of what should and should not be automated, and a paper Dan can send.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** every visit ends with a finding, sorted tasks and a report, without AI.

- [ui] `/visit/:id/finding`: for the worked example, "11.5 עד 18 שעות" is shown
- [ui] `/visit/:id/tasks`: for the worked example, "כתיבת ההצעה" stands under "אפשר כבר עכשיו"
- [human] The saved PDF is one Dan would send without editing
- [auto] `pnpm run test` exits 0
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0

## Execution Mode
- Parallel: no
- Concurrent plans: none
- Isolated DB: no

## Read-Write Scope

```scope
src/app/core/domain/**
src/app/core/domain/**/*.spec.ts
src/app/core/content/**
src/app/pages/**
src/app/pages/**/*.spec.ts
src/app/shared/**
src/app/shared/**/*.spec.ts
src/app/app.routes.ts
src/styles.scss
e2e/**
docs/brain/component-families.md
docs/brain/inventory.md
```

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- Numbers are missing: the finding and the report leave the box out instead of showing 0
- Dan edited the text and then changes a score: his text is not replaced without asking

## Reuse Check
- review (.sheets, .card, .first, .points, .scores, .choice, .tapped) — family: visit-pages — rung: 3 — why: Dan's correction page inside the visit shell — uses: .c-button, .c-band, .nav
- finding (.figures, .after, .how, .meeting) — family: visit-pages — rung: 3 — why: the customer's view inside the visit shell — uses: .c-button, .c-band, .nav
- tasks (.columns) — family: visit-pages — rung: 3 — why: the sorted list inside the visit shell — uses: .c-button, .nav
- report (.bar, .note) — family: visit-pages — rung: 3 — why: the printable page inside the visit shell — uses: .c-button, .c-band, .nav
- calculation-table — family: visit-pages — rung: 3 — why: one table for the report and the finding's calculation dialog — uses: --color-line, --color-mute
- .pick — family: process-path — rung: 3 — why: a step of the path can be tapped on the review — uses: --radius-l
- .mute — family: screen-styles — rung: 3 — why: the quiet word of the finding and the report, written once — uses: --color-mute

## Adopt Check
- none — why: the browser prints and copies by itself

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: Dan can correct wording, scores and order before the customer looks — src/app/pages/visit/review/
- [x] T2: The customer sees one clear finding with an honest estimate — src/app/pages/visit/finding/
- [x] T3: Every task checked is sorted with a reason — src/app/pages/visit/tasks/
- [x] T4: A clean report can be saved as PDF or copied — src/app/pages/report/
- [x] T5: The two screen checks are written as short browser tests — e2e/finding.spec.ts

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Review, finding and report

**Files:** create `src/app/pages/visit/review/`, `pages/visit/finding/`, `pages/visit/tasks/`, `pages/report/`; e2e `e2e/finding.spec.ts`

- Opening review fills the finding with `templateFinding` when there is none. A score change ranks again and rewrites the finding only while Dan has not edited its text; after an edit it asks "לעדכן גם את הניסוח?". Dan can tap another step on the path as the problem step.
- The finding shows the pieces of `e-finding` and leaves out, without an empty box, money without an hourly cost, and "על הכף" without losses. Without an average sale "על הכף" shows the number of customers.
- Unchecked runners-up get "עוד לא נבדק". The word "הערכה" always stands beside the savings.
- Sorted tasks shows `sortedTasks`: up to five cards in a group, then "ועוד {n}". The problem's name is added when two tasks have the same text. An empty group says "אין כאן משימות". On review, tapping a step on the path lets Dan move it to another group.
- The report prints on A4 without its buttons, in colour, and no table row splits between pages. The table shows rounded rows and a total rounded from the exact sum, with the line about rounding. Copy confirms with "הועתק", or shows the text selected when the clipboard is refused.

- e2e for the finding and sorted-task criteria, built from the worked example. Implement, commit `feat: add the finding and the report`

"ניסוח מחדש" of `e-review` comes with plan 009; leave it out here.

## Backend Impact — None

## Technical Considerations
- Security surface: none
- Data / migration: none

## Out of Scope

Everything the other parts of the visit app own (`plans/001-visit-app.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-28: screens approved (`designs ok`). After the full plan and its seven packages were listed for approval, Dan asked to orchestrate and execute it overnight. The Planner split it into plans 001 to 009 so each part is checked and merged on its own.
- Builder: the new specs were run before their code and failed (`Cannot find module './review.component'`). After the code, each touched spec file run alone: exit 0. `pnpm run build`: exit 0. `eslint` on the changed folders: exit 0.
- Builder: `e2e/finding.spec.ts` (007-1, 007-2) is written, not run: no running app in this folder.
- Builder: ESCALATE, scope. `kit-checks.mjs`: exit 1, seven findings, all `reuse-registry-missing-piece`: the rung 3 rows of `## Reuse Check` need lines in `docs/brain/component-families.md` (under `### visit-pages`: review, finding, tasks, report, calculation-table; under `### process-path`: `.pick`; under `### screen-styles`: `.mute`). Then `node scripts/inventory.mjs`. Offer: `approved: docs/brain/component-families.md, docs/brain/inventory.md`.
- Builder (resume): the advisor answered 007-1 with `approved: docs/brain/component-families.md, docs/brain/inventory.md`. Added the seven lines; `node scripts/inventory.mjs` -> exit 0 (the short list did not change); `kit-checks.mjs` -> exit 0, ok (9 checks).
