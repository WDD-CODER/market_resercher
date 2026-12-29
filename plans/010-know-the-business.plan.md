# Plan 010 — Know the business first, then ask tailored questions that end

Status: draft
Depends-on: 009
Snapshot: e1ae23f2d41800af6398ec6aea07d7868d35d387
Source: Dan's test of the app and his answers of 2026-12-29; ideas taken from the pasted "Tool 1" plan

## Problem Statement

Dan tested the app: the questions never seemed to end, and they did not fit the business. The deep check repeats three
screens per step with no limit, and the AI only rewords ten fixed topics. This plan holds the design of the new flow and
the pictures for all its parts, and builds the first part: understanding the business.

Read `## Global Constraints` in `plans/1-100/001-visit-app.plan.md` first; they apply here in full.

## Design

"Dan decided" marks Dan's own choices.

### The flow

1. **Know the business** (Dan decided: separate from the task questions, and guided). Six fixed subjects, one screen each, every one with a line "כדאי לספר" that says what to mention. Then up to 2 AI questions about what is still missing, then a summary the owner corrects and confirms.
2. **Ten questions** that look for tasks (Dan decided). A strong model with deep thinking writes them from the confirmed summary, or takes saved questions that truly fit and adjusts them.
3. **Up to 2 extra questions** when the AI does not understand enough (Dan decided). The total changes from 10 to 11 or 12 at once, and an in-between screen says so. Never a second extension.
4. **Deep check of one problem**, exactly 6 screens: tell the last case freely, correct the steps, two AI questions about this problem, numbers (cases and losses in a month), who will own a solution and who can give access.
5. **Finding.** Afterwards Dan may check another problem, which is again 6 screens.

### The facts the AI must have

| # | Subject | What to mention |
| --- | --- | --- |
| 1 | What is sold and to whom | main service, kinds of customers, what brings in most of the work |
| 2 | How customers arrive | channels, how many a week, busy times |
| 3 | From first contact to payment | the steps in order, when a price is given, when money arrives |
| 4 | Who does what | the people, what only the owner can do |
| 5 | Where information is kept | tools, notebooks, files, what is copied between them |
| 6 | Dependence and sensitivity | suppliers and outside parties, customer or health or money details |

A subject counts as understood only when the AI can point to the answer it came from. "לא יודעים" is a valid answer: it is recorded as unknown and never guessed.

### Progress and stopping (Dan decided)

- The bar shows the current part only: its name, "N מתוך M", and a fill of N / M. M changes only when questions are really added, and then the screen says so.
- "סיום ותוצאה עכשיו" is on every question screen from the first confirmed answer. It asks once, then makes a preliminary finding from what exists. Without a deep check there are no hours or money, and the screen says what is missing.
- "לענות על עוד שאלות" on the preliminary finding returns to the exact question that was open. No answer is lost, and the finding is made again afterwards.

### Question bank (Dan decided)

- A small bookmark on each AI question, for Dan. Saving stores: question, answers with pictures, topic, kind of business, what it helps find, times used. Never the customer's name, answers or notes. The AI writes topic, kind and purpose; Dan can edit them.
- When questions are made, the server sends the saved questions, first those of a near kind of business, up to 60. The model says for each chosen one why it fits. It is told to use none when none fits.
- Page "מאגר השאלות", from the visits list: search, edit, delete with a question first.

### Models and cost

- Understanding, question making, choosing from the bank, extras and the deep-check questions use the chosen model with high effort. Splitting a told case into steps uses low effort.
- Making the ten questions happens while the owner reads the summary, and starts again only if it is corrected. Waiting is always escapable: the general questions are used.
- Dan's own visits use an API key fed by the monthly credit of his Claude plan; a public site uses another key. Both are the named keys that already exist. The app never uses a Claude login: Anthropic asks products to use an API key.

### Help (Dan decided)

- "?" beside every heading and figure opens one or two simple sentences. Tap to open and close; works by keyboard.
- A guide of up to 3 cards the first time each part opens on a tablet, skippable, reopened from "?".
- Customer screens explain what to answer. Dan's screens (review, bank, settings) explain what to do.

### Also included

- Solution type per task: ready prompt for a chat, smart assistant, full automation. The simplest that works.
- 30, 60 and 90 day plan without dates: first fix and tasks possible now; then assistants or prepared tasks; then automations as a pilot. An empty stage says so.
- Readiness: information, access, sensitive data, owner. Unknown is "לבדיקה בשלב האפיון". It never blocks.
- Hours and money always round down: under 10 hours to half an hour, above to a whole hour, money to 10 shekels.
- Lower starting shares, cautious and expected: retyping 40% and 65%, chasing 40% and 65%, message 30% and 50%, scheduling 40% and 65%, looking up 25% and 45%, deciding 0% and 10%, people's work 0%. Judgment, until measured.
- A fuller hand-off: cases and hours a month, solution type, readiness.
- A privacy screen before the first question. A professional must check it before real customers.
- The four fixes: a real "היום" text, a way back to the visits list, a question before a step is deleted, no cut-off on a sideways tablet.

### Approaches considered

| Approach | Trade-off |
| --- | --- |
| **Prepare the set, then one round after a problem is chosen (picked)** | Tailored, with few waits and a true progress bar |
| The AI chooses after every answer | Adapts most; a wait after each answer and no true progress bar |
| Only pick from a bank | Fast and cheap; weak until the bank is large |

## Parts

Each following part gets its own plan once the pictures are approved.

- 010: know the business: six guided subjects, missing details, confirmed summary, privacy screen
- 011: ten tailored questions, up to two more, question bank
- 012: true progress bar, stop at any time, deep check in six screens
- 013: finding, solution types, 90 day plan, readiness, careful numbers, hand-off
- 014: help on every screen and the first-time guide

## Goals & Success Criteria

**Primary:** before any task question, the app holds a summary of the business that the owner confirmed.

- [ui] New visit, answer subject 1: the header shows "היכרות 2 מתוך 6"
- [ui] With the AI off, finish the six subjects: the screen "כך הבנו את העסק שלכם. נכון?" shows the owner's own words
- [human] With a real key, two different businesses: the extra questions ask about something truly missing, and the summary is right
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

- An old visit without a business summary opens and continues without an error
- The AI is off, slow or refuses: the six subjects and a summary in the owner's words still work
- The owner answers "לא יודעים" to everything: nothing is invented and the visit goes on
- The owner corrects the summary: the correction wins over the earlier answer
- An answer holds text that looks like instructions: it is treated as data

## Reuse Check
- know — family: visit-pages — rung: 3 — why: the guided subjects are a new stage inside the visit shell — uses: .c-tile, .c-button, .c-band
- know-styles (.summary-grid .summary-card .answer .tip .tools .subjects .known) — family: visit-pages — rung: 3 — why: the layout of the subjects and their summary — uses: .c-tile, --color-bg, --color-soft
- privacy-screen (.privacy .terms) — family: visit-pages — rung: 3 — why: the page before the first question — uses: .c-button, --color-bg
- .row — family: screen-styles — rung: 3 — why: moved out of the settings page so that the privacy screen uses it too — uses: .c-button
- .ask — family: screen-styles — rung: 3 — why: moved out of the hunt page so that the subjects use it too — uses: --space-l
- part-count (.count .track) — family: visit-header — rung: 3 — why: the header shows "N of M" — uses: --color-done, --color-line
- page-colours (--color-page --color-outline) — family: look — rung: 3 — why: the page background and its drawings — uses: --color-page, --color-outline
- backdrop — family: none — rung: 4 — why: one background behind every page; nothing like it exists — uses: --color-outline
- know-business — family: none — rung: 4 — why: one place on the server that understands the business — uses: none (server only)

## Adopt Check
- none — why: no new package

## Defaults

## UI/UX Notes

- The pictures are the look. Types, colours and drawings stay those of plan 001.
- Background (Dan chose "workshop"): light blue `#f1f7fd` with faint outlines of everyday work things at the two sides only, `#c9dff3`, never behind text on a tablet, half as strong on pages with much text, no movement. White cards and tiles; band `#dcebfa`. It is one shared piece behind every page of the app, the older ones too. The report and every print stay white.
- The existing business page keeps the name, contact, people, sale and hourly cost; the free text and the tools move into subjects 1 and 5.

## Mockups
- q-privacy — page: before we start — new — file: plans/mockups/010/q-privacy.html — covers: src/app/pages/visit/business/** — does: the two rows choose with or without AI; start opens subject 1; back opens the business page
- q-know — page: guided subject — new — file: plans/mockups/010/q-know.html — covers: src/app/pages/visit/know/**, src/app/shared/backdrop/**, src/styles.scss, src/app/app.html — does: the background is not clickable; the field takes typing or dictation; unknown records unknown and goes on; next and back move; ? opens help; finish now asks first; the subject chips are not clickable
- q-gap — page: missing detail — new — file: plans/mockups/010/q-gap.html — covers: src/app/pages/visit/know/** — does: a tile picks one answer; the rest as in q-know
- q-picture — page: summary of the business — new — file: plans/mockups/010/q-picture.html — covers: src/app/pages/visit/know/** — does: a card opens its text for editing; the main button confirms and opens the ten questions
- q-ask — page: tailored question with help open — change — file: plans/mockups/010/q-ask.html — covers: src/app/pages/visit/hunt/**, src/app/shared/visit-header/** — does: the bookmark saves the question to the bank or removes it; ? opens or closes the help; the rest as today
- q-extra — page: two more questions — new — file: plans/mockups/010/q-extra.html — covers: src/app/pages/visit/hunt/** — does: the main button opens question 11; skip goes on without them
- q-stop — page: finish now — new — file: plans/mockups/010/q-stop.html — covers: src/app/shared/confirm-dialog/** — does: yes makes the preliminary finding; continue closes the window
- q-early — page: preliminary finding — new — file: plans/mockups/010/q-early.html — covers: src/app/pages/visit/finding/** — does: more questions returns to the open question; preliminary report opens the report
- q-tell — page: deep check, tell the last case — change — file: plans/mockups/010/q-tell.html — covers: src/app/pages/visit/dig/** — does: the field takes typing or dictation; next splits it into steps
- q-steps — page: deep check, the steps — change — file: plans/mockups/010/q-steps.html — covers: src/app/pages/visit/dig/** — does: each value opens its choices; x asks and then deletes; add opens an empty step
- q-ready — page: deep check, owner and access — new — file: plans/mockups/010/q-ready.html — covers: src/app/pages/visit/dig/** — does: one tile per row; the main button opens the finding
- q-finding — page: finding — change — file: plans/mockups/010/q-finding.html — covers: src/app/pages/visit/finding/** — does: check another problem opens the choice; all tasks and report open those pages; how we calculated opens the table; ? opens help; visits list leaves the visit
- q-tasks — page: sorted tasks — change — file: plans/mockups/010/q-tasks.html — covers: src/app/pages/visit/tasks/** — does: back returns to the finding; report opens the report; cards are not clickable
- q-report — page: report — change — file: plans/mockups/010/q-report.html — covers: src/app/pages/report/** — does: PDF opens the print window; copy copies the hand-off; back returns; visits list leaves the visit
- q-bank — page: question bank — new — file: plans/mockups/010/q-bank.html — covers: src/app/pages/bank/**, src/app/pages/visits/** — does: search filters; edit opens the question; delete asks first; back opens the visits list
- q-settings — page: AI settings — change — file: plans/mockups/010/q-settings.html — covers: src/app/pages/settings/** — does: a row switches key or model at once; test makes one small call; back opens the visits list
- q-guide — page: first-time guide — new — file: plans/mockups/010/q-guide.html — covers: src/app/shared/guide/** — does: next opens the next card; skip closes the guide on this tablet

Mockups-approved: Human 2026-12-29 — 7a5353b927aaeed1

## Atomic Sub-tasks

- [x] T1: The visit remembers six facts about the business and old visits still open — model, checks — server/utils/validate-visit.js, src/app/core/models/visit.model.ts
- [x] T2: The AI says what is missing and sums the business up only from real answers — server/services/know-business.js, server/routes/ai.js
- [x] T3: The owner sees who keeps the answers before the first question — src/app/pages/visit/business/
- [x] T4: Six guided screens and a summary the owner can correct — src/app/pages/visit/know/
- [x] T5: Every page has the quiet work background, and print stays white — src/app/shared/backdrop/, src/styles.scss, src/app/app.html

## Build details

Write the named tests first and see them fail. One commit per sub-task.

- `Visit.profile: { facts: { id: FactId; answer: string; unknown: boolean; summary: string; confirmed: boolean }[]; gaps: { question: string; choices: HuntPrompt['choices']; choice: string; factId: FactId }[] } | null`; `FactId = 'offer' | 'arrival' | 'journey' | 'people' | 'records' | 'risk'`. A visit without `profile` is read as `null`; a visit already past `business` is not sent back. New stage `know` between `business` and `hunt`.
- `POST /api/v1/ai/know` `{ facts, people }` → 200 `{ summaries: { id, text, understood }[], gaps }` or 503 `{ reason }`; `gaps` holds 0 to 2 questions, only for a subject that is not understood, with 2 to 5 answers. `askClaude` gets an `effort` argument; this route uses `high`, time limit 60 seconds.
- A summary with a number that is not in the answers is replaced by the owner's own words. Name, contact and phone are never sent. Without consent no call is made.
- Order of the parts: on the new screens this part leaves out what a later part brings: the button "סיום ותוצאה עכשיו" (012) and "?" (014). The visit header gets an optional `progress` input `{ label, now, total }`, used here for "היכרות N מתוך M"; other pages keep the dots until 012.
- `askClaude` with `effort: 'high'` needs room for thinking: `max_tokens` 32,000 with streaming (`messages.stream(...).finalMessage()`); no `thinking` field is sent.
- After the summary is edited, the edited text is what every later AI call receives.
- Server tests: `gaps only for subjects not understood` · `three gaps are cut to two` · `an invented number falls back to the owner's words` · `the request never holds the name or phone` · `a visit without a profile is still valid`
- Client specs: `the total grows from 6 to 8 when two gaps arrive` · `unknown goes on and invents nothing` · `an edited summary is kept` · `503 shows the owner's own words`

## Technical Considerations
- Security surface: more of the owner's words leave the server, only with consent
- Data / migration: a new optional field; no stored visit is rewritten

## Backend Impact
- Collections affected: `VISIT`
- New collections: no (the question bank comes in 011)
- Server changes needed: yes, one route and one service

## Out of Scope

The public quick check, lead alerts, transcripts, Word reports, using a Claude login inside the app, the English switch.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-29: the 17 screens approved (`designs ok`), with background 2, "workshop".
- Builder 010: `pnpm run build` -> exit 0; `eslint src/app` -> exit 0; server tests of this change -> 44 pass, 0 fail, 1 Mongo test skipped; client specs of this change (136 before the last edit, then know's 7) -> all pass.
- Builder 010: scope-check `--diff` -> ok; kit-checks -> ok (9 checks); override-check -> ok (0 overrides).
- Builder 010: the two `[ui]` tests are in `e2e/010-know-the-business.spec.ts`, written, not run (no running app). The older e2e tests go through the new start by `toQuestions` in `e2e/open-app.ts`; not run.
- Builder 010: whole suites (`pnpm run lint`, `test`, `test:server`) are left to the gate.
- Builder 010, fix round 1 (9 findings): `pnpm run build` -> exit 0; server tests know 10, profile 3, visits 13 -> 0 fail; client specs: the first run of 7 files had 2 failures in the new tests, the 2 files fixed and rerun -> 17 of 17; the 9 fault scripts, read from standard input with the server import path adjusted (`.run-tester/` is outside the scope) -> 9 times OK. The new backdrop e2e test is written, not run.
- Builder 010, gate fix (kit checks): the new `.mute` and `:not(.c-button--primary)` selectors are replaced by attribute selectors; kit-checks -> exit 0, ok (9 checks); business spec 5 of 5, review spec 10 of 10.
