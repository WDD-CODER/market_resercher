# Plan 013 — What to build for each task, a ninety day plan, and careful numbers

Status: draft
Depends-on: 012
Snapshot: e1ae23f2d41800af6398ec6aea07d7868d35d387
Source: `plans/010-know-the-business.plan.md`, the approved design of the new flow, split into five parts

## Problem Statement

The result says that a task can be automated, but not with what, in which order, or what is needed to begin. Some figures are rounded up, and the text for today only repeats the name of a step.

**Read first in `plans/010-know-the-business.plan.md`:** `## Design`, `## UI/UX Notes` and `## Mockups`; and `## Global Constraints`
in `plans/1-100/001-visit-app.plan.md`. They apply here in full. The approved pictures are in `plans/mockups/010/`; screens must match
them. Types, routes and names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** the owner sees which kind of solution fits each task, what comes first, and figures that never overstate.

- [ui] The finding of a checked visit: "איזה פתרון מתאים" and "עד כמה אפשר להתחיל" are visible
- [ui] The report: "שלושת החודשים הקרובים" is visible with three stages
- [ui] The report, press "לרשימת הביקורים": the visits list opens
- [human] The report of a real visit is one Dan would send without editing
- [auto] `pnpm run test:server` exits 0
- [auto] `pnpm run test` exits 0
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0

## Execution Mode
- Parallel: no
- Concurrent plans: none
- Isolated DB: no

## Read-Write Scope

```scope
server/**
server/test/**
src/app/**
src/app/**/*.spec.ts
e2e/**
docs/agent/standards-backend.md
docs/brain/inventory.md
docs/brain/component-families.md
```

No test and no builder calls the real AI service or needs a key.

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- Hours of 6.45 show as 6, and 0.4 shows as "פחות מחצי שעה", never as 0
- Nothing was told about access or owner: the line says "לבדיקה בשלב האפיון" and the report still opens
- Every task stays with people: the ninety day plan says there are no tasks and invents none
- A solution that sends something to a customer is never called ready to run alone without a person who approves
- An old visit without the new fields still shows its finding and report

## Reuse Check
- none — extends the finding, tasks, report and hand-off that exist — uses: .c-button, .c-band, .c-tile
- .tag — family: screen-styles — rung: 3 — why: the label of a kind of solution, on the finding and the task cards — uses: --color-soft, --color-done, --color-sky
- report-stages (.stages .stage) — family: visit-pages — rung: 3 — why: the three stages of the ninety day plan inside the report — uses: --color-soft, --space-s

## Adopt Check
- none — why: no new package

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/010-know-the-business.plan.md` on 2026-12-29; nothing beyond them

## Atomic Sub-tasks

- [x] T1: Figures always round down and the starting shares are more careful — src/app/core/domain/format.ts, src/app/core/domain/shares.ts
- [x] T2: Each task gets the simplest kind of solution that works — src/app/core/domain/solution.ts, src/app/pages/visit/tasks/
- [x] T3: One line says whether the owner can begin, and what is missing — src/app/core/domain/readiness.ts, src/app/pages/visit/finding/
- [x] T4: The report holds a plan for ninety days without dates — src/app/core/domain/roadmap.ts, src/app/pages/report/
- [x] T5: The finding describes today's problem in a real sentence, and the hand-off is complete — server/services/write-finding.js, src/app/core/domain/finding.ts, src/app/core/domain/hand-off.ts

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task.

- Rounding: hours under 10 down to 0.5, from 10 down to a whole hour, under 0.5 "פחות מחצי שעה"; money down to 10 shekels. Sums use exact values. Shares are those in the design of plan 010.
- `solutionOf(step, problem): 'prompt' | 'assistant' | 'automation' | null`, null for people's work and decisions. In this order: `automation` when it must start by itself, the customer waits a day or more after it, or it writes into a system; `assistant` when it needs the business's own information (looking up, or `lookedFor` is set) or is done by more than one person; otherwise `prompt`. Shown as "אוטומציה מלאה", "עוזר חכם", "הוראה מוכנה לצ׳אט". The review page can change it; `ProcessStep` gains an optional `solution`.
- A step of kind message or chase adds the words "ואתם מאשרים" to its reason, unless it goes to a supplier.
- `readinessOf(visit)` → information (score `info` 3 ready, 2 to verify, 1 missing), access (`access`), sensitive data (subject 6 of the summary; unknown when not told), owner (`owner`). Unknown is "לבדיקה בשלב האפיון".
- `roadmapOf(visit)`: stage 1 opens with "מודדים כמה זמן זה לוקח היום", then the finding's own step whatever its solution, then up to 2 tasks possible now; stage 2 up to 2 assistants or tasks to prepare, with what must be ready before; stage 3 up to 2 automations as a pilot. A task appears once. An empty stage says "אין משימות בשלב הזה". The rest is "בהמשך". No dates.
- "היום": the AI's `before` must be a full sentence of at least five words; otherwise, and without AI, a template says who does what, for how long and what waits after it.
- Money line: "זמן שמתפנה הוא לא תמיד כסף שנחסך". The report keeps one mention of AI, white paper and page breaks that never cut a table row or a stage.
- Hand-off adds: cases and hours a month, solution kind, readiness, owner, access. Still no names or phone.
- "לרשימת הביקורים" on the finding, tasks and report pages.
- Client specs: `6.45 shows as 6 and 1297 as 1290` · `each solution rule` · `unknown readiness never blocks` · `the roadmap places each task once` · `an empty stage` · `the template for today is a sentence` · `the hand-off holds hours and no name`
- e2e: the three `[ui]` criteria; existing figures in tests change to the new shares and rounding.

## Technical Considerations
- Security surface: none
- Data / migration: one optional field; figures of old visits change to the careful ones when opened

## Backend Impact
- Collections affected: `VISIT`
- New collections: no
- Server changes needed: small, the finding service

## Out of Scope

What the other parts own (`plans/010-know-the-business.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-29: the 17 screens of plan 010 approved (`designs ok`).
- Builder 013: drift since the snapshot is parts 010 to 012 merged; the plan has no Step 0, the merged code was read.
- Builder 013: one commit holds all five sub-tasks, not one each: they share `he.ts`.
- Builder 013: `pnpm run build` -> exit 0; `eslint` on the changed folders -> no output; server test files ai 13, deep-check 9, profile 3, questions 15, visits 13 -> 0 fail; the 23 client spec files of `builder-tests.mjs`, one at a time -> all pass after the last fix.
- Builder 013: the `[ui]` tests `013-1` to `013-3` are in `e2e/finding.spec.ts`, written, not run (no running app). Whole suites are left to the gate.
- Builder 013, fix round 1: `pnpm run build` -> exit 0; client spec files finding, format, hand-off, readiness, roadmap, solution, report, finding page, tasks page -> 57 SUCCESS; `node --test` ai + deep-check -> pass 22, fail 0; six of the tester's fault scripts print OK. `roadmap-people-finding` (minor) is left: it contradicts the Review Focus line "Every task stays with people ... invents none" and its test.
- Builder 013, fix round 2 (final-1): `estimate.spec.ts` still expected the old shares; its six figures now follow the plan's shares. `ng test --include` one file at a time: estimate 9, shares 1, rank 17, finding 15, hand-off 7, roadmap 3, format 6, ai.service 7, report 6 -> all SUCCESS.
