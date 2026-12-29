# Plan 001 — Visit app: guided business audit with a live process map

Status: draft
Depends-on: none
Snapshot: c41ebf29cefc5d42ce25cdea5c5b9dff6c776c22
Source: `Master plan first AI client.md` (Dan, Dec 27) plus the conversation of Dec 28. Dan approved the design on Dec 28 and chose look E.

## Problem Statement

Dan needs one tool to open on his tablet beside a business owner. It must find what is really worth fixing in
that business and let the owner see it in the room. The full reasoning is in `## Design` at the end of this file;
where a task and the design disagree, the task wins.

The nine plans under `## Parts` together deliver the complete Hebrew visit; this one builds the server only. AI adapts the questions to each business and words the finding; without
AI the visit still works with general questions and fixed wording. The English switch comes later.

## Parts

The visit app is built in nine plans. This one holds the design, the shared rules and the approved pictures for all of
them, and builds the server.

- 001: sign-in and visit storage on the server
- 002: Look, Hebrew text, drawings and shared interface pieces
- 003: Estimates, ranking and sorting of tasks as tested rules
- 004: Client sign-in and saving that survives a lost connection
- 005: Start a visit: list, business details, hunt questions and choice
- 006: Deep check of one real case with the live process drawing
- 007: Finding for the customer, sorted task list and printable report
- 008: Opening the app without a connection, and hosting setup
- 009: AI questions fitted to each business, AI wording and key settings

## Goals & Success Criteria

**Primary:** the server signs Dan in and stores visits without losing or overwriting an answer.

- [auto] `pnpm run test:server` exits 0
- [auto] `pnpm run lint` exits 0
- [auto] `pnpm run build` exits 0
- [human] After all nine parts: a full rehearsal visit on the Samsung tablet, with Hebrew dictation, takes 35 minutes or less and does not feel like a form

## Execution Mode
- Parallel: yes
- Concurrent plans: 002
- Isolated DB: no

## Read-Write Scope

```scope
server/**
server/test/**
docs/agent/standards-backend.md
docs/brain/component-families.md
docs/brain/inventory.md
```

## Read Scope

Entire repo.

## Escalation Protocol

A file outside the scope: STOP, name the file, the change and why, offer `approved: <path>`, then append it to the scope.

## Architecture Impact

- INV-none: preserves — `docs/brain/invariants.md` holds only its template, no project invariant exists yet

## Requirements of the whole app

Met by the nine parts together. Plan 001 itself is checked only against its own success criteria and sub-tasks.
- [ ] One passcode; a signed-in tablet stays signed in for 30 days of use
- [ ] The five stages of the design, in Hebrew, matching the approved mock-ups
- [ ] Every answer saved at once; an open visit survives a lost connection and a reload
- [ ] All figures and the ranking calculated by the functions in plan 003
- [ ] Questions and answers adapted to each business, always with pictures from the fixed set
- [ ] Every task checked is sorted: possible now, prepare first, stays with people
- [ ] Without AI: the general questions, a finding and a printable report

## Global Constraints

- Signals only, `inject()`, `input()`/`output()`/`model()`, OnPush, no `any`, single quotes and no semicolons in `.ts`, double quotes in `.html`
- Logical CSS properties only; `.c-*` classes only in `src/styles.scss`; colours, radii and shadows only through tokens
- Touch targets at least 44 px; works at 1280x800 and 800x1280; no sideways scroll at 375 px
- All interface text comes from `src/app/core/content/he.ts` through the `t` pipe
- Customer screens say "problem" and "solution"; AI is named only in the consent line and once in the report
- Never log a phone number, a name or an answer. Secrets only in `server/.env`, which the agent never reads

## Review Focus

Each line has its test in the plan named.

1. The server saved an answer but the reply was lost: the retry must succeed, not report a conflict (plans 001 and 004)
2. The owner does not know a number: hours, money and ranking still work and never show `NaN` or 0 as a fact (plan 003)
3. A stranger keeps guessing the passcode: a tablet already signed in keeps working (plan 001)
4. The same visit open in two tabs: the older tab never silently overwrites the newer one (plans 001 and 004)
5. The AI is slow, refuses or returns something odd in front of the customer: the general questions appear, never an empty tile or a broken picture (plan 009)
6. Eight steps with long Hebrew names: the path scrolls inside its own band, the page does not (plan 002)

## Reuse Check
- session-store — family: none — rung: 4 — why: signed-in devices need their own storage and no server piece existed — uses: none (no styling)
- visit-store — family: none — rung: 4 — why: the saving rules for visits, in memory and Mongo — uses: none (no styling)
- entity-types — family: none — rung: 4 — why: the one list of collection names the backend standard asks for — uses: none (no styling)
- passcode — family: none — rung: 4 — why: shared by the server settings, sign-in and the hash command — uses: none (no styling)
- validate-visit — family: none — rung: 4 — why: every visit write is checked against one shape — uses: none (no styling)

## Adopt Check
- Database driver — candidate: mongodb — considered: mongoose — verdict: adopt — license: Apache-2.0 — why: one collection of whole documents needs no model layer
- Signed access tokens — candidate: jose — considered: jsonwebtoken — verdict: adopt — license: MIT — why: jsonwebtoken had no release in 12 months
- Security headers — candidate: helmet — verdict: adopt — license: MIT — why: required by the security standard, no peers
- Login rate limit — candidate: express-rate-limit — verdict: adopt — license: MIT — why: required by the security standard

## Defaults

## UI/UX Notes

- The mock-ups are the look: Rubik, white background, ink `#1c2333`, soft tile `#f4f5f8`, sky band `#eef6ff`, done `#18b877`, wait `#ff5d4d`, warning text `#d23a2a`. Copy drawings from the mock-ups into the drawings component.
- Screens without their own mock-up reuse these pieces: the other dig questions use the `e-dig-step` layout; the calculation opens as a dialog holding the table from `e-report`.
- Pictures belong to answers, never to questions. There is one fixed set of 30, shown in `e-adapt`, each named by meaning. Questions may change freely; an answer with no good match gets the "כל דבר אחר" picture.
- While the AI works, the screen shows the hourglass, "מכינים שאלות לעסק שלכם" and the button "להתחיל בלי לחכות". Before review it shows "מכינים את הממצא" and "להמשיך בלי לחכות".
- "ניסוח מחדש" on the review screen is hidden when the AI is off or the visit has no consent.
- "ביקור חדש" is disabled offline with the line "צריך חיבור כדי לפתוח ביקור חדש".
- Back keeps the answer. A question can be left empty except the business description and a step's text.

## Mockups
- e-login — page: login — new — file: plans/mockups/001/e-login.html — covers: src/styles.scss, src/index.html, src/app/app.html, src/app/app.scss, src/app/pages/login/** — does: the button signs in and opens the visits list
- e-visits — page: visits list — new — file: plans/mockups/001/e-visits.html — covers: src/app/pages/visits/**, src/app/shared/** — does: new visit opens the business page; continue opens the last stage; open report opens the report; delete asks first; settings opens the AI settings; sign out returns to login
- e-business — page: business — new — file: plans/mockups/001/e-business.html — covers: src/app/pages/visit/business/** — does: a tile switches a channel on or off; the box records agreement; start opens the first question; back opens the list
- e-questions — page: the ten questions, text only — new — file: plans/mockups/001/e-questions.html — covers: src/app/core/content/** — does: nothing is clickable, it shows the wording
- e-hunt — page: hunt — new — file: plans/mockups/001/e-hunt.html — covers: src/app/pages/visit/hunt/** — does: a tile picks one answer; minus and plus change the count; a face sets how much it bothers; add note opens a text field; not a problem skips ahead; next and back move between questions; found cards are not clickable
- e-choose — page: choose problems — new — file: plans/mockups/001/e-choose.html — covers: src/app/pages/visit/choose/** — does: a card switches on or off, up to three; the button starts the deep check
- e-dig-step — page: dig, what happened — new — file: plans/mockups/001/e-dig-step.html — covers: src/app/pages/visit/dig/** — does: the field takes typing or dictation; a tile sets the kind of work; that was the end moves to the closing questions; path items are not clickable
- e-dig-wait — page: dig, waiting time — new — file: plans/mockups/001/e-dig-wait.html — covers: src/app/pages/visit/dig/** — does: a tile sets the wait; yes or no sets whether the customer waited; other time opens a number with hours or days
- e-review — page: review, for Dan only — new — file: plans/mockups/001/e-review.html — covers: src/app/pages/visit/review/** — does: fields are editable; a score changes the order at once; show opens the customer view
- e-finding — page: finding, for the customer — new — file: plans/mockups/001/e-finding.html — covers: src/app/pages/visit/finding/** — does: how we calculated opens the table; the date button opens a date and time picker; all tasks opens the sorted list
- e-report — page: report — new — file: plans/mockups/001/e-report.html — covers: src/app/pages/report/** — does: save as PDF opens the browser print window; copy puts the hand-off text on the clipboard; back returns to the finding
- e-adapt — page: adapted questions and the fixed set of pictures — new — file: plans/mockups/001/e-adapt.html — covers: src/app/shared/drawing/** — does: nothing is clickable, it shows how one question changes by business while the pictures stay the same
- e-sorted — page: sorted tasks — new — file: plans/mockups/001/e-sorted.html — covers: src/app/pages/visit/tasks/** — does: back returns to the finding; to the report opens the report; cards are not clickable
- e-settings — page: AI settings — new — file: plans/mockups/001/e-settings.html — covers: src/app/pages/settings/** — does: a row switches the active key or the model at once; test makes one small call and shows the result; back opens the visits list

Mockups-approved: Human 2026-12-28 — a463bf3413260995

## Atomic Sub-tasks

- [x] T1: Only Dan can open the app, and his tablet stays signed in — passcode, tokens, lockout — server/
- [x] T2: Visits are stored safely, even when a reply gets lost on the way — store and API — server/

Write the named tests first and see them fail. The `Visit` type is described in `plans/002-visit-app-look.plan.md`.

## Build details

### Sign-in

**Files:** create `server/config.js`, `server/routes/auth.js`, `server/middleware/require-auth.js`, `server/services/session-store.js`, `server/utils/passcode.js`, `server/scripts/hash-passcode.js`, `server/.env.example`; modify `server/src/app.js`, `server/src/index.js`, `server/package.json`; test `server/test/auth.test.js`

**Produces**
- `createApp({ config, visits, sessions, now } = {})`; without arguments it uses in-memory stores, so `health.test.js` still passes
- `readConfig(env)` → `{ port, mongoUri, sessionSecret, passcodeHash, appOrigins, isProduction }`; in production it throws naming each missing variable: `MONGODB_URI`, `SESSION_SECRET`, `PASSCODE_HASH`
- `hashPasscode(text)` and `verifyPasscode(text, hash)` with `node:crypto` scrypt, a random salt and `timingSafeEqual`
- `requireAuth(config)` → Express middleware; 401 `{ error: 'unauthorized' }`

| Route | Access | Result |
| --- | --- | --- |
| `POST /api/v1/auth/login` `{ passcode }` | public, 10 tries per 15 minutes per address | 200 `{ accessToken }` and the refresh cookie; 401 `wrong_passcode`; 429 `locked` |
| `POST /api/v1/auth/refresh` | refresh cookie | 200 `{ accessToken }`, extends the session; 401 |
| `POST /api/v1/auth/logout` | refresh cookie | 204, session removed |

- Access token: `jose` HS256, 15 minutes. Refresh token: 32 random bytes, stored only as a SHA-256 hash, 30 days from last use, cookie `HttpOnly; SameSite=Strict; Path=/api/v1/auth`, `Secure` in production. It is not rotated, so a lost reply cannot sign the tablet out.
- Five wrong passcodes in a row lock login for 15 minutes. Refresh is not affected.
- Outside production, a missing `SESSION_SECRET` becomes a random one per start, and a missing `PASSCODE_HASH` means the passcode is `246810`; one start line says so. Production never accepts either.
- `helmet`, a 256 kB JSON limit, `trust proxy` 1, and a final error handler returning `{ error: 'server_error' }`. Outside production, allow the origins in `APP_ORIGINS` (default `http://localhost:4200` to `4209`) with credentials.
- `pnpm --dir server hash-passcode` asks for the passcode and prints the hash. Dan runs it himself.

- Tests: `login with the right passcode returns a token and an HttpOnly cookie` · `wrong passcode returns 401` · `sixth attempt after five wrong ones returns 429 even with the right passcode` · `an existing session refreshes while login is locked` · `login opens again after 15 minutes` (injected `now`) · `refresh after logout returns 401` · `a session unused for 30 days returns 401` · `production config without SESSION_SECRET throws and names it` · `production never accepts the development passcode`
- Implement, run `pnpm run test:server`, commit `feat: add passcode sign-in`

### Visit storage

**Files:** create `server/services/visit-store.js`, `server/routes/visits.js`, `server/utils/validate-visit.js`, `server/utils/entity-types.js`; modify `server/src/app.js`, `server/src/index.js`, `docs/agent/standards-backend.md` (registry and route tables); test `server/test/visits.test.js`

**Consumes:** `requireAuth`. **Produces**
- `createMemoryVisitStore()` and `createMongoVisitStore(db)`, both with `list()`, `get(id)`, `save({ visit, baseRevision, mutationId })`, `remove(id)`
- `save` returns `{ status: 'saved', revision, updatedAt }`, `{ status: 'conflict', current }` or `{ status: 'missing' }`
- `ENTITY_TYPES = { VISIT: 'VISIT', AUTH_SESSION: 'AUTH_SESSION' }`, used as collection names
- `validateVisit(value)` → `string[]` of error paths: known fields only, UUID ids, texts up to 2,000 characters, up to 10 hunt answers and 10 prompts, 3 problems, 20 steps each, numbers finite and at least 0

| Route (all need a token) | Result |
| --- | --- |
| `GET /api/v1/visits` | `{ id, businessName, businessKind, stage, updatedAt }[]`, newest first |
| `GET /api/v1/visits/:id` | the visit, or 404 |
| `PUT /api/v1/visits/:id` `{ visit, baseRevision, mutationId }` | 200 `{ revision, updatedAt }`, 400 `{ errors }`, 404, or 409 `{ current }` |
| `DELETE /api/v1/visits/:id` | 204, also when already gone |

- `baseRevision` 0 creates. Otherwise update atomically with a filter on `_id` and `revision`. When nothing matches, read the stored visit: the same `lastMutationId` means the earlier attempt was saved, so return its revision. A duplicate key (code 11000) on create is handled the same way.
- Without `MONGODB_URI` outside production, use the memory store and print one line saying visits are not kept.

- Tests, run for the memory store, and for Mongo when `MONGODB_TEST_URI` is set: `create, read, list, delete` · `the same mutation sent twice returns the same revision` · `an older baseRevision returns 409 with the current visit` · `updating a deleted visit returns 404` · `an unknown field returns 400` · `no token returns 401 on every route`
- Implement, run `pnpm run test:server`, commit `feat: store visits`

## Technical Considerations
- Dependencies: the four packages in the Adopt Check; nothing else
- Backend / API: the routes listed above
- Auth and validation: one passcode; every visit route needs a token; `validateVisit` checks every write
- Security surface: a public login page, an HttpOnly refresh cookie, customer notes in the database and, during a visit, in the tablet's browser storage
- Data / migration: none, the database is new

## Backend Impact
- Collections affected: `VISIT`, `AUTH_SESSION`
- New collections: yes, both: visits and signed-in devices
- Server changes needed: yes

## Out of Scope

The English switch, the public quick check, the shared
question library, proposals, file upload, voice recording, several users.

## Critical Questions
- none

## Execution Notes

- Human 2026-12-28: screens approved (`designs ok`). After the full plan and its seven packages were listed for approval, Dan asked to orchestrate and execute it overnight. The Planner split it into plans 001 to 009 so each part is checked and merged on its own.
- Builder: both test files were run before their code and failed. `node --test server/test/visits.test.js server/test/auth.test.js server/test/health.test.js` → exit 0, pass 30, fail 0.
- Builder: a start of `server/src/index.js` without settings printed the two development lines and `GET /api/v1/health` → 200; `pnpm install --frozen-lockfile` in `server/` → done; `pnpm audit --prod` in `server/` → no known vulnerabilities.
- Builder: `mongodb` is held at `^7` (8.0.0 needs Node 22.24, `server/package.json` allows 22.9). The Mongo stores have not run against a database: `MONGODB_TEST_URI` was not set.
- Builder: ESCALATE, scope. `kit-checks.mjs` → exit 1: each of `session-store`, `visit-store`, `entity-types`, `passcode`, `validate-visit` (rung 4 in `## Reuse Check`) needs a new family heading in `docs/brain/component-families.md`, which the scope does not list. Offer: `approved: docs/brain/component-families.md, docs/brain/inventory.md`.
- Builder (resume): question 001-1 answered `approved` by the advisor. Added the five family headings and ran `node scripts/inventory.mjs`. `kit-checks.mjs` → exit 0, `KIT_CHECKS: ok (9 checks)`.

## Design (approved by Dan on 2026-12-28)

"Dan decided" marks Dan's own choices.

### Intent and why

Dan is starting as a solution architect for small businesses and needs a first client. He sits beside a
business owner, opens this app on his tablet and goes through a guided conversation. In about 30 minutes
the owner sees their own process drawn on screen and gets one specific finding: what to fix first, and why.

- The value has to be felt in the room, on the owner's real work. Generic advice ("create posts") is a failure.
- The app is itself proof that Dan can build. Professional and simple is enough; it need not be spectacular.

### Goals

1. Find problems the owner would not have listed when asked "what do you want to automate?".
2. End each visit with one first fix and up to two runners-up, ranked by value and feasibility.
3. Show the process map growing while the owner talks.
4. Leave Dan with a report he can send the same day.

### Not in version 1

- Public self-service quick check, lead alerts, spam protection, client login. The public version comes later (Dan decided).
- The shared question library with reviewed/unreviewed status. AI suggestions are stored on the visit, so a
  library can be built from real visits later. This postpones a part of the master plan.
- Pilot proposal generator, voice recording, file upload, building a working sample inside the app.

### Must not happen

- It feels like a form the owner has to fill in.
- A figure appears that Dan cannot explain on the spot.
- Answers are lost because the connection dropped.
- The AI is wrong or slow in front of the customer and the visit stops.

### Constraints

- Angular, Node/Express, MongoDB, hosted on Render (Dan decided). Follow `AGENTS.md` and `docs/agent/`.
- Samsung tablet, Chrome, Google keyboard (Dan's device), landscape first; portrait must remain usable. Touch targets at least 44 px.
- Hebrew right-to-left first, with an English switch. All interface text lives in translation files.
- Customer-facing wording says "problem" and "solution"; AI is named once, as the method (Dan decided).
- One user, Dan. No sign-up.

### Approaches considered

| Approach | Trade-off |
| --- | --- |
| **1. Guided questions with a live map (Dan picked)** | The owner sees their process appear, which shows value and building skill; needs the most design work |
| 2. Guided questions only | Fastest to build and to open to the public; feels like a survey until the end |
| 3. Free conversation, organised by AI afterwards | Most natural; results vary between visits and are hard to reuse for self-service |

Dan also picked a specific finding as the outcome, over an on-the-spot working sample or a figure alone.

### What the research supports

- Ask about the last real case, not a typical week ([practitioner question set](https://companylayer.ai/blog/strategy/diagnostic-interview-questions-hidden-work), untested, but based on the established critical incident technique).
- Keep a fixed question order. In a [399-person study](https://arxiv.org/html/2309.10187v3) with an older model, AI follow-ups gave no richer answers than fixed ones, and some were leading or generic.
- Treat all hours as estimates; people's recall of their own time is unreliable.

### The visit

#### 0. Visits list
All visits with business name, date and stage. Actions: new, continue, open report, delete (asks first).

#### 1. Business (about 3 minutes)
Business name, contact name and phone (optional), what they do in free text, number of people, where work
happens (WhatsApp, phone, email, paper, Excel, a named system), average sale, and the cost of one work hour.
Average sale and hourly cost can be skipped. One line tells the owner that answers are saved and analysed
with an AI service, and Dan ticks that they agreed. Without the tick the visit runs with the AI off.

#### 2. Hunt (about 8 minutes)
One prompt per screen. Each has tap answers, a free-text field and "Not a problem here". Unless that is
tapped, it asks "How many times last month?" and "How much does it bother you?" (1 to 3).

| # | Looks for | Prompt in English; the Hebrew is in `plans/mockups/001/e-questions.html` |
| --- | --- | --- |
| 1 | Slow replies | Think of the last new customer who contacted you. How long until they got an answer? |
| 2 | Lost follow-up | The last quote that went quiet: did anyone go back to the customer? |
| 3 | Repeat questions | What did customers ask this week that you have answered a hundred times? |
| 4 | Double typing | What did you write down in one place and then type again in another? |
| 5 | Waiting | What is stuck right now, and who is it waiting for? |
| 6 | Only in your head | If you were away for a week, what would people call you about? |
| 7 | Rework | What came back to you last month after you thought it was finished? |
| 8 | Forgotten money | Which customer still owes you money, and who reminds them? |
| 9 | No-shows | When did someone last cancel or not turn up, and what did it cost? |
| 10 | Evening work | What did you last do for the business after closing time? |

After stage 1 the AI rewrites these ten subjects for this kind of business, with its own answers (Dan decided, Dec 28).
The subjects and their order stay fixed; the pictures come from one fixed set. Without AI the general wording is used.

Then Dan and the owner choose 1 to 3 problems to dig into. The app preselects by times per month × bother.

#### 3. Dig (about 7 minutes per problem)
Everything concerns the last real case. The map updates after every answer.

1. What was the last one, and what started it?
2. What happened next? Repeated for each step: what was done, who did it, which tool, active minutes, waiting time, and whether a customer is waiting meanwhile.
3. What did you have to look for or ask someone? (attached to a step)
4. What was typed twice? (attached to a step)
5. What did you have to decide yourself, and how did you decide? (attached to a step)
6. What do you do when the normal way does not work? How many times last month?
7. Did you lose a customer or money over this last month? How many times?
8. How many cases like this in a month?

Dan taps a kind for each step: retyping, looking up, standard message, chasing or reminding, scheduling,
deciding, talking or physical work. The kind drives the estimate.

#### 4. Finding (about 5 minutes)
A "Preparing" screen leads to a review screen where Dan can edit the text, scores and order. "Show" opens
the customer view:

- **Headline**, one specific sentence, e.g. "Your quotes wait two days for a supplier price. Fix this first."
- The process map with the problem step marked, and a short before and after. The app marks the longest step
  where a customer waits a day or more; if there is none, the step with the largest expected saving. Dan can tap another.
- Hours and money per month, cautious and expected, with the calculation one tap away and the word "estimate".
- Money at stake, shown separately.
- Up to two runners-up, one line each: first the other problems dug into, then hunt problems by times per
  month × bother, without figures and marked "not checked yet".
- Next step: "Dan will show you a working sample of this", with a field for the agreed date.

#### 5. Report
A print-ready page (saved as PDF through the browser) in the visit's language, with the finding, map,
calculation, runners-up and next step. A second button copies a plain-text hand-off for the agent-builder
skill: the process, inputs, outputs, tools, decisions, exceptions and privacy notes.

### The screen

Dan chose look E, friendly pictures: one question per screen, large picture answers, and the owner's process drawn
as objects in a band below, with a big hourglass for the wait. White background, Rubik, no robot imagery or
gradients. During the hunt the band collects the problems found. Hebrew runs right to left. Dictation uses the
Google keyboard's microphone and is tested on Dan's tablet early. Colours and fonts are defined in one place so the
later site can share them. The approved pictures are listed in `## Mockups`.

### The numbers

Calculated in code, never by the AI.

- **Hours per month** = active minutes per case × cases per month ÷ 60. Waiting is shown as delay, never as hours.
- **Hours that can be saved** = the sum over steps of step hours × the share for its kind.
- **Money saved** = hours that can be saved × hourly cost. Without an hourly cost, only hours are shown.
- **Money at stake** = losses per month × average sale. Never added to the saving and never promised as recovered. Without an average sale, the count is shown instead.

Starting shares are Dan's to correct and live in one settings file:

| Kind of step | Cautious | Expected |
| --- | --- | --- |
| Retyping | 60% | 90% |
| Chasing or reminding | 60% | 90% |
| Standard message | 50% | 80% |
| Scheduling | 50% | 80% |
| Looking up | 40% | 70% |
| Deciding | 0% | 20% |
| Talking or physical work | 0% | 0% |

These are judgment, not measured data.

**Ranking** = value × 2 + ease + information + safety, each scored 1 to 3 (3 is best).

- Value compares expected money saved plus money at stake with the visit's highest problem: from 67% = 3, from 33% = 2, below = 1. If either the hourly cost or the average sale is missing, all are compared by expected hours saved.
- Delay counts too: if a customer waits a day or more at any step, value goes up by 1 (maximum 3). The finding states the delay itself, never an invented money figure for it.
- Ease: how simple the fix is to build. Information: whether what the fix needs already exists somewhere. Safety: how little harm a mistake does.
- The AI proposes ease, information and safety with a reason each; Dan can change them. Without AI they start at 2.
- A problem scoring 1 on information cannot be first. If all do, the best total wins and the finding says what must be collected first.

### What the AI does

1. After stage 1: the ten questions and their answers, worded for this business.
2. Before stage 4: the headline, before and after, the three scores with reasons, and the runner-up lines.

- It uses only the visit's answers, and every claim in the finding points to the answer it came from.
- It returns structured data that the server checks.
- Dan can switch the Claude API key and model whenever he wants (Dan decided). One or more named keys live in the server's
  environment settings; a Settings screen picks the active key and model and has a "Test" button. The app shows key
  names only, never the key itself. Without a working key the visit runs with the AI off.
- Contact name, phone and business name are never sent. Free text may still contain names, so the screen reminds Dan not to type customers' names.
- Answers are treated as data, never as instructions.
- A failure, refusal or timeout never blocks the visit: the general questions are used, and the finding uses a fixed template built from the answers and the calculated ranking. Dan can retry.
- A daily limit on calls protects the budget.

### Saving, privacy and access

- Each answer is saved at once. Offline, answers are kept on the tablet, a small sign shows it, and they are sent when the connection returns; the local copy is then removed.
- Once a visit is open, stages 1 to 3 work without a connection and survive a page reload. The finding falls back to the template. Starting a new visit needs a connection.
- Access is by one passcode, hashed on the server, with rate limits and lockout. A session must not expire during a visit.
- Deleting a visit removes all its data.
- Phone numbers and answers never appear in logs.

### Order of work

No dates (Dan decided, Dec 28). Plans 001 to 009: the full Hebrew visit, with questions that fit
each business, sorted tasks and the Settings screen for key and model. Later: the English switch.
Hosting: always-on Render service and MongoDB Atlas. Dan provides the Render, Atlas and Claude API accounts.
