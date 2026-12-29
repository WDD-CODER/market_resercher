# Plan 014 — Help on every screen and a short first-time guide

Status: draft
Depends-on: 013
Snapshot: e1ae23f2d41800af6398ec6aea07d7868d35d387
Source: `plans/010-know-the-business.plan.md`, the approved design of the new flow, split into five parts

## Problem Statement

Dan and the customers have to guess what a screen wants from them. Each thing they need to understand should explain itself in simple words.

**Read first in `plans/010-know-the-business.plan.md`:** `## Design`, `## UI/UX Notes` and `## Mockups`; and `## Global Constraints`
in `plans/1-100/001-visit-app.plan.md`. They apply here in full. The approved pictures are in `plans/mockups/010/`; screens must match
them. Types, routes and names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** a person who never saw the app knows on every screen what to do and why.

- [ui] Question 1, press "?": the help text is visible; press again: it is gone
- [ui] A new browser, first question: "הסבר 1 מתוך 3" is visible; press "לדלג על ההסברים" and reload: it is not shown
- [human] Someone who never saw the app gets from the first screen to a finding without asking Dan what to do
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

- Help opened near an edge or on a phone of 375 px: it stays inside the screen and hides no answer that is needed
- Keyboard and screen reader: focus, Escape and the link between button and text work
- A tap elsewhere or the next question closes the help
- The guide never covers a question twice on one tablet, and works without a connection
- Browser storage is blocked: the guide can be closed and nothing breaks

## Reuse Check
- help button with its text — family: none — rung: 4 — why: no tooltip exists in the app — uses: .c-button
- first-time guide — family: none — rung: 4 — why: no guide exists; it is drawn in the existing dialog — uses: .c-button

## Adopt Check
- help button with its text — verdict: build — candidate: @angular/cdk — license: MIT — why: the browser popover does the opening and closing; a package would add weight for one small piece
- first-time guide — verdict: skip — why: three cards in the existing dialog

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/010-know-the-business.plan.md` on 2026-12-29; the same help button appears on the pages without their own picture

## Atomic Sub-tasks

- [x] T1: One help button opens a short text and works by touch and keyboard — src/app/shared/help/
- [x] T2: Every screen and figure has its explanation, checked so that none is missing — src/app/core/content/help.ts, src/app/pages/
- [x] T3: A short guide appears once in each part and can be opened again — src/app/shared/guide/

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task.

- `<app-help key="...">`: a button with `aria-expanded` and `aria-controls`, and a text drawn with the popover attribute; Escape, a tap elsewhere and a change of screen close it. One open at a time.
- Texts in `help.ts`, one or two sentences of up to 140 characters each, in plain Hebrew without technical words. `HelpKey` is a type, so a missing text fails the build. Customer screens say how to answer; Dan's screens (visits list, bank, review, settings) say what the thing does.
- Places: every heading of a visit; times a month; how much it bothers; saving and how it was calculated; solution kinds; readiness; each sorted group; the bookmark; the preliminary mark; both key rows and the models in the settings; "העתקה לבניית הסוכן".
- Questions from the AI use one shared text: think of the last real time, not of an average; unsure means pick the closest.
- `<app-guide part="know | ask | check">`: 3 cards at most, "הסבר 1 מתוך 3", next, skip. Seen parts are kept in the browser's storage per tablet, never on the visit. "?" of the part's first screen holds "להציג שוב את ההסבר".
- Client specs: `one help at a time` · `Escape closes and returns the focus` · `every help key has a text within the limit` · `the guide shows once per part` · `blocked storage does not break the page`
- e2e: the two `[ui]` criteria, and a check at 375, 800 and 1280 px that an open help stays inside the screen.

## Technical Considerations
- Security surface: none
- Data / migration: none; one key in the browser's storage

## Backend Impact
- Collections affected: none
- New collections: no
- Server changes needed: no

## Out of Scope

What the other parts own (`plans/010-know-the-business.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-29: the 17 screens of plan 010 approved (`designs ok`).
- Builder 014: the client specs of this change (16 files), one at a time with `ng test --include` -> all pass; one failure on the way (review: the "?" had the colour of its card) is fixed and rerun -> 10 of 10.
- Builder 014: `pnpm run build` -> exit 0.
- Builder 014: the e2e tests in `e2e/014-help-and-guide.spec.ts` are written and listed by `playwright test --list` (3 tests), not run (no running app). `openApp` now marks every guide as seen, so that the older tests are not covered by it.
- Builder 014: whole suites (`pnpm run lint`, `test`, `test:server`) are left to the gate; `server/` is unchanged.
- Builder 014, fix round 1: the five tester findings are fixed; the tester's five scripts, run from the run folder -> all OK, exit 0. Client specs of business, dig, hunt, know, guide, help and readiness, one file at a time -> all pass (6, 10, 11, 12, 4, 6, 4). New e2e test `014-4` is written, not run.
- behaviour: [design] with general questions the first "ask" guide card reads "יש 10 שאלות קצרות" without "שנבנו לעסק שלכם" — reverse: drop `[general]` on `app-guide` in `hunt.component.html`.
