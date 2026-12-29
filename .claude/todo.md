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
- [ ] T4: The two screen checks are written as short browser tests — e2e/start.spec.ts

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

### Plan 010 — Know the business first, then ask tailored questions that end

- [ ] T1: The visit remembers six facts about the business and old visits still open — model, checks — server/utils/validate-visit.js, src/app/core/models/visit.model.ts
- [ ] T2: The AI says what is missing and sums the business up only from real answers — server/services/know-business.js, server/routes/ai.js
- [ ] T3: The owner sees who keeps the answers before the first question — src/app/pages/visit/business/
- [ ] T4: Six guided screens and a summary the owner can correct — src/app/pages/visit/know/
- [ ] T5: Every page has the quiet work background, and print stays white — src/app/shared/backdrop/, src/styles.scss, src/app/app.html

### Plan 011 — Ten tailored questions, two more when needed, and a question bank

- [ ] T1: Questions no longer belong to ten fixed subjects, and old visits still open — free ids, up to 12 — server/utils/validate-visit.js, src/app/core/models/visit.model.ts, src/app/core/domain/
- [ ] T2: Dan's saved questions are kept without anything about a customer — store and routes — server/services/question-store.js, server/routes/questions.js
- [ ] T3: The ten questions are written for this business and use saved ones only when they fit — server/services/make-questions.js, server/services/claude.js, server/routes/ai.js
- [ ] T4: The AI may ask one or two more questions, once, when something is unclear — server/services/more-questions.js, src/app/pages/visit/hunt/
- [ ] T5: One tap saves a question, and a page shows, edits and deletes the saved ones — src/app/pages/visit/hunt/, src/app/pages/bank/, src/app/pages/visits/

### Plan 012 — True progress, stop at any time, and a deep check in six screens

- [ ] T1: One tested rule says where the visit is and how much is left — src/app/core/domain/progress.ts, src/app/shared/visit-header/
- [ ] T2: The deep check is six screens, forward and back — src/app/core/domain/dig-flow.ts, src/app/pages/visit/dig/
- [ ] T3: A case told freely becomes steps the owner can correct — server/services/split-steps.js, server/routes/ai.js
- [ ] T4: Two questions are written for this one problem — server/services/probe-problem.js
- [ ] T5: The visit can stop at any time with a preliminary finding and go on later — src/app/pages/visit/finding/, src/app/core/domain/early-finding.ts

### Plan 013 — What to build for each task, a ninety day plan, and careful numbers

- [ ] T1: Figures always round down and the starting shares are more careful — src/app/core/domain/format.ts, src/app/core/domain/shares.ts
- [ ] T2: Each task gets the simplest kind of solution that works — src/app/core/domain/solution.ts, src/app/pages/visit/tasks/
- [ ] T3: One line says whether the owner can begin, and what is missing — src/app/core/domain/readiness.ts, src/app/pages/visit/finding/
- [ ] T4: The report holds a plan for ninety days without dates — src/app/core/domain/roadmap.ts, src/app/pages/report/
- [ ] T5: The finding describes today's problem in a real sentence, and the hand-off is complete — server/services/write-finding.js, src/app/core/domain/finding.ts, src/app/core/domain/hand-off.ts

### Plan 014 — Help on every screen and a short first-time guide

- [ ] T1: One help button opens a short text and works by touch and keyboard — src/app/shared/help/
- [ ] T2: Every screen and figure has its explanation, checked so that none is missing — src/app/core/content/help.ts, src/app/pages/
- [ ] T3: A short guide appears once in each part and can be opened again — src/app/shared/guide/
