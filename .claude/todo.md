# Active Tasks

### Plan 001 — Visit app: guided business audit with a live process map

- [ ] T1: Only Dan can open the app, and his tablet stays signed in — passcode, tokens, lockout — server/
- [ ] T2: Visits are stored safely, even when a reply gets lost on the way — store and API — server/

### Plan 002 — Look, Hebrew text, drawings and shared interface pieces

- [ ] T1: Colours, font and direction are set in one place so every screen matches — tokens, Rubik, Hebrew page — src/styles.scss, src/index.html, angular.json
- [ ] T2: All wording and the ten questions live in one checked file — types, texts, translate pipe — src/app/core/
- [ ] T3: One fixed set of 30 pictures serves every question — drawings by meaning — src/app/shared/drawing/
- [ ] T4: Tiles, process path, header, stepper and dialog are ready to reuse — shared components, family entries — src/app/shared/, docs/brain/component-families.md

### Plan 003 — Estimates, ranking and sorting of tasks as tested rules

- [ ] T1: Hours, money and money at stake follow the agreed sums — shares, estimate, formats — src/app/core/domain/
- [ ] T2: Problems are ranked and tasks sorted into three groups with a reason — rank, groups, preselection — src/app/core/domain/
- [ ] T3: A finding and the hand-off text exist without any AI — templates, hand-off — src/app/core/domain/, src/app/core/content/he.ts

### Plan 004 — Client sign-in and saving that survives a lost connection

- [ ] T1: The tablet stays signed in without storing a secret it could leak — sign-in service, guard, interceptor — src/app/core/
- [ ] T2: Every answer is kept on the tablet until the server has it — visit service, retry, conflicts — src/app/core/services/

### Plan 005 — Start a visit: list, business details, hunt questions and choice

- [ ] T1: Dan signs in and sees his visits — login, list, delete with a question first — src/app/pages/login/, src/app/pages/visits/
- [ ] T2: A new visit starts with the business details — visit shell, conflict dialog, business page — src/app/pages/visit/
- [ ] T3: The ten questions collect problems and the owner picks what to check — hunt, choose — src/app/pages/visit/hunt/, src/app/pages/visit/choose/
- [ ] T4: The three screen checks are written as short browser tests — e2e/start.spec.ts

### Plan 006 — Deep check of one real case with the live process drawing

- [ ] T1: The order of the questions is a tested rule, forward and back — src/app/core/domain/dig-flow.ts
- [ ] T2: The owner describes a real case and sees it drawn at once — dig screens — src/app/pages/visit/dig/
- [ ] T3: The two screen checks are written as short browser tests — e2e/dig.spec.ts

### Plan 007 — Finding for the customer, sorted task list and printable report

- [ ] T1: Dan can correct wording, scores and order before the customer looks — src/app/pages/visit/review/
- [ ] T2: The customer sees one clear finding with an honest estimate — src/app/pages/visit/finding/
- [ ] T3: Every task checked is sorted with a reason — src/app/pages/visit/tasks/
- [ ] T4: A clean report can be saved as PDF or copied — src/app/pages/report/
- [ ] T5: The two screen checks are written as short browser tests — e2e/finding.spec.ts

### Plan 008 — Opening the app without a connection, and hosting setup

- [ ] T1: The app files are kept on the tablet so a visit reopens without a connection — ngsw-config.json, angular.json, src/app/app.config.ts
- [ ] T2: One service delivers both the app and its data — server/src/app.js
- [ ] T3: The hosting description and the short setup list are ready for Dan — render.yaml, docs/project/tech-stack.md

### Plan 009 — AI questions fitted to each business, AI wording and key settings

- [ ] T1: Calls to Claude have a time limit, a daily limit and strict checks — server/services/claude.js, server/routes/ai.js
- [ ] T2: The ten questions are reworded for the business, with a safe fallback per question — server/services/adapt-prompts.js
- [ ] T3: The finding is worded by AI only when every claim has a source — server/services/write-finding.js
- [ ] T4: Dan switches the key and the model without ever showing a key — server/routes/settings.js, src/app/pages/settings/
- [ ] T5: The visit uses the adapted questions and never waits against Dan's will — src/app/core/services/ai.service.ts, src/app/pages/visit/
