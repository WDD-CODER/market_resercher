# Active Tasks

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

### Plan 015 — A conversation that grows from the answers and finds what the owner missed

- [ ] T1: The owner tells about the business once, and the first questions come from it — src/app/pages/visit/talk/
- [ ] T2: Ten questions come in rounds that build on each other, with a thought to confirm between them — src/app/pages/visit/talk/, src/app/core/domain/interview.ts
- [ ] T3: The result shows what was found, why, what it costs and something to use today — src/app/pages/visit/result/
- [ ] T4: A visit with AI uses the conversation, and every other visit stays as it is — src/app/pages/visit/visit.component.ts, src/app/pages/visits/
- [ ] T5: The button in a help window can be read, and the engine and how it was measured are written down — src/app/shared/help/, docs/project/interview-engine.md
