# Plan 002 — Look, Hebrew text, drawings and shared interface pieces

Status: draft
Depends-on: none
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

Every screen of the visit app needs the same look, wording and pictures. Building them once keeps the screens alike and lets questions change without new pictures.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** every shared piece exists, looks like the approved pictures and is ready for the pages.

- [auto] `pnpm run test` exits 0
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0

## Execution Mode
- Parallel: yes
- Concurrent plans: 001
- Isolated DB: no

## Read-Write Scope

```scope
src/**
src/app/**/*.spec.ts
angular.json
package.json
pnpm-lock.yaml
tsconfig.json
docs/brain/component-families.md
docs/brain/inventory.md
```

The placeholder page stays until plan 005.

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- Eight steps with long Hebrew names: the path scrolls inside its own band, the page does not
- An unknown picture id draws the "anything else" picture, never an empty space

## Reuse Check
- Answer tiles (answer-tiles, .c-tile, .small) — family: none — rung: 4 — why: no shared piece exists yet — uses: .c-tile, --color-ink, --radius-l
- Process path (process-path, .c-band, .scroller, .highlight, .big, .next) — family: none — rung: 4 — why: the drawn process is the core of this product — uses: .c-band, --color-sky, --color-wait
- Visit header with progress and save state (visit-header, .dots, .done, .saved) — family: none — rung: 4 — why: shared by every stage — uses: --color-done, --space-m
- Number stepper (number-stepper, .c-round-button) — family: none — rung: 4 — why: tapping a count without the keyboard — uses: .c-round-button
- Confirm dialog (confirm-dialog, .actions) — family: none — rung: 4 — why: deletion asks first; built on the native dialog element — uses: .c-button
- Drawings (drawing) — family: none — rung: 4 — why: one component holds all inline drawings from the mock-ups — uses: none (inline svg)
- Text lookup and pipe (translation, translate) — family: none — rung: 4 — why: all interface text comes from one file — uses: none (no styling)
- Look tokens and buttons (.c-button, .c-button--primary, --color-bg, --color-ink, --color-mute, --color-soft, --color-sky, --color-line, --color-done, --color-wait, --color-warning-text, --font-family, --fs-s, --fs-m, --fs-l, --fs-xl, --fs-title, --fw-medium, --fw-bold, --space-xs, --space-s, --space-m, --space-l, --space-xl, --radius-s, --radius-l, --radius-xl, --radius-pill, --size-touch, --size-button, --shadow-tile, --ease-smooth) — family: none — rung: 4 — why: the look is set in one place — uses: .c-button, --color-ink

## Adopt Check
- Hebrew font served by the app — candidate: @fontsource-variable/rubik — verdict: adopt — license: OFL-1.1 — why: works offline, no request to an outside font service
- Answer tiles — verdict: skip — why: a few buttons in our own approved look
- Process path — verdict: skip — why: our own drawing of the owner's process
- Visit header with progress and save state — verdict: skip — why: tied to our own stages
- Number stepper — verdict: skip — why: two buttons and a number
- Confirm dialog — verdict: skip — why: the browser's own dialog element does the work
- Drawings — verdict: skip — why: our own approved pictures

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: Colours, font and direction are set in one place so every screen matches — tokens, Rubik, Hebrew page — src/styles.scss, src/index.html, angular.json
- [x] T2: All wording and the ten questions live in one checked file — types, texts, translate pipe — src/app/core/
- [x] T3: One fixed set of 30 pictures serves every question — drawings by meaning — src/app/shared/drawing/
- [x] T4: Tiles, process path, header, stepper and dialog are ready to reuse — shared components, family entries — src/app/shared/, docs/brain/component-families.md

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Look, text and shared pieces

**Files:** modify `src/styles.scss`, `src/index.html` (`lang="he" dir="rtl"`, title "איפה העסק מאבד זמן"), `angular.json`, `package.json`, `tsconfig.json` (aliases `@services/*`, `@models/*`, `@domain/*`, `@content/*`, `@shared/*`); create `src/app/core/models/visit.model.ts`, `src/app/core/content/he.ts`, `src/app/core/content/hunt-prompts.ts`, `src/app/core/services/translation.service.ts`, `src/app/core/pipes/translate.pipe.ts`, and under `src/app/shared/`: `drawing/`, `answer-tiles/`, `process-path/`, `visit-header/`, `number-stepper/`, `confirm-dialog/`

**Produces** (`visit.model.ts`)

```ts
export type Stage = 'business' | 'hunt' | 'choose' | 'dig' | 'review' | 'finding' | 'report'
export type StepKind = 'retype' | 'chase' | 'message' | 'schedule' | 'lookup' | 'decide' | 'human'
export type ToolId = 'whatsapp' | 'phone' | 'email' | 'paper' | 'excel' | 'system'
export type HuntId = 'slow-reply' | 'lost-quote' | 'repeat-question' | 'double-typing' | 'waiting' | 'in-your-head' | 'rework' | 'unpaid' | 'no-show' | 'evening'
export type Score = 1 | 2 | 3
export interface Business { name: string; contact: string; phone: string; kind: string; people: number | null; tools: ToolId[]; averageSale: number | null; hourlyCost: number | null; aiConsent: boolean }
export interface HuntAnswer { promptId: string; isProblem: boolean; choice: string; note: string; timesLastMonth: number | null; bother: Score }
export interface ProcessStep { id: string; text: string; who: string; tool: ToolId | null; kind: StepKind; activeMinutes: number | null; waitMinutes: number; customerWaiting: boolean; lookedFor: string; typedTwice: boolean; decision: string; group: TaskGroup | null }
export interface Problem { id: string; promptId: string; title: string; trigger: string; steps: ProcessStep[]; exception: string; exceptionsLastMonth: number | null; lossesLastMonth: number | null; casesPerMonth: number | null; ease: Score; info: Score; safety: Score }
export type TaskGroup = 'now' | 'prepare' | 'people'
export interface HuntPrompt { id: HuntId; title: string; question: string; choices: { id: string; label: string; drawing: DrawingId; isProblem: boolean }[] }
export interface Finding { problemId: string; stepId: string; headline: string; before: string; after: string; sources: string[]; edited: boolean; nextMeeting: string | null }
export interface Cursor { stage: Stage; prompt: number; problem: number; step: number; question: string }
export interface Visit { id: string; revision: number; createdAt: string; updatedAt: string; lang: 'he' | 'en'; cursor: Cursor; business: Business; prompts: HuntPrompt[]; hunt: HuntAnswer[]; problems: Problem[]; finding: Finding | null }
```

- `waitMinutes` is the wait after the step. A day is 1,440 minutes.
- `DrawingId` is a closed list, one per picture in `e-adapt`, by meaning: `now hours day two-days week wait` · `typing search message reminder decision talk` · `me worker customer supplier accountant` · `phone email document money goods place repair` · `yes no other` · `mood-1 mood-2 mood-3`. `calendar` work uses `week`. An unknown id draws `other`.
- `visit.prompts` holds the questions this visit really used, so an old visit always shows its own wording. `group` on a step is Dan's own choice of group; `null` means the rule decides.
- `HUNT_PROMPTS: HuntPrompt[]`, the general questions, in the order and wording of `e-questions.html`. `title` is the short problem name used on cards, for example "לקוחות שמחכים לתשובה" for `slow-reply`.
- `he.ts` exports `HE`; `type TextKey = keyof typeof HE`, so a missing text fails the build. `t` takes a key and optional values for `{name}` places.
- `<app-drawing [id] [size]>`; `<app-answer-tiles [options] [(value)]>` as a radio group; `<app-process-path [steps] [highlightId] [open]>`; `<app-visit-header [name] [done] [saveState]>` with `'saved' | 'saving' | 'offline'` shown as "נשמר", "שומר", "נשמר בטאבלט"; `<app-number-stepper [(value)]>`; `<app-confirm-dialog>` with `ask(textKey): Promise<boolean>`.
- The path draws the tool's picture for a step, or the kind's picture without a tool, and an hourglass after any step waiting an hour or more. The largest wait gets the big size. Beyond five items the band scrolls inside itself.

- Specs: `translate.pipe` fills `{name}` · `answer-tiles` moves with the arrow keys and marks the chosen tile · `process-path` with eight steps keeps the page width · `process-path` shows no hourglass for a wait of 0
- Implement, commit `feat: add the look, Hebrew text and shared pieces`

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
- Build 002: the named specs were written first; the pipe spec run failed with "Cannot find module" before the code existed. After the code: `pnpm exec ng test --include=<the 8 focused specs>` -> 16 of 16 SUCCESS; `pnpm run build` -> exit 0, initial total 197.50 kB.
- Build 002: `pnpm add` fails when the folder is typed as `.../ag/...`; run it from `.../AG/...` (the real letter case).
- Build 002: the path words its own waits (`wait.*` in `he.ts`). Plan 003's `formatWait` can replace `waitLabel` in `process-path.component.ts` once both are merged.
