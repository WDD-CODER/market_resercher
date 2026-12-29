# Plan 012 — True progress, stop at any time, and a deep check in six screens

Status: draft
Depends-on: 011
Snapshot: e1ae23f2d41800af6398ec6aea07d7868d35d387
Source: `plans/010-know-the-business.plan.md`, the approved design of the new flow, split into five parts

## Problem Statement

The deep check repeats three screens for every step with no end in sight, and nothing shows how much is left. Three problems came to about 70 screens.

**Read first in `plans/010-know-the-business.plan.md`:** `## Design`, `## UI/UX Notes` and `## Mockups`; and `## Global Constraints`
in `plans/1-100/001-visit-app.plan.md`. They apply here in full. The approved pictures are in `plans/mockups/010/`; screens must match
them. Types, routes and names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** at every moment the bar is right, the visit can end with a result, and a deep check is exactly six screens.

- [ui] Question 4: the header shows "שאלה 4 מתוך 10"
- [ui] Question 4, press "סיום ותוצאה עכשיו", then "כן, להכין תוצאה": "ממצא ראשוני" is visible
- [ui] On the preliminary finding press "לענות על עוד שאלות": the header shows "שאלה 4 מתוך 10" again
- [human] A whole visit of one problem on the tablet feels like it moves toward an end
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

- Stopping before any problem was found: the screen says so plainly and offers more questions, never an empty finding
- Going back, reloading or losing the connection in the middle: the bar and the place stay right
- The told case is one word, or 2,000 characters: one step, or at most eight, and Dan can correct them
- Without AI: the six screens still work, with one step per line and two fixed questions
- An old visit that stopped in the old deep check opens on the steps with nothing lost

## Reuse Check
- visit-bar — family: visit-header — rung: 3 — why: the header gets a bar of the current part in place of the five dots, and the button that stops — uses: .c-button
- split-steps — family: split-steps — rung: 4 — why: the told case becomes steps; nothing on the server does that — uses: none (server only)
- probe-problem — family: probe-problem — rung: 4 — why: two questions about one problem, another shape than the ten — uses: none (server only)
- early-finding — family: visit-pages — rung: 3 — why: the preliminary finding is a new page inside the visit shell — uses: .c-button, --color-bg
- card — family: screen-styles — rung: 3 — why: moved out of the finding page so that the preliminary finding uses it too — uses: --color-bg

## Adopt Check
- none — why: no new package

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/010-know-the-business.plan.md` on 2026-12-29; the two AI questions of the deep check use the look of `q-gap`, the numbers screen uses the number buttons of today, and the finding gets a small button "עריכה" that opens the existing review page

## Atomic Sub-tasks

- [x] T1: One tested rule says where the visit is and how much is left — src/app/core/domain/progress.ts, src/app/shared/visit-header/
- [x] T2: The deep check is six screens, forward and back — src/app/core/domain/dig-flow.ts, src/app/pages/visit/dig/
- [x] T3: A case told freely becomes steps the owner can correct — server/services/split-steps.js, server/routes/ai.js
- [x] T4: Two questions are written for this one problem — server/services/probe-problem.js
- [x] T5: The visit can stop at any time with a preliminary finding and go on later — src/app/pages/visit/finding/, src/app/core/domain/early-finding.ts

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task.

- `progressOf(visit): { part: 'know' | 'ask' | 'check' | 'done'; now: number; total: number }`. `now` is the screen that is open, from 1. `total`: 6 to 8, 10 to 12, 6. The bar is `now / total`. It replaces the five dots on every page of a visit.
- `DIG_SCREENS = ['tell', 'steps', 'probe-1', 'probe-2', 'numbers', 'ready']`. Old question names map to `steps` when the problem has steps, otherwise to `tell`. `Problem` gains `told: string`, `probes: { question; choices; choice; note }[]`, `owner` and `access` (`'me' | 'team' | 'outside' | 'nobody' | 'unknown'`), all optional when read.
- The choice page picks one problem. "לבדוק עוד בעיה" on the finding returns to it without the problems already checked; three at most.
- `POST /api/v1/ai/steps` `{ told }` → `{ steps }`: 1 to 8 steps in the order told, each with text, who, tool, kind, active minutes and wait only when they were said, otherwise null or 0. Low effort, 20 seconds. A number that is not in the text is dropped. Without AI each line or sentence is one step.
- `POST /api/v1/ai/probe` `{ facts, problem }` → `{ probes }`, exactly 2, high effort, 45 seconds; it starts when `steps` opens. They ask where the information comes from, what is decided and how, or what happens when it goes wrong, for this case. Without AI: the two existing questions about exceptions and about what was searched for.
- `numbers` holds cases in a month, exceptions and losses, each with "לא יודעים". Deleting a step asks first, in the existing dialog.
- "סיום ותוצאה עכשיו" shows from the first confirmed summary. "כן" sets `visit.stoppedAt` (the cursor) and opens the preliminary finding; more questions restores that cursor and clears it. During a deep check with steps, stopping makes a normal finding instead, with "לא צוין" for what is missing.
- The preliminary finding takes the hunt answer with the highest times × bother. It shows what was told, a possible solution and what is still unknown, and no hours or money. The AI words it through the existing finding route with a `preliminary` flag; without AI a template does.
- After `ready` the finding opens directly. Dan edits wording and scores on the existing review page through "עריכה".
- On a sideways tablet of 1280x800 every question screen fits without scrolling with five answers and four steps.
- Server tests: `a case without numbers gives steps without numbers` · `nine steps are cut to eight` · `probe returns exactly two` · `a preliminary finding holds no hours`
- Client specs: `progress is right on each of the parts` · `the total changes when questions are added` · `six screens forward and back` · `stop and return keep the place` · `an old deep check opens on the steps`
- e2e: the three `[ui]` criteria, and the existing deep check tests changed to the new screens.

## Technical Considerations
- Security surface: none new; the told case goes to the AI only with consent
- Data / migration: new optional fields; no stored visit is rewritten

## Backend Impact
- Collections affected: `VISIT`
- New collections: no
- Server changes needed: yes, two routes and two services

## Out of Scope

What the other parts own (`plans/010-know-the-business.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-29: the 17 screens of plan 010 approved (`designs ok`).
- Builder 012: `pnpm run build` -> exit 0; server tests of this change (deep-check, ai, visits, profile, questions, know) -> 62 pass, 0 fail; client specs of this change (14 files) -> TOTAL 72 SUCCESS.
- Builder 012: after T2 one `ng test` run with `--include='src/app/**/*.spec.ts'` (in effect the whole client suite) -> 184 SUCCESS; the gate still runs the suites whole.
- Builder 012: tests and code were written together; the named tests were not first seen failing.
- Builder 012: the three `[ui]` tests are in `e2e/012-progress-stop.spec.ts`, written, not run (no running app); `e2e/dig.spec.ts` and `e2e/finding.spec.ts` moved to the new screens, not run. `playwright test --list` loads all 18.
- Builder 012: "fits 1280x800 without scrolling" has compact CSS for a low sideways screen but was not measured in a browser.
