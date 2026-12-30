/** Where the visit is and how much of the current part is left. */
import { Visit } from '@models/visit.model'
import { DIG_SCREENS, digScreen } from './dig-flow'
import { emptyInterview, isConversation, talkProgress } from './interview'
import { knowProgress } from './profile'

export interface Progress {
  part: 'know' | 'ask' | 'check' | 'done'
  /** The screen that is open, from 1. */
  now: number
  total: number
}

const QUESTIONS = 10
/** The telling: nothing was asked yet. */
const TELLING = talkProgress(emptyInterview(), 0)

/** A visit that stopped early stays at the place where it stopped. */
export function progressOf(visit: Visit): Progress {
  const cursor = visit.stoppedAt ?? visit.cursor
  switch (cursor.stage) {
    case 'talk':
      return visit.interview && cursor.question !== 'tell'
        ? talkProgress(visit.interview, cursor.prompt)
        : TELLING
    case 'business':
      if (isConversation(visit)) return TELLING
      return { part: 'know', now: 1, total: knowProgress(visit).total }
    case 'know':
      return { part: 'know', ...knowProgress({ ...visit, cursor }) }
    case 'hunt': {
      const total = visit.prompts.length || QUESTIONS
      return { part: 'ask', now: Math.min(cursor.prompt, total - 1) + 1, total }
    }
    case 'choose': {
      const total = visit.prompts.length || QUESTIONS
      return { part: 'ask', now: total, total }
    }
    case 'dig': {
      const problem = visit.problems[Math.min(cursor.problem, visit.problems.length - 1)]
      const now = DIG_SCREENS.indexOf(digScreen(problem, cursor)) + 1
      return { part: 'check', now, total: DIG_SCREENS.length }
    }
    default:
      return { part: 'done', now: 1, total: 1 }
  }
}
