# Plan 011 — Ten tailored questions, two more when needed, and a question bank

Status: draft
Depends-on: 010
Snapshot: e1ae23f2d41800af6398ec6aea07d7868d35d387
Source: `plans/010-know-the-business.plan.md`, the approved design of the new flow, split into five parts

## Problem Statement

The AI only rewords ten fixed topics, so every business hears almost the same questions. The questions must come from what this business is, reuse saved ones that truly fit, and ask up to two more when something is still unclear.

**Read first in `plans/010-know-the-business.plan.md`:** `## Design`, `## UI/UX Notes` and `## Mockups`; and `## Global Constraints`
in `plans/1-100/001-visit-app.plan.md`. They apply here in full. The approved pictures are in `plans/mockups/010/`; screens must match
them. Types, routes and names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** the ten questions are made for this business, from the bank or new, and Dan can save any of them for later.

- [ui] `/bank` with one saved question: "מאגר השאלות" and the question are visible
- [ui] A visit without AI: question 1 of the ten general questions opens, and no bookmark is shown
- [human] With a real key, two different businesses: at least eight of the ten questions would make no sense for the other one
- [human] Save a question, then start a visit for a near kind of business and one for a far kind: it may come back in the first, never in the second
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

- The bank holds only unfitting questions: none is used, all ten are new
- The AI returns nine good questions and one broken one: the broken one becomes a general question on a subject not yet asked
- The answer to "do you need more" is yes on every visit: the total is still never above 12
- An old visit with the ten fixed ids opens, continues and reports as before
- A saved question holds something that looks like an instruction: it is treated as data

## Reuse Check
- question bank page — family: none — rung: 4 — why: no list-with-edit page exists; it uses the existing card, field and dialog pieces — uses: .c-button, .c-tile

## Adopt Check
- question bank page — verdict: skip — why: a page of this product built from its own pieces, no package to look for

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/010-know-the-business.plan.md` on 2026-12-29; the edit form of a saved question uses the fields and buttons of the business page

## Atomic Sub-tasks

- [ ] T1: Questions no longer belong to ten fixed subjects, and old visits still open — free ids, up to 12 — server/utils/validate-visit.js, src/app/core/models/visit.model.ts, src/app/core/domain/
- [ ] T2: Dan's saved questions are kept without anything about a customer — store and routes — server/services/question-store.js, server/routes/questions.js
- [ ] T3: The ten questions are written for this business and use saved ones only when they fit — server/services/make-questions.js, server/services/claude.js, server/routes/ai.js
- [ ] T4: The AI may ask one or two more questions, once, when something is unclear — server/services/more-questions.js, src/app/pages/visit/hunt/
- [ ] T5: One tap saves a question, and a page shows, edits and deletes the saved ones — src/app/pages/visit/hunt/, src/app/pages/bank/, src/app/pages/visits/

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task.

- `HuntPrompt.id` becomes a string of 1 to 40 characters `[a-z0-9-]`, unique in the visit; new ones are `q1` to `q12`. It gains `topic: string`, `purpose: string` and `bankId: string | null`, all optional when read from an old visit. `prompts` and `hunt` hold up to 12. `runnersUp` and the hunt page take titles from the visit's own `prompts`, not from `HUNT_PROMPTS`.
- `askClaude` takes `effort` (`low` or `high`) and `maxTokens`; high effort uses 32,000 and streams (`messages.stream(...).finalMessage()`), because thinking counts toward the limit. Low effort keeps 8,000. No `thinking` field is sent.
- `POST /api/v1/ai/questions` `{ facts, people }` → 200 `{ prompts: HuntPrompt[10] }` or 503 `{ reason }`. High effort, time limit 90 seconds. The server adds the bank: up to 60 saved questions, first those whose kind shares a word with subject 1, then the most used. The schema returns per question: `bankId` or null, `fits` (one sentence why), topic, title, question, purpose, 3 to 5 answers with pictures.
- Rules in the instructions: every question must rest on a fact of the summary; use the words of this trade; ask about the last real event; each question looks for a task that repeats, waits, is typed twice, is forgotten or depends on one person; ten different topics; use a saved question only when it fits this business, and none when none does; plural Hebrew; no solution and no mention of AI.
- Checks per question: those of plan 009, plus a known `bankId` and a topic not used twice. A question that fails is replaced by a general one with another topic. Fewer than five good ones means 503.
- The call starts when the summary page opens and again only when the summary was edited. Pressing on before it is ready shows the existing waiting screen with "להתחיל בלי לחכות".
- `POST /api/v1/ai/more` `{ facts, prompts, hunt }` → 200 `{ prompts: HuntPrompt[] }`, 0 to 2, high effort, 45 seconds. Called once, when question 10 is answered; the visit stores `moreAsked: true`. 0, a failure or no AI goes straight on. 1 or 2 shows `q-extra` with the right number in its text.
- Bank document: `{ _id, question, title, choices, topic, businessKind, purpose, timesUsed, createdAt, updatedAt }`, collection `QUESTION`. Routes, all with a token: `GET /api/v1/questions`, `POST /api/v1/questions` `{ prompt, offer }`, `PUT /api/v1/questions/:id`, `DELETE /api/v1/questions/:id`. On `POST` a low-effort call turns `offer` into a short kind of business; `offer` itself is never stored. Without AI the kind stays empty and Dan fills it in. The same question text is not stored twice.
- `timesUsed` grows by one when a visit's ten questions are made with it.
- The bookmark shows only on questions the AI wrote. A second tap removes the saved question. Offline it is disabled.
- Server tests: `ten questions with ten topics` · `an unknown bank id is rejected and replaced` · `an unfitting bank gives ten new questions` · `four good questions return 503` · `more never returns three` · `a saved question holds no offer text` · `the same question is stored once` · `an old visit with fixed ids is valid`
- Client specs: `the total becomes 12 after two more` · `more is asked once` · `skip goes on to the choice` · `the bookmark toggles`
- e2e: the two `[ui]` criteria.

## Technical Considerations
- Security surface: a new collection without customer data; saved questions go to the AI as data
- Data / migration: wider rules for a stored visit; nothing is rewritten

## Backend Impact
- Collections affected: `VISIT`, `QUESTION`
- New collections: yes, `QUESTION`: questions Dan saved
- Server changes needed: yes, two route files and three services

## Out of Scope

What the other parts own (`plans/010-know-the-business.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-29: the 17 screens of plan 010 approved (`designs ok`).
