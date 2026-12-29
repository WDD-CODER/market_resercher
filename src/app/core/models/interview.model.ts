import type { DrawingId } from './visit.model'

/** `map` draws the money map, `ask` is one of the ten questions, `check` shows what we begin to see. */
export type TalkPart = 'map' | 'ask' | 'check'

/** One screen of the conversation. `choice` is empty until an answer is tapped; `note` holds free words or a number. */
export interface TalkEntry {
  id: string
  part: TalkPart
  question: string
  kind: 'choice' | 'number' | 'story'
  unit: string
  choices: { id: string; label: string; drawing: DrawingId }[]
  lens: string
  /** The owner's words the question grew from. */
  from: string
  purpose: string
  choice: string
  note: string
}

export type LeakSolution = 'prompt' | 'assistant' | 'automation' | 'habit'

/** One place where time or money leaks. `sure` says how much of it the owner said. */
export interface Leak {
  title: string
  proof: string[]
  how: string
  sum: string
  worth: string
  sure: 'said' | 'follows' | 'check'
  firstStep: string
  solution: LeakSolution
}

export interface TalkResult {
  leaks: Leak[]
  notNoticed: string
  move: { what: string[]; build: string; stays: string }
  readyNow: { title: string; content: string }
  compare: { text: string; url: string } | null
  leaveAlone: string
  checkFirst: string
}

/** The conversation that grows from the answers. `round` is the last round that was asked for. */
export interface Interview {
  telling: string
  area: string
  kind: string
  understood: string
  searchTopics: string[]
  /** What was read online about the trade; never shown as it is. */
  brief: string
  entries: TalkEntry[]
  round: number
  clues: Record<string, unknown>[]
  theories: Record<string, unknown>[]
  insights: string[]
  result: TalkResult | null
}
