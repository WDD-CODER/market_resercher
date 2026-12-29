# Component families — what to reuse before you build

The single list of this project's shared pieces ("families"): for each job, which piece to use, where it lives and when.
Before you create a component, util, pipe, service or class, find its family here, or say in the plan's `## Reuse Check`
why a new one is needed.

Reuse enforced from plan: 1

`node scripts/scope-check.mjs --reuse --plan=<path>` blocks a plan (numbered from the line above, or any plan that has the
section) whose `## Reuse Check` is missing or incomplete. `node scripts/inventory.mjs` writes the short list agents read
(`docs/brain/inventory.md`) from this file and the code.

## Format

One heading per family, then bullet fields:

```
### <family-id> — <title>

- selector: the class or component selector a template uses
- when: the one line that says when to use it
- files: the repo paths that hold it
```

## Families

<!-- Add one `### <family-id> — <title>` block per family below. -->

### session-store — Signed-in devices

- selector: createMemorySessionStore
- when: storing, extending or removing a signed-in device on the server
- files: `server/services/session-store.js`

### visit-store — Visit storage

- selector: createMemoryVisitStore
- when: listing, reading, saving or deleting a visit on the server, in memory or Mongo
- files: `server/services/visit-store.js`

### entity-types — Collection names

- selector: ENTITY_TYPES
- when: naming a database collection on the server
- files: `server/utils/entity-types.js`

### passcode — Passcode hashing

- selector: hashPasscode
- when: hashing or checking the passcode on the server
- files: `server/utils/passcode.js`

### validate-visit — Visit shape check

- selector: validateVisit
- when: checking a visit before the server writes it
- files: `server/utils/validate-visit.js`
### drawing — One picture of the fixed set of 30

- selector: app-drawing
- when: any picture of an answer, step, tool or mood; pick a `DrawingId`, never draw a new picture
- files: src/app/shared/drawing/drawing.component.ts

### answer-tiles — Large picture answers, one chosen

- selector: app-answer-tiles
- when: the user picks one answer from a few, each with a picture
- classes: .c-tile
- files: src/app/shared/answer-tiles/answer-tiles.component.ts

### process-path — The owner's process as a drawn band

- selector: app-process-path
- when: showing the steps of a problem with their waits
- classes: .c-band
- files: src/app/shared/process-path/process-path.component.ts
- also: .pick, a step of the path that can be tapped (review): src/app/shared/process-path/process-path.component.scss

### visit-header — Business name, progress and save state

- selector: app-visit-header
- when: the top of every stage of a visit; it shows the bar of the current part (`progressOf`) and offers to stop
- files: src/app/shared/visit-header/visit-header.component.ts
- also: visit-bar, the bar of the current part and the button that stops: src/app/shared/visit-header/visit-header.component.ts
- also: part-count (.count .track), "N of M" with a bar of the current part: src/app/shared/visit-header/visit-header.component.scss

### number-stepper — Tapping a count without the keyboard

- selector: app-number-stepper
- when: a small whole number from 0, changed by one
- classes: .c-round-button
- files: src/app/shared/number-stepper/number-stepper.component.ts

### confirm-dialog — Yes or no before an action

- selector: app-confirm-dialog
- when: an action that asks first, such as deleting; call `ask(textKey)`, with other button words and lines when needed
- classes: .c-button
- files: src/app/shared/confirm-dialog/confirm-dialog.component.ts
- also: conflict-dialog (app-conflict-dialog) shares its stylesheet, for a choice between two named answers

### translate — All interface text

- selector: the `t` pipe
- when: any text a person reads; add the key to `he.ts`, never write it in a template
- files: src/app/core/pipes/translate.pipe.ts, src/app/core/services/translation.service.ts, src/app/core/content/he.ts

### look — Tokens and pill buttons

- selector: .c-button
- when: any button with words, and every colour, space, radius and shadow (tokens)
- classes: .c-button, .c-button--primary
- also: page-colours (--color-page --color-outline), the page behind white cards and the drawings on it: src/styles.scss
- files: src/styles.scss

### auth — Sign-in and the access token

- selector: AuthService
- when: signing in or out, restoring the session or reading the access token
- files: src/app/core/services/auth.service.ts

### visit-api — Visit routes client

- selector: VisitApiService
- when: calling the server's visit routes; screens go through `visit`, not this client
- files: src/app/core/services/visit-api.service.ts

### visit — The open visit and its saving

- selector: VisitService
- when: creating, opening, changing or closing a visit; answers stay on the tablet until the server has them
- files: src/app/core/services/visit.service.ts, src/app/core/services/visit-copies.ts

### visit-pages — login, visits, visit, business, hunt, choose, dig

- selector: app-visit
- when: signing in, the list of visits and the first half of a visit; a later stage is a new page inside the visit shell
- files: src/app/pages/visit/visit.component.ts, src/app/pages/login/login.component.ts, src/app/pages/visits/visits.component.ts, src/app/pages/visit/business/business.component.ts, src/app/pages/visit/hunt/hunt.component.ts, src/app/pages/visit/choose/choose.component.ts, src/app/pages/visit/dig/dig.component.ts
- also: know (app-know, know-styles: .summary-grid .summary-card .answer .tip .tools .subjects .known), getting to know the business before the questions: src/app/pages/visit/know/know.component.ts
- also: privacy-screen (.privacy .terms), the page before the first question, inside app-business: src/app/pages/visit/business/business.component.ts
- also: review (app-review), Dan's correction of wording, scores and order: src/app/pages/visit/review/review.component.ts
- also: finding (app-finding), the one finding the customer sees: src/app/pages/visit/finding/finding.component.ts
- also: early-finding (app-early-finding), the preliminary finding of a stopped visit: src/app/pages/visit/finding/early-finding.component.ts
- also: tasks (app-tasks), the sorted task list: src/app/pages/visit/tasks/tasks.component.ts
- also: report (app-report), the printable page: src/app/pages/report/report.component.ts
- also: report-stages (.stages .stage), the three stages of the ninety day plan in the report, an empty stage says so: src/app/pages/report/report.component.scss
- also: calculation-table (app-calculation-table), the calculation of the report and the finding's dialog: src/app/pages/report/calculation-table/calculation-table.component.ts
- also: settings (app-settings, .test .ok), Dan's page of keys and models beside the visits list: src/app/pages/settings/settings.component.ts
- also: ai-wait (app-ai-wait), the waiting screen of two stages of a visit: src/app/pages/visit/ai-wait/ai-wait.component.ts
- also: hunt-bookmark (.heading .bookmark .extra), the bookmark beside a question and the screen before the extra ones: src/app/pages/visit/hunt/hunt.component.scss

### screen-styles — screen, progress-dots, field

- selector: .nav
- when: the bottom buttons of a screen, its progress dots and a labelled field, shared by two or more screens
- classes: .nav, .dots, .done, .row, .ask
- files: src/app/shared/screen.scss, src/app/shared/progress-dots.scss, src/app/shared/field.scss
- also: card (article h2), a white card with a quiet heading (finding, preliminary finding): src/app/shared/card.scss
- also: .mute, the quiet word beside the text (finding, report): src/app/shared/screen.scss
- also: tag (.tag), the small label of a kind of solution, coloured by `data-solution` (tasks, finding); add to a component's `styleUrls`: src/app/shared/tag.scss
- also: error (.error), the warning line of sign-in and settings; add to a component's `styleUrls`: src/app/shared/error.scss
- also: .row, one choice of a list across the whole width (settings, privacy): src/app/shared/screen.scss
- also: question-screen (.ask), one question in the middle of a screen (hunt, know): src/app/shared/question.scss
- also: .status, a list that is loading, empty or could not be read (visits, question bank): src/app/shared/screen.scss

### backdrop — The quiet work background

- selector: app-backdrop
- when: already behind every page from the app's root; a page with much text takes the class `quiet` to halve it, and never draws a background of its own over it
- files: src/app/shared/backdrop/backdrop.component.ts

### know-business — Understanding the business

- selector: knowBusiness
- when: summing up what the owner said about the six subjects and asking what is missing, on the server
- files: `server/services/know-business.js`

### claude — Calls to the AI service

- selector: askClaude
- when: calling the AI service on the server, with its time limit and strict answer shape; nothing else imports the client
- files: `server/services/claude.js`

### ai-gate — Active key, model and daily limit

- selector: createAiGate
- when: a server route that calls the AI: which key and model are active and whether a call is left today
- files: `server/services/ai-gate.js`

### make-questions — Questions written for a business

- selector: makeQuestions
- when: writing the ten questions for a business from its summary and the saved ones; `checkQuestion` checks any question the AI or Dan wrote, and `moreQuestions` adds up to two
- files: `server/services/make-questions.js`, `server/services/more-questions.js`

### question-store — Saved questions storage

- selector: createMemoryQuestionStore
- when: listing, saving, editing, deleting or counting the use of a saved question on the server, in memory or Mongo
- files: `server/services/question-store.js`, `server/routes/questions.js`, `server/services/business-kind.js`

### question-bank — question bank page

- selector: app-bank
- when: the page where saved questions are searched, edited and deleted; the app calls the saved-question routes through `QuestionBankService` only
- classes: .c-button
- files: src/app/pages/bank/bank.component.ts, src/app/core/services/question-bank.service.ts
- also: the card of a saved question (.top .filters .tags .topic .kind): src/app/pages/bank/bank.component.scss

### write-finding — AI wording of the finding

- selector: writeFinding
- when: wording the finding by AI and rejecting a claim without a source
- files: `server/services/write-finding.js`

### settings-store — AI choice and daily call count

- selector: createMemorySettingsStore
- when: reading or saving the AI choice and the daily count on the server, in memory or Mongo
- files: `server/services/settings-store.js`

### split-steps — A told case as steps

- selector: splitSteps
- when: splitting what an owner told freely into steps on the server, without inventing a number
- files: `server/services/split-steps.js`

### probe-problem — Two questions about one problem

- selector: probeProblem
- when: writing the two questions of the deep check of one problem on the server
- files: `server/services/probe-problem.js`

### ai — AI and settings routes client

- selector: AiService
- when: calling the server's AI and settings routes from the app
- files: src/app/core/services/ai.service.ts

### help — help button with its text, the "?" beside a heading or a figure

- selector: app-help
- when: explaining a screen or a figure; wrap the heading in it, and add the `key` with its text to `help.ts`
- classes: .c-button
- files: src/app/shared/help/help.component.ts, src/app/core/content/help.ts

### guide — first-time guide, the cards of a part

- selector: app-guide
- when: a part of the visit is opened for the first time on a tablet; `show()` opens it again
- classes: .c-button
- files: src/app/shared/guide/guide.component.ts
- also: it is drawn with the stylesheet of the confirm dialog: src/app/shared/confirm-dialog/confirm-dialog.component.scss

### talk — The conversation that grows from the answers

- selector: app-talk
- when: asking about a business with AI: the free telling, a question, or a thought to confirm
- files: src/app/pages/visit/talk/talk.component.ts

### result — What the conversation found

- selector: app-result
- when: showing the leaks of a conversation with their sums and a text to use today
- files: src/app/pages/visit/result/result.component.ts

### bookmark — A question with its bookmark beside it

- selector: .bookmark
- when: a question the AI wrote can be saved for later visits; add bookmark.scss to `styleUrls`
- files: src/app/shared/bookmark.scss
