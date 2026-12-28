# Plan 004 — Client sign-in and saving that survives a lost connection

Status: draft
Depends-on: 001, 002
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

A visit happens once. No answer may be lost because the connection dropped or a reply went missing.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** answers are saved at once, kept without a connection and never silently overwritten.

- [auto] `pnpm run test` exits 0
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0

## Execution Mode
- Parallel: no
- Concurrent plans: none
- Isolated DB: no

## Read-Write Scope

```scope
src/app/core/services/**
src/app/core/services/**/*.spec.ts
src/app/core/guards/**
src/app/core/guards/**/*.spec.ts
src/app/core/interceptors/**
src/app/core/interceptors/**/*.spec.ts
src/app/core/content/he.ts
src/app/app.config.ts
docs/brain/component-families.md
docs/brain/inventory.md
```

The conflict dialog itself is shown by the visit shell in plan 005; this part exposes `conflict()`.

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- The server saved an answer but the reply was lost: the retry succeeds and reports no conflict
- The same visit open in two tabs: the older tab never silently overwrites the newer one

## Reuse Check
- auth — family: none — rung: 4 — why: the tablet needs one place that signs in and holds the access token — uses: none (no styling)
- visit-api — family: none — rung: 4 — why: the only client of the visit routes — uses: none (no styling)
- visit — family: none — rung: 4 — why: answers are kept on the tablet until the server has them — uses: none (no styling)

## Adopt Check
- none — why: browser storage and the framework's own HTTP client are enough

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: The tablet stays signed in without storing a secret it could leak — sign-in service, guard, interceptor — src/app/core/
- [x] T2: Every answer is kept on the tablet until the server has it — visit service, retry, conflicts — src/app/core/services/

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Keeping every answer

**Files:** create `src/app/core/services/auth.service.ts`, `visit-api.service.ts`, `visit.service.ts`, `src/app/core/guards/auth.guard.ts`, `src/app/core/interceptors/auth.interceptor.ts`; modify `src/app/app.config.ts`; specs beside the two services `auth` and `visit`

**Produces**
- `AuthService`: `login(passcode): Promise<'ok' | 'wrong' | 'locked' | 'offline'>`, `restore(): Promise<'signed-in' | 'signed-out' | 'offline'>`, `logout()`, `token()`. The access token lives in memory only.
- The interceptor adds the token, and on a 401 refreshes once and repeats the request.
- `VisitService`: `visit()`, `saveState()`, `conflict()`, `create()`, `open(id)`, `update(change: (v: Visit) => Visit)`, `close()`, `keepMine()`, `takeTheirs()`.

**Behaviour**
- `update` changes the signal and writes the whole visit to `localStorage` under `visit:<id>` with its `baseRevision` and `mutationId` in the same call. Sending waits 400 ms, one request at a time; newer changes go in the next request.
- A network error or a 5xx keeps the copy, shows "נשמר בטאבלט" and retries with the same `mutationId` after 2, 5, 15, then every 30 seconds, and at once on the browser's `online` event.
- The copy stays while the visit is open and is removed by `close()` once everything is sent. `open(id)` prefers a copy with unsent changes; without a connection it uses any copy.
- 409 opens a dialog: "הביקור השתנה במקום אחר" with "להשאיר את מה שכאן" and "לקחת את השני". 404 on an update says the visit was deleted elsewhere and returns to the list.
- The guard lets a visit with a local copy open when `restore()` returns `offline`; a real 401 opens login and keeps the copy.
- Sign out is refused while changes are unsent, with "יש תשובות שעוד לא נשמרו. חכו לחיבור."

- Specs: `a lost reply is retried with the same mutationId` · `three quick answers end in the last one being saved` · `offline answers survive a new service instance` · `409 does not overwrite until a choice is made` · `the copy is removed after close when all is sent, and kept when not` · `a failed refresh without network is offline, not signed-out`
- Implement, commit `feat: keep answers without a connection`

## Backend Impact — None, it uses the routes of plan 001

## Technical Considerations
- Security surface: access token in memory only; visit answers in browser storage while a visit is open
- Data / migration: none

## Out of Scope

Everything the other parts of the visit app own (`plans/001-visit-app.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-28: screens approved (`designs ok`). After the full plan and its seven packages were listed for approval, Dan asked to orchestrate and execute it overnight. The Planner split it into plans 001 to 009 so each part is checked and merged on its own.
- Builder: the specs were run before their code and failed (`ng test --include=.../visit.service.spec.ts` → exit 1). After the code, the four spec files → exit 0, 21 SUCCESS; `pnpm run build` → exit 0; `scripts/scope-check.mjs --diff` → exit 0, `SCOPE: ok`.
- Builder: ESCALATE, scope. `kit-checks.mjs` needs a family heading for each of `auth`, `visit-api`, `visit` in `docs/brain/component-families.md`, which the scope does not list. Offer: `approved: docs/brain/component-families.md, docs/brain/inventory.md`, then add the three headings and run `node scripts/inventory.mjs`.
- Builder (resume, answer 004-1 approved by the advisor): added the `auth`, `visit-api` and `visit` headings; `node scripts/inventory.mjs` → exit 0, inventory written (24 lines).
