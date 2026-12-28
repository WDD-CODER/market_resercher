# Plan 005 — Start a visit: list, business details, hunt questions and choice

Status: draft
Depends-on: 003, 004
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

This is the first half of a visit: getting to know the business and finding the problems worth a closer look.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** Dan can sign in, start a visit, ask the ten questions and choose up to three problems.

- [ui] `/`: with no visits, the page shows "עוד אין ביקורים"
- [ui] `/visit/:id/hunt`: pick "יום" on question 1, set 6 times and the middle face, press "הבא": the band under "מה מצאנו עד עכשיו" shows "לקוחות שמחכים לתשובה"
- [human] `/`: press "מחיקה", then "ביטול": a question appears and the visit is still in the list
- [auto] `pnpm run test` exits 0, including the component spec "a wrong passcode shows הקוד לא נכון and stays on the page"
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0

## Execution Mode
- Parallel: no
- Concurrent plans: none
- Isolated DB: no

## Read-Write Scope

```scope
src/app/**
src/app/**/*.spec.ts
e2e/**
docs/brain/inventory.md
docs/brain/component-families.md
```

`src/app/app.routes.ts` is normally append-only. This part replaces its one placeholder route and deletes `src/app/pages/placeholder/`.

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- An address of a visit that does not exist returns to the list with a message, never a blank page
- Going back and choosing other problems keeps the steps of a problem that stays chosen

## Reuse Check
- login, visits, visit, business, hunt, choose (.error .wide .third .hint .tools .agree .context .cards .ask .more .moods .found .later .loading .notice .status .who .date .progress .delete) — family: none — rung: 4 — why: the pages of the first half of a visit and their own layout — uses: .c-tile, .c-button, .c-band
- conflict-dialog — family: confirm-dialog — rung: 3 — why: a choice between two named answers, which a yes or no question cannot ask — uses: .c-button
- screen, progress-dots, field (.nav .dots .done) — family: none — rung: 4 — why: styles that two or more screens share — uses: --space-s, --color-line, --color-done

## Adopt Check
- none — why: no new package

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: Dan signs in and sees his visits — login, list, delete with a question first — src/app/pages/login/, src/app/pages/visits/
- [x] T2: A new visit starts with the business details — visit shell, conflict dialog, business page — src/app/pages/visit/
- [x] T3: The ten questions collect problems and the owner picks what to check — hunt, choose — src/app/pages/visit/hunt/, src/app/pages/visit/choose/
- [x] T4: The two screen checks are written as short browser tests — e2e/start.spec.ts

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Start, business, hunt and choose

**Files:** create `src/app/pages/login/`, `pages/visits/`, `pages/visit/visit.component.ts` (shell with header), `pages/visit/business/`, `pages/visit/hunt/`, `pages/visit/choose/`; modify `src/app/app.routes.ts`; delete `src/app/pages/placeholder/`; e2e `e2e/start.spec.ts`

- Routes, lazy loaded: `/login`, `/`, `/visit/:id/:stage`, `/visit/:id/tasks`, `/visit/:id/report`. Unknown addresses go to `/`. An unknown stage opens the visit at its cursor.
- Header progress: business 1, hunt and choose 2, dig 3, review 4, finding 5.
- The settings button of `e-visits` comes with plan 009; leave it out here.
- The list shows "טוען", an error with "לנסות שוב", or "עוד אין ביקורים". Delete asks "למחוק את הביקור של {name}? אי אפשר לשחזר."
- Business: "מתחילים" needs the description. Numbers accept digits and commas, open the number keyboard and store `null` when empty. A line under the description says "בלי שמות של לקוחות, בבקשה".
- Hunt reads `visit.prompts`. A choice marked `isProblem: false` hides the count and faces and is stored as no problem. In the general set those are "כמה דקות", "כן, באותו שבוע", "אין חובות" and "לא עלה כלום". The count starts at 1, the face at the middle.
- After the last question: choose. No problems found: show "לא מצאנו משהו שמציק מספיק" with "חזרה לשאלות". Cards beyond the third cannot be switched on until another is off. Changing the choice later keeps the steps already entered for a problem that stays.

- e2e for the empty list and hunt criteria above. Every e2e of the visit app opens the app with the development passcode `246810` of plan 001, through one helper in `e2e/`; it needs no test account and no `.env`. Each saves a screenshot to `e2e/screens/`
- Implement, commit `feat: add the first half of the visit`

## Backend Impact — None

## Technical Considerations
- Security surface: a public login page; no secret in the client
- Data / migration: none

## Out of Scope

Everything the other parts of the visit app own (`plans/001-visit-app.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Planner 2026-12-28: the wrong-passcode check moved from a browser card to a component spec, because the run asks for a test account in `.env` and this app has none.
- Human 2026-12-28: screens approved (`designs ok`). After the full plan and its seven packages were listed for approval, Dan asked to orchestrate and execute it overnight. The Planner split it into plans 001 to 009 so each part is checked and merged on its own.
- Builder: the login spec was run before the page and failed to compile (`./login.component` not found). `ng test --include` over the pages, shared, app and visit-service specs: exit 0, 45 SUCCESS. `node --test server/test/visits.test.js`: exit 0.
- Builder: `pnpm run build`: exit 0. `override-check.mjs`: ok. The `[ui]` tests are in `e2e/start.spec.ts`: written, not run (no running app).
- Builder: ESCALATE, scope. `kit-checks.mjs`: exit 1, three `reuse-registry-missing-piece` findings and nothing else. Offer: `approved: docs/brain/component-families.md`. The change: (1) a heading `visit-pages` (selector `app-visit`) naming login, visits, visit, business, hunt, choose; (2) under `confirm-dialog` a line naming conflict-dialog, which shares its stylesheet; (3) a heading `screen-styles` (selector `.nav`) naming screen, progress-dots, field. Then `node scripts/inventory.mjs`.
- Builder (resume): question 005-1 answered `approved: docs/brain/component-families.md` by the advisor. Added the headings `visit-pages` and `screen-styles` and the conflict-dialog line, ran `node scripts/inventory.mjs`. `kit-checks.mjs`: exit 0, `KIT_CHECKS: ok (9 checks)`.
- Builder (resume): `pnpm run build`: exit 0. `node scripts/scope-check.mjs --diff=origin/orch/visit-app` (this worktree's copy): exit 0, `SCOPE: ok`; the main folder's copy reads the main folder, not this branch. `override-check.mjs`: exit 0. `ng test --include` (pages, shared, app, visit service): 45 SUCCESS. `node --test server/test/visits.test.js`: pass 12, fail 0. e2e: written, not run.
