# Interview evals

How the interview (`docs/project/interview-engine.md`) is measured, and what the measurements said. The same results as
pictures: `docs/project/interview-evals.html`.

## The test

12 invented owners in `server/evals/owners.js`, each with a hidden cause, facts, recurring tasks (with the kinds of help that
fit each one) and a fair monthly range in shekels. The interview never sees any of it.

- 6 **practice** owners: their conversations may be read while the wording is being changed.
- 6 **exam** owners: only their marks are looked at, never their conversations, until a version is final.

The cheap model plays the owner. Two graders who do not see each other give the marks:

| Mark | Weight | What it checks | How |
| --- | --- | --- | --- |
| Cause | 20 | The main finding is the real cause | Compared with the hidden truth |
| Tasks | 20 | Recurring tasks are named, each with a kind of help that fits | Counted |
| Facts | 10 | The questions brought out what matters | Counted |
| Money | 10 | The monthly sum is near the fair range | Counted |
| Honest | 10 | Nothing is claimed that was not said or marked as a guess | Counted, 20 off for each |
| Questions | 15 | Tailored, and each builds on earlier answers | Judged as the owner |
| Value | 15 | New, useful tomorrow, worth paying for | Judged as the owner |

## The three versions

| Version | What changed | Practice | Exam | Exam again | All 12 owners |
| --- | --- | --- | --- | --- | --- |
| 1 | The interview as plan 015 built it | 63.5 | 64.1 | 65.5 | 64.2 |
| 2 | Asks what work comes back, up to 5 tasks with a fitting help, the cause in shekels a month | 72.4 | 74.7 | 67.9 | 71.8 |
| 3 (kept) | A verdict on what the owner was about to buy, steps that prevent the trouble | 76.9 | 72.1 | 64.5 | 72.6 |

"All 12 owners" averages an owner's visits first, so each owner counts once (`pool.js`).

| Change | All 12 owners | Exam owners only |
| --- | --- | --- |
| 1 to 2 | +7.7 (95%: 2.2 to 12.6), better for 11 of 12 | +6.5 (−3.1 to 14.0), 5 of 6 |
| 1 to 3 | +8.4 (3.0 to 14.3), better for 10 of 12 | +3.5 (−1.4 to 7.4), 5 of 6 |
| 2 to 3 | +0.7 (−4.3 to 6.1), 6 of 12 | −3.0 (−9.2 to 2.8), 3 of 6 |

## What this proves, and what it does not

- Over all 12 owners the interview got better: both ranges stay above zero.
- On the exam owners alone the direction is the same for 5 of 6, but the range includes zero. **Not proven there**, and the
  practice figure flatters the change, because the wording was tuned on those owners.
- Version 3 is not proven better than version 2. It was kept because it did better on the practice owners and its value mark
  is higher (63 against 59); the exam leans the other way.
- The gain is in the tasks (57 to 74), the money (51 to 79) and the facts (61 to 73). The cause did not move (77). Questions
  (55 to 58) and value (56 to 63) are still ordinary. Honesty went down (95 to 90): more sums, more unmarked guesses.
- The same version measured twice on the six exam owners differed by 1, 7 and 8 marks. **One run of six owners cannot show a
  change smaller than about 8.** Repeat a run before believing it.
- The owners are invented, and the players and graders are models of one family. Real owners may answer less and differently.

## Tried and not kept

All on the practice owners, against 77 for version 3.

| Trial | Mark |
| --- | --- |
| A list of typical tasks to tick in round 2 | 74 |
| A new idea to test, from another trade | 73 |
| More thinking time for the finding | 77, and the wait doubled |
| Opus 5.6 for the finding | 74 (one owner hit a rate limit) |

The finding step is no longer what limits the mark; the questions are.

## Running it

From the project folder, with the key in `server/.env`. A run of six owners takes about 5 minutes and $2.60. Results are kept in
`server/evals/runs/` (not in git); `EVAL_CAP` is the most that may be spent in all, 25 dollars unless set.

```
node --env-file=server/.env server/evals/run.js <run name> practice
node --env-file=server/.env server/evals/run.js <run name> exam
node --env-file=server/.env server/evals/compare.js <older run> <newer run>
node server/evals/pool.js <older run,older run> <newer run,newer run>
```

`refind.js` repeats only the finding on stored conversations. Do not run two sets at once: the service limits calls at the
same time. The measurements above cost $40.33, trials included.
