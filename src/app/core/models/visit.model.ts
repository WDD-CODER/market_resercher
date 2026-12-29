import type { Interview } from './interview.model'

/** One id per picture of the fixed set (`e-adapt`), named by meaning. */
export const DRAWING_IDS = [
  'now',
  'hours',
  'day',
  'two-days',
  'week',
  'wait',
  'typing',
  'search',
  'message',
  'reminder',
  'decision',
  'talk',
  'me',
  'worker',
  'customer',
  'supplier',
  'accountant',
  'phone',
  'email',
  'document',
  'money',
  'goods',
  'place',
  'repair',
  'yes',
  'no',
  'other',
  'mood-1',
  'mood-2',
  'mood-3',
] as const

export type DrawingId = (typeof DRAWING_IDS)[number]

export type Stage =
  | 'business'
  | 'talk'
  | 'result'
  | 'know'
  | 'hunt'
  | 'choose'
  | 'dig'
  | 'review'
  | 'finding'
  | 'report'
export type StepKind = 'retype' | 'chase' | 'message' | 'schedule' | 'lookup' | 'decide' | 'human'
export type ToolId = 'whatsapp' | 'phone' | 'email' | 'paper' | 'excel' | 'system'
export type Score = 1 | 2 | 3
export type Solution = 'prompt' | 'assistant' | 'automation'
export interface Business {
  name: string
  contact: string
  phone: string
  kind: string
  people: number | null
  tools: ToolId[]
  averageSale: number | null
  hourlyCost: number | null
  aiConsent: boolean
}
export interface HuntAnswer {
  promptId: string
  isProblem: boolean
  choice: string
  note: string
  timesLastMonth: number | null
  bother: Score
}
/** `waitMinutes` is the wait after the step (a day is 1,440). `group` is Dan's own choice; `null` means the rule decides. */
export interface ProcessStep {
  id: string
  text: string
  who: string
  tool: ToolId | null
  kind: StepKind
  activeMinutes: number | null
  waitMinutes: number
  customerWaiting: boolean
  lookedFor: string
  typedTwice: boolean
  decision: string
  group: TaskGroup | null
  /** Dan's own choice of the kind of solution; absent means the rule decides. */
  solution?: Solution
}
/** One of the two questions about a problem; `choice` is empty until an answer is tapped. */
export interface Probe {
  question: string
  choices: HuntPrompt['choices']
  choice: string
  note: string
}
/** Who will own a solution, or who can give access. */
export type Helper = 'me' | 'team' | 'outside' | 'nobody' | 'unknown'
export interface Problem {
  id: string
  promptId: string
  title: string
  trigger: string
  steps: ProcessStep[]
  exception: string
  exceptionsLastMonth: number | null
  lossesLastMonth: number | null
  casesPerMonth: number | null
  ease: Score
  info: Score
  safety: Score
  /** The last case as the owner told it; a problem of an older visit has none of these four. */
  told?: string
  probes?: Probe[]
  owner?: Helper
  access?: Helper
}
export type TaskGroup = 'now' | 'prepare' | 'people'
/**
 * `id` is unique in its visit: `q1` to `q12`, or the name of a general question. `purpose` says what a question
 * the AI wrote helps to find; general questions and older visits have none of the last three.
 */
export interface HuntPrompt {
  id: string
  title: string
  question: string
  choices: { id: string; label: string; drawing: DrawingId; isProblem: boolean }[]
  topic?: string
  purpose?: string
  bankId?: string | null
}
export interface Finding {
  problemId: string
  stepId: string
  headline: string
  before: string
  after: string
  sources: string[]
  edited: boolean
  nextMeeting: string | null
  /** Made when the deep check was stopped: what is missing is said, not left out. */
  partial?: boolean
  /** A mark of the facts the AI wording was written from; fixed wording has none. */
  basis?: string
}
/** The preliminary finding; `answers` counts the questions it is based on. */
export interface EarlyFinding {
  headline: string
  told: string
  solution: string
  unknown: string
  answers: number
  /** Set once the AI worded it. */
  worded?: boolean
}
export interface Cursor {
  stage: Stage
  prompt: number
  problem: number
  step: number
  question: string
}
export type FactId = 'offer' | 'arrival' | 'journey' | 'people' | 'records' | 'risk'
/** `answer` is the owner's own words; `summary` is how they were understood, or the owner's correction. */
export interface Fact {
  id: FactId
  answer: string
  unknown: boolean
  summary: string
  confirmed: boolean
}
/** A question about a missing detail; `choice` is empty until it is answered. */
export interface Gap {
  question: string
  choices: HuntPrompt['choices']
  choice: string
  factId: FactId
}
export interface Profile {
  facts: Fact[]
  gaps: Gap[]
}
/** `prompts` holds the questions this visit really used, so an old visit keeps its own wording. */
export interface Visit {
  id: string
  revision: number
  createdAt: string
  updatedAt: string
  lang: 'he' | 'en'
  cursor: Cursor
  /** Where the owner stopped early to see a preliminary finding; absent otherwise. */
  stoppedAt?: Cursor | null
  early?: EarlyFinding | null
  business: Business
  /** A visit made before the subjects existed has none. */
  profile: Profile | null
  prompts: HuntPrompt[]
  hunt: HuntAnswer[]
  /** Set once the AI was asked whether it needs more questions. */
  moreAsked?: boolean
  problems: Problem[]
  finding: Finding | null
  /** The conversation that grows from the answers; visits without AI, and older ones, have none. */
  interview?: Interview | null
}
