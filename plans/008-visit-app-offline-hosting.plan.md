# Plan 008 — Opening the app without a connection, and hosting setup

Status: draft
Depends-on: 007
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `plans/001-visit-app.plan.md`, the approved design of the visit app, split into nine parts

## Problem Statement

Dan opens the app at the customer, where the connection may be poor, from one address that is always awake.

**Read first in `plans/001-visit-app.plan.md`:** `## Global Constraints`, `## UI/UX Notes`, `## Mockups` and
`## Design`. They apply here in full. The approved pictures are in `plans/mockups/001/`; screens must match them.
Types, routes and function names come from the earlier parts as merged; use them, never define them again.

## Goals & Success Criteria

**Primary:** the built app is served by one service and reopens an open visit without a connection.

- [auto] `pnpm run test:server` exits 0
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0
- [auto] `pnpm run test` exits 0
- [human] On the tablet: open a visit, switch the connection off, reload: the same question is shown

## Execution Mode
- Parallel: no
- Concurrent plans: none
- Isolated DB: no

## Read-Write Scope

```scope
ngsw-config.json
public/**
render.yaml
angular.json
package.json
pnpm-lock.yaml
src/app/app.config.ts
src/app/pages/visits/**
src/app/pages/visits/**/*.spec.ts
src/index.html
server/**
server/test/**
e2e/**
docs/project/tech-stack.md
docs/brain/inventory.md
```

Nothing is deployed and no account is opened by this plan. Dan does that afterwards.

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Review Focus

- A new version arrives during a visit: the page never reloads by itself
- An unknown API address returns JSON, never the page

## Reuse Check
- none — no new piece people see — uses: none (no styling)

## Adopt Check
- Opening without a connection — candidate: @angular/service-worker — verdict: adopt — license: MIT — why: Angular's own piece, matches the installed version

## Defaults

## Mockups
- none — the screens are the pictures Dan approved in `plans/001-visit-app.plan.md` on 2026-12-28; nothing beyond them

## Atomic Sub-tasks

- [x] T1: The app files are kept on the tablet so a visit reopens without a connection — ngsw-config.json, angular.json, src/app/app.config.ts
- [x] T2: One service delivers both the app and its data — server/src/app.js
- [x] T3: The hosting description and the short setup list are ready for Dan — render.yaml, docs/project/tech-stack.md

## Build details

Write the named tests first and see them fail; the tests named here are requested by this plan. One commit per sub-task or group that belongs together.

### Offline opening and hosting

**Files:** create `ngsw-config.json`, `public/manifest.webmanifest`, `render.yaml`; modify `angular.json` (production `serviceWorker`), `src/app/app.config.ts`, `server/src/app.js`, `docs/project/tech-stack.md`; test `server/test/static.test.js`; e2e `e2e/offline.spec.ts`

- `provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() })`. It caches the app files only; `/api/` is never cached. A new version is applied when the visits list opens, never during a visit.
- In production Express serves `dist/market_resercher/browser`; unknown non-API addresses return `index.html`; unknown API addresses return a JSON 404. `index.html` and `ngsw.json` are sent with `no-cache`.
- `render.yaml`: one Starter web service, build `corepack enable && pnpm install --frozen-lockfile && pnpm --dir server install --frozen-lockfile && pnpm run build`, start `pnpm --dir server start`, health check `/api/v1/health`, the three secrets and `CLAUDE_KEY_MAIN` with `sync: false`.
- Handing off to Dan: create the Atlas database and the Render service, run `pnpm --dir server hash-passcode`, enter the values in Render, open the address on the tablet.

- Tests: `an app address returns the page` · `an unknown API address returns JSON 404`. e2e against the production build: load a visit, go offline, reload, the question is still shown
- Implement, run every check, update the breadcrumbs and `node scripts/inventory.mjs`, commit `feat: open offline and prepare hosting`

## Backend Impact
- Collections affected: none
- New collections: no
- Server changes needed: yes, serving the built app

## Technical Considerations
- Security surface: secrets are named in render.yaml, never written there
- Data / migration: none

## Out of Scope

Everything the other parts of the visit app own (`plans/001-visit-app.plan.md`, `## Parts`), and its Out of Scope list.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-28: screens approved (`designs ok`). After the full plan and its seven packages were listed for approval, Dan asked to orchestrate and execute it overnight. The Planner split it into plans 001 to 009 so each part is checked and merged on its own.
- Builder: `node --test` in server -> exit 0, 33 pass (the three new tests in `server/test/static.test.js` failed before the change)
- Builder: `pnpm run build` -> exit 0; `ngsw.json`, `ngsw-worker.js` and the manifest are in `dist/market_resercher/browser`
- Builder: each spec file printed by `builder-tests.mjs`, one at a time -> all SUCCESS
- Builder: `pnpm exec playwright test e2e/offline.spec.ts` -> 2 passed on the production build: a version shipped during a visit waits for the visits list; with the server closed and the browser offline the question is still shown
- The new version is handled inside the visits page (`SwUpdate.activateUpdate`): no new shared piece
- `@angular/service-worker` added (Adopt Check), `~22.3.4` to match the installed Angular
- `render.yaml`: `--prod=false` on the first install (with `NODE_ENV=production` the build tools would be left out) and `NODE_VERSION` 24
- `inlineCritical` is off in the production build: the server's content security policy blocks the inline handler it relies on, which would leave the app unstyled
- `node scripts/inventory.mjs` -> no change. `src/app/pages/breadcrumbs.md` is outside the scope and left as it is
