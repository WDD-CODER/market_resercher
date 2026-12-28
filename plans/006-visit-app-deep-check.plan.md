# Plan 006 — Deep check of one real case with the live process drawing

Status: draft
Depends-on: 005
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

This is where the value is felt: the owner tells about one real case and watches their own process appear.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** a real case can be described step by step, and the drawing follows every answer.

- [ui] `/visit/:id/dig`: choose "יומיים" and "כן": the process path shows "יומיים המתנה" and "והלקוח מחכה"
- [ui] `/visit/:id/dig`: go offline, answer one question, go online, reload: the answer is still there and the header shows "נשמר"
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
src/app/pages/visit/**
src/app/pages/visit/**/*.spec.ts
src/app/shared/**
src/app/shared/**/*.spec.ts
src/app/app.routes.ts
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

- A step deleted in the middle keeps the order and the waits of the others
- Twenty steps: adding stops politely, nothing breaks

## Reuse Check
- dig — family: visit-pages — rung: 3 — why: the deep-check page inside the visit shell, built from the shared tiles, path and button row — uses: .c-tile, .c-button, .c-band, .nav

## Adopt Check
- none — why: no new package

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: The order of the questions is a tested rule, forward and back — src/app/core/domain/dig-flow.ts
- [x] T2: The owner describes a real case and sees it drawn at once — dig screens — src/app/pages/visit/dig/
- [x] T3: The two screen checks are written as short browser tests — e2e/dig.spec.ts

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Dig

**Files:** create `src/app/core/domain/dig-flow.ts` with a spec, `src/app/pages/visit/dig/`; e2e `e2e/dig.spec.ts`

**Produces:** `nextQuestion(problem, cursor)` and `previousQuestion(problem, cursor)`, both returning `Cursor`

| Question | Screen | Fills |
| --- | --- | --- |
| `trigger` | "מה הייתה הפעם האחרונה, ואיך זה התחיל?" | `trigger` |
| `step-what` | "מה קרה קודם?", then "ומה קרה אחר כך?" with text and kind tiles | `text`, `kind` |
| `step-work` | "מי עשה את זה, עם מה, וכמה זמן זה לקח?" with "אני", "עובד", "ספק", "מישהו אחר"; tool tiles; 2, 5, 10, 20, 30, 60 minutes or a number | `who`, `tool`, `activeMinutes` |
| `step-wait` | "כמה זמן זה חיכה אחרי זה?" and, from an hour up, "הלקוח חיכה בזמן הזה?" | `waitMinutes`, `customerWaiting` |
| `marks` | "איפה זה קרה?": per step, switches for "חיפשנו מידע", "הקלדנו פעמיים", "היינו צריכים להחליט", each of the first and last with a short text | `lookedFor`, `typedTwice`, `decision` |
| `exception` | "מה עושים כשזה לא הולך כרגיל?" with a count for last month | `exception`, `exceptionsLastMonth` |
| `loss` | "כמה לקוחות או עסקאות הלכו בגלל זה בחודש האחרון?" with "לא יודעים" | `lossesLastMonth` |
| `cases` | "כמה פעמים בחודש זה קורה?" | `casesPerMonth` |

- The three step questions repeat until "זה היה הסוף", which appears from the second step. After `cases` comes the next problem, then review. Wait tiles: 0, 180, 1,440, 2,880 and 10,080 minutes.
- Tapping a tile updates the path at once. An earlier step is reached with "חזרה"; a step can be deleted from its `step-what` screen. At 20 steps only "זה היה הסוף" remains.

- Specs: `the full order for a problem with two steps` · `back from the first question of problem 2 opens cases of problem 1` · `deleting the only step returns to step-what` · `a wait below an hour clears customerWaiting`
- e2e for the two dig criteria above. Implement, commit `feat: add the deep check with the live process`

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
- Builder: the dig component spec was run before the page and failed to compile. The flow rule was written together with its spec, so that spec was not seen failing first; its full-process case failed once and the rule was fixed.
- Builder: `ng test --include`, one file at a time: dig component 13 SUCCESS, dig flow 7, choose 3, visit 2. `pnpm run build`: exit 0. `scope-check.mjs`: `SCOPE: ok`. `override-check.mjs`: `OVERRIDE_CHECK: ok`. e2e `e2e/dig.spec.ts`: written, not run (no running app).
- Builder: ESCALATE, scope. `kit-checks.mjs`: exit 1, one finding, `reuse-undeclared ... the new component dig`. The row is now in `## Reuse Check` (rung 3), which needs a line naming `dig` under `### visit-pages` in `docs/brain/component-families.md`. Offer: `approved: docs/brain/component-families.md, docs/brain/inventory.md`; then `node scripts/inventory.mjs` and the kit checks.
- Builder (resume, answer 006-1 approved by the advisor): named `dig` under `visit-pages` in `docs/brain/component-families.md` and regenerated `docs/brain/inventory.md`.
