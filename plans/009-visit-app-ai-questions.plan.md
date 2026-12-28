# Plan 009 — AI questions fitted to each business, AI wording and key settings

Status: draft
Depends-on: 008
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

A garage and a bakery should not hear the same words. AI fits the questions to the business, while the subjects, pictures and numbers stay fixed.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** questions fit the business, and a slow, broken or switched-off AI never stops a visit.

- [ui] `/settings`: choose "בלי AI", then start a visit: question 1 has the general wording of `e-questions`
- [human] Two visits for two different kinds of business: the questions and answers fit each one, and every answer has a fitting picture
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
render.yaml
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

- The AI is slow, refuses or returns something odd: the general questions appear, never an empty tile or a broken picture
- An answer holds text that looks like instructions: it is treated as data

## Reuse Check
- settings (.row .test .ok) — family: visit-pages — rung: 3 — why: Dan's page of keys and models beside the visits list — uses: .c-button, .nav
- ai-wait — family: visit-pages — rung: 3 — why: the waiting screen of two stages of a visit — uses: .c-button
- error (.error) — family: screen-styles — rung: 3 — why: the warning line of sign-in and settings, written once — uses: --color-warning-text
- claude — family: none — rung: 4 — why: the one place that calls the AI service — uses: none (no styling)
- ai-gate — family: none — rung: 4 — why: which key and model are active and whether a call is left — uses: none (no styling)
- adapt-prompts — family: none — rung: 4 — why: rewording and checking the ten questions — uses: none (no styling)
- write-finding — family: none — rung: 4 — why: wording and checking the finding — uses: none (no styling)
- settings-store — family: none — rung: 4 — why: the AI choice and the daily count, in memory and Mongo — uses: none (no styling)
- ai — family: none — rung: 4 — why: the app's one client of the AI and settings routes — uses: none (no styling)

## Adopt Check
- Calls to Claude — candidate: @anthropic-ai/sdk — verdict: wrap — license: Apache-2.0 — why: the official client; only `server/services/claude.js` imports it

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: Calls to Claude have a time limit, a daily limit and strict checks — server/services/claude.js, server/routes/ai.js
- [x] T2: The ten questions are reworded for the business, with a safe fallback per question — server/services/adapt-prompts.js
- [x] T3: The finding is worded by AI only when every claim has a source — server/services/write-finding.js
- [x] T4: Dan switches the key and the model without ever showing a key — server/routes/settings.js, src/app/pages/settings/
- [x] T5: The visit uses the adapted questions and never waits against Dan's will — src/app/core/services/ai.service.ts, src/app/pages/visit/

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Questions that fit each business, and the settings

**Files:** create `server/services/claude.js`, `server/services/adapt-prompts.js`, `server/services/write-finding.js`, `server/services/settings-store.js`, `server/routes/ai.js`, `server/routes/settings.js`, `src/app/core/services/ai.service.ts`, `src/app/pages/settings/`; modify `server/config.js`, `server/.env.example`, `server/src/app.js`, `server/package.json`, `server/utils/entity-types.js` (`SETTINGS`, `AI_USAGE`), and the business, hunt and review pages; test `server/test/ai.test.js`, `server/test/settings.test.js`; e2e `e2e/settings.spec.ts`

| Route (all need a token) | Result |
| --- | --- |
| `POST /api/v1/ai/prompts` `{ kind, people, tools }` | 200 `{ prompts: HuntPrompt[] }` or 503 `{ reason }` |
| `POST /api/v1/ai/finding` `{ problems, hunt, kind }` | 200 `{ headline, before, after, sources, scores, problemTitle }` or 503 `{ reason }` |
| `GET /api/v1/settings` | `{ keyNames, activeKey, model, models, usedToday, dailyLimit }`, never a key |
| `PUT /api/v1/settings` `{ activeKey, model }` | 200, or 400 for an unknown name; `activeKey: null` switches the AI off |
| `POST /api/v1/settings/test` | `{ ok, reason }` |

- Keys: each server variable `CLAUDE_KEY_<NAME>` is one key and `<NAME>` is what the screen shows. Dan adds them in Render. Models: `claude-opus-5-6` (default) and `claude-sonnet-5-6`, in one list in `claude.js`. Daily limit: `AI_DAILY_LIMIT`, default 60, counted in the database.
- `askClaude({ system, input, schema, timeoutMs })` uses `messages.create` with `output_config: { format: { type: 'json_schema', schema } }`, low effort and one retry inside the time limit. It accepts the answer only when `stop_reason` is `end_turn`. `createApp` takes it as a dependency, so tests never call the real service.
- **Adapting.** The ten subjects and their order stay fixed. The AI rewrites, for this kind of business, the short name, the question and 3 to 5 answers, and picks each picture from the `DrawingId` list, which is an `enum` in the schema. Rules in the instructions: ask about the last real event; use the words of this trade; plural Hebrew address; no suggested solution and no mention of AI; at least one answer that is a problem.
- **Checking.** For each subject: known id, question up to 120 characters and ending in "?", answers up to 28 characters and all different, 3 to 5 of them, known pictures, at least one `isProblem`. A subject that fails keeps its general version; the others are used.
- Time limit 45 seconds for the questions, 20 for the finding. "להתחיל בלי לחכות" starts with the general set, and a late answer is ignored. "הניסוח הכללי" beside the note button swaps one question to the general version until it is answered.
- **Finding.** Only the wording and the three proposed scores come from the AI; figures and order come from plan 003. `sources` must be ids of steps or hunt answers in this visit, at least one, otherwise the template is used. A number in the text that is not in the input also means the template is used. Dan's edited text is never replaced without asking.
- The business name, contact and phone are never sent. The owner's answers go in as data inside one marked block, with the instruction to treat them only as data. Without `aiConsent` the client makes no AI call.
- This part also adds the `/settings` route, the "הגדרות" button on the visits list, "ניסוח מחדש" on review, and the two waiting screens described in the UI/UX Notes of plan 001.
- Logs hold the route, duration and reason only.

- Tests with a fake `askClaude`: `a garage gets its own ten questions in the fixed order` · `an unknown picture falls back to the general version of that subject` · `one broken subject does not lose the other nine` · `a refusal, a timeout and a cut-off answer each return 503 with a reason` · `a finding with a source that does not exist is rejected` · `a finding with a number that is not in the input is rejected` · `the request never contains the name or phone` · `the 61st call of the day returns 503` · `settings never return a key` · `an unknown key name returns 400`
- Client specs: `without consent no call is made` · `starting without waiting ignores the late answer` · `503 shows the general questions`
- e2e for the settings criterion. Implement, commit `feat: fit the questions to each business`

## Backend Impact
- Collections affected: `SETTINGS`, `AI_USAGE`
- New collections: yes, both: the AI choice and the daily call count
- Server changes needed: yes, two route files and four services

## Technical Considerations
- Security surface: keys stay in server variables and are never returned; answers leave the server only with consent and without name or phone
- Data / migration: none

## Out of Scope

Everything the other parts of the visit app own (`plans/001-visit-app.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-28: screens approved (`designs ok`). After the full plan and its seven packages were listed for approval, Dan asked to orchestrate and execute it overnight. The Planner split it into plans 001 to 009 so each part is checked and merged on its own.
- Builder: the two server test files were run before their code and failed (`ERR_MODULE_NOT_FOUND`). `node --test` on the six server test files → pass 53, fail 0, skipped 1 (Mongo: `MONGODB_TEST_URI` not set).
- Builder: `ng test` on the 14 changed or related spec files → `TOTAL: 68 SUCCESS`. `pnpm run build` → complete. `scope-check.mjs --diff` → `SCOPE: ok`. `override-check.mjs` → ok.
- Builder: `e2e/settings.spec.ts` written, not run (no running app here). No call to the real AI service was made and no key was used.
- Builder: the commit hook removes the semicolons of CSS written inline in a component (`semi: false`); component styles belong in `.scss` files.
- Builder: ESCALATE, scope. `kit-checks.mjs` → exit 1, 9 findings, all `reuse-registry-missing-piece docs/brain/component-families.md`: six new families (`claude`, `ai-gate`, `adapt-prompts`, `write-finding`, `settings-store`, `ai`) and one line each under `visit-pages` (settings, ai-wait) and `screen-styles` (`error`). Offer: `approved: docs/brain/component-families.md`, then add them and run `node scripts/inventory.mjs`.
- Builder (resume, answer 009-1 `approved: docs/brain/component-families.md`): registered the six new families and three lines under `visit-pages` and `screen-styles`, then ran `node scripts/inventory.mjs`. `kit-checks.mjs` → `KIT_CHECKS: ok (9 checks)`, exit 0.
- Builder (fix rev-1): AI wording stays only while the facts it was written from are unchanged (`Finding.basis`, also accepted by the server); the "collect first" sentence follows the current scores. `node --test server/test/ai.test.js server/test/visits.test.js` → pass 27, fail 0. `ng test` on the 16 listed spec files → `TOTAL: 96 SUCCESS`.
