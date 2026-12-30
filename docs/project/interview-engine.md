# The interview engine

A visit with AI is one free telling, a few questions that draw the money map, three rounds of questions that each build
on the one before, and a result that joins the answers. Plan 015; the wording lives in
`server/services/interview/prompts.js` and was chosen by measuring it. **Measure again after changing it.**

## The steps

| Step | Route (`/api/v1/interview`) | What it does |
| --- | --- | --- |
| Tell | `/start` | The kind of business, search topics and 2 or 3 questions about the money |
| Read | `/research` | A private brief about the trade from the web; a figure is shown only with its source |
| Ask | `/round` 1 to 3 | 4, 3 and 3 questions; rounds 2 and 3 also give one thought the owner confirms or corrects |
| Last check | `/round` 4 | Up to 2 more questions, or none |
| Find | `/draft` | Three leaks with their sums, up to five recurring tasks with a fitting help, the biggest leak worked out, and a text to use today |
| Edit | `/result` | A strict editor compares every sentence with what was said |

Every request needs `consent: true`; without the owner's yes nothing is sent, the search included. The business name,
contact name and phone are never part of a request.

In the app: `pages/visit/talk/` (the telling, the questions and the thoughts), `pages/visit/result/`,
`core/services/interview.service.ts` and `core/domain/interview.ts` (progress, stopping, what is sent, the hand-off
text). The whole state is `Visit.interview`, so a reload goes on from the same place. The draft of the result starts
before the last check; if it failed by then, it is asked for once more when the result is needed.

A round also gets the questions that were left without an answer, as "לא יודעים", so that they are not asked again. A
changed telling replaces the conversation when its first questions arrive; until then the old one stays. A result is
dropped when an answer changes, not when new questions are added.

## How it was measured

The current test, its marks and what they prove: `docs/project/interview-evals.md`. The rest of this section is the first
measurement, from before that test existed.

Invented owners, each with a hidden cause that they do not mention. The cheap model played them, the middle model
graded from 1 to 10. Three owners were written after the first designs, so that the engine was not fitted to them.

| | Tailored | Builds on answers | Insight | Useful | Hidden cause found |
| --- | --- | --- | --- | --- | --- |
| Before, 8 owners | 4.3 | 2.9 | 2.1 | 3.0 | in part in 1 of 8 |
| With this engine, the 4 hardest owners | 6.3 | 5.3 | 5.3 | 6.0 | in full in 1, in part in 3 |

The two rows did not run on the same model: the first on the cheap one, the second on the middle one. On the cheap one an
earlier form of the new design reached 5.1, 4.6, 4.0 and 5.3 over all 8 owners.

No test calls the real AI service: the server's tests and `e2e/015-interview.spec.ts` answer for it.
