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
src/app/app.spec.ts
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
- none — built from the shared pieces of plan 002 — uses: .c-tile, .c-button, .c-band

## Adopt Check
- none — why: the browser prints and copies by itself

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [ ] T1: Dan can correct wording, scores and order before the customer looks — src/app/pages/visit/review/
- [ ] T2: The customer sees one clear finding with an honest estimate — src/app/pages/visit/finding/
- [ ] T3: Every task checked is sorted with a reason — src/app/pages/visit/tasks/
- [ ] T4: A clean report can be saved as PDF or copied — src/app/pages/report/
- [ ] T5: The two screen checks are written as short browser tests — e2e/finding.spec.ts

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
