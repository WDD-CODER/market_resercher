# Plan 003 — Estimates, ranking and sorting of tasks as tested rules

Status: draft
Depends-on: 002
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

Dan must be able to explain every number and every decision on the spot, so they come from plain rules and never from AI.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** hours, money, ranking, sorting and the fixed wording are correct for the worked example and the edge cases.

- [auto] `pnpm run test` exits 0, including the worked example (21 hours, 11.5 to 17.8 saved)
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
src/app/core/content/he.ts
docs/brain/inventory.md
```

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- The owner does not know a number: hours, money and ranking still work and never show `NaN` or 0 as a fact
- Rounded rows and the rounded total may differ by half an hour; totals always come from the exact sum

## Reuse Check
- none — pure functions, nothing people see — uses: none (no styling)

## Adopt Check
- none — why: our own business rules, no new package

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: Hours, money and money at stake follow the agreed sums — shares, estimate, formats — src/app/core/domain/
- [x] T2: Problems are ranked and tasks sorted into three groups with a reason — rank, groups, preselection — src/app/core/domain/
- [x] T3: A finding and the hand-off text exist without any AI — templates, hand-off — src/app/core/domain/, src/app/core/content/he.ts

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Estimates, ranking and finding

**Files:** create in `src/app/core/domain/`: `shares.ts`, `estimate.ts`, `rank.ts`, `finding.ts`, `format.ts`, `hand-off.ts`, each with a `.spec.ts`

**Produces** (pure functions)

```ts
export const SHARES: Record<StepKind, { cautious: number; expected: number }>   // the table in the design
export interface Range { cautious: number; expected: number }
export interface Estimate { hours: number | null; saved: Range | null; money: Range | null; atStake: number | null; losses: number | null; customerWait: number }
export function estimate(problem: Problem, business: Business): Estimate
export function stepSaving(step: ProcessStep, casesPerMonth: number | null): Range | null
export interface Ranked { problem: Problem; estimate: Estimate; value: Score; total: number }
export function rank(problems: Problem[], business: Business): Ranked[]
export function problemStep(problem: Problem): ProcessStep | null
export function preselect(hunt: HuntAnswer[]): string[]
export function runnersUp(ranked: Ranked[], hunt: HuntAnswer[]): { title: string; checked: boolean }[]
export function groupOf(step: ProcessStep, problem: Problem): TaskGroup
export function sortedTasks(visit: Visit): Record<TaskGroup, { step: ProcessStep; problem: Problem; saving: Range | null; reasonKey: TextKey }[]>
export function templateFinding(ranked: Ranked[]): Finding | null
export function formatHours(n: number): string   // nearest 0.5
export function formatMoney(n: number): string   // nearest 50
export function formatWait(minutes: number): string   // "3 שעות", "יום", "יומיים", "4 ימים"
export function handOff(visit: Visit): string
```

- A step without minutes is left out of the sums. When no step has minutes, or cases per month is missing, `hours`, `saved` and `money` are `null` and the screens show "אין עדיין מספיק נתונים".
- Value: compare `money.expected + atStake` with the highest in the visit, from 67% = 3, from 33% = 2, below = 1. When the hourly cost or the average sale is missing, compare expected hours. When the highest is 0 or unknown, value is 1. Then add 1, up to 3, when a customer waits 1,440 minutes or more at any step.
- Total = value × 2 + ease + info + safety. Equal totals: more expected hours first, then the order chosen in the visit. A problem with `info` 1 goes below every problem with `info` 2 or 3.
- `problemStep`: the longest wait of 1,440 or more with `customerWaiting`; otherwise the largest expected saving; otherwise the first step.
- `preselect`: up to three problems with the highest times × bother; an unknown count is 1.
- `groupOf`, first match wins: Dan's own `step.group`; `people` for a `decide` or `human` step or a problem with `safety` 1; `prepare` for a problem with `info` 1 or `ease` 1; otherwise `now`. `sortedTasks` orders each group by expected saving, unknown last.
- Reasons, in `he.ts`: decide `זו החלטה שלכם` · human `צריך אדם מול אדם` · safety 1 `טעות כאן יקרה מדי` · info 1 `המידע עוד לא רשום במקום אחד` · ease 1 `צריך קודם לסדר את הדרך` · retype `אותם פרטים נרשמים שוב` · chase `תזכורת קבועה` · message `אותה הודעה בכל פעם` · schedule `תיאום שחוזר על עצמו` · lookup `אותו חיפוש בכל פעם`.
- `runnersUp`: other dug problems by rank, then remaining hunt problems by times × bother marked unchecked, two in all.
- `templateFinding` texts, kept in `he.ts`:
  - waiting: `{title}: אחרי "{step}" הלקוח מחכה {wait}. את זה כדאי לפתור קודם.`
  - saving: `{title}: "{step}" לוקח {hours} שעות בחודש. את זה כדאי לפתור קודם.`
  - no numbers: `{title}: כדאי להתחיל מהשלב "{step}".`
  - when every problem has `info` 1, add: `קודם צריך לאסוף את המידע במקום אחד.`
  - after, by kind: retype `הפרטים נרשמים פעם אחת ועוברים לבד לכל מקום.` · chase `התזכורת יוצאת לבד, ואתם רואים רק את מי שלא ענה.` · message `ההודעה מוכנה מראש, ואתם רק מאשרים.` · schedule `הלקוח קובע לבד, והיומן מתעדכן.` · lookup `המידע מגיע אליכם בלי לחפש ובלי לשאול.` · decide `כל הנתונים מולכם ברגע ההחלטה.` · human `השיחה נשארת שלכם, וההכנה אליה מוכנה מראש.`
- `handOff` lists the process, inputs, outputs, tools, decisions, exceptions and a privacy note, without the contact name or phone.

- Specs. Worked example: 30 cases a month, hourly cost 120, average sale 1,800, 2 losses; steps message 2, lookup 10 with a 2,880-minute customer wait, retype 25, chase 5 → hours 21; saved 11.5 and 17.8; money 1,380 and 2,136; at stake 3,600; `formatHours(17.8)` "18"; `formatMoney(1380)` "1,400" and `formatMoney(2136)` "2,150"; `problemStep` is the lookup step
- Specs. Edges: no cases per month gives `null`, never `NaN` · one step without minutes leaves the others counted · no hourly cost gives hours but no money · all zero gives value 1 for each · a day of customer wait raises value 1 to 2 and leaves 3 at 3 · `info` 1 never ranks first when another problem has 2 · a decide step stays with people even when it takes the most time · `safety` 1 moves every step of the problem to people · Dan's own group wins over the rule · no problems gives `templateFinding` `null` · hand-off omits name and phone
- Implement, commit `feat: calculate estimates and ranking`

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
- Builder: the specs were run before their code and failed (`ng test --include=.../estimate.spec.ts` → exit 1, modules not found). After the code: `ng test --include="src/app/core/domain/**/*.spec.ts"` → exit 0, 40 SUCCESS; `node --test server/test/visits.test.js` → exit 0, pass 12; `pnpm run build` → exit 0; `override-check.mjs` → exit 0; `scope-check.mjs --diff` → exit 0, `SCOPE: ok`.
- Builder: ESCALATE, scope. `kit-checks.mjs` → exit 1, `inventory-stale docs/brain/inventory.md`. The file is already stale on `orch/visit-app` (only the family order differs, from the merge of plans 001 and 002); this branch changes no family. Offer: `approved: docs/brain/inventory.md`, then `node scripts/inventory.mjs`.
- Builder (resume): answer 003-1 approved `docs/brain/inventory.md`; ran `node scripts/inventory.mjs` → exit 0 (family order only). Domain specs → exit 0, 40 SUCCESS; `node --test server/test/visits.test.js` → exit 0, pass 12.
