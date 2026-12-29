/** What the owner told about the business: the six subjects, and the questions about what is missing. */
import { HE } from '@content/he'
import { Fact, FactId, Gap, Profile, ToolId, Visit } from '@models/visit.model'

export const FACT_IDS: FactId[] = ['offer', 'arrival', 'journey', 'people', 'records', 'risk']

/** The longest short description the server keeps. */
const MAX_TEXT = 2000
/** The longest card of a subject: a whole answer, the tapped tools and two extra answers. */
export const MAX_CARD = 2500

/** A visit without a profile: what was written before as "what you do" answers the first subject. */
export function profileOf(visit: Visit): Profile {
  if (visit.profile) return visit.profile
  return {
    facts: FACT_IDS.map((id) => ({
      id,
      answer: id === 'offer' ? visit.business.kind : '',
      unknown: false,
      summary: '',
      confirmed: false,
    })),
    gaps: [],
  }
}

/** The owner's own words about one subject; the tapped tools are part of where information is kept. */
export function ownWords(fact: Fact, tools: ToolId[]): string {
  if (fact.unknown) return ''
  const picked = fact.id === 'records' ? tools.map((id) => HE[`tool.${id}`]).join(', ') : ''
  return [picked, fact.answer.trim()].filter(Boolean).join('. ').slice(0, MAX_CARD)
}

export function gapLine(gap: Gap, choiceId = gap.choice): string {
  const choice = gap.choices.find((entry) => entry.id === choiceId)
  return choice ? `${gap.question} ${choice.label}` : ''
}

/** What the card of a subject says. A confirmed or corrected text already holds everything. */
export function factText(fact: Fact, gaps: Gap[]): string {
  if (fact.confirmed) return fact.summary
  const lines = gaps.filter((gap) => gap.factId === fact.id).map((gap) => gapLine(gap))
  return [fact.summary, ...lines].filter(Boolean).join(' ').slice(0, MAX_CARD)
}

/** The business as later AI calls get it: the summaries, or the old short description. */
export function describeBusiness(visit: Visit): string {
  const { profile } = visit
  if (!profile) return visit.business.kind
  return profile.facts
    .filter((fact) => fact.summary.trim())
    .map((fact) => `${HE[`fact.${fact.id}`]}: ${fact.summary.trim()}`)
    .join('\n')
}

/** The one-line description of the business: whole, or cut after a word and marked. */
export function shortDescription(text: string): string {
  if (text.length <= MAX_TEXT) return text
  const cut = text.slice(0, MAX_TEXT)
  const space = cut.lastIndexOf(' ')
  return `${cut.slice(0, space > 0 ? space : MAX_TEXT - 1)}…`
}

export type KnowScreen =
  { kind: 'subject'; index: number } | { kind: 'gap'; index: number } | { kind: 'summary' }

/** The screen the cursor names; with no such screen, the summary once it was confirmed. */
export function knowScreen(visit: Visit): KnowScreen {
  const { question } = visit.cursor
  const { facts, gaps } = profileOf(visit)
  const gap = /^gap(\d)$/.exec(question)
  if (gap) {
    const index = Number(gap[1])
    return index < gaps.length ? { kind: 'gap', index } : { kind: 'summary' }
  }
  if (/^[0-5]$/.test(question)) return { kind: 'subject', index: Number(question) }
  if (question === 'summary' || facts.every((fact) => fact.confirmed)) return { kind: 'summary' }
  return { kind: 'subject', index: 0 }
}

/** "N of M" of getting to know the business; M grows only when questions were added. */
export function knowProgress(visit: Visit): { now: number; total: number } {
  const total = FACT_IDS.length + (visit.profile?.gaps.length ?? 0)
  const screen = knowScreen(visit)
  if (screen.kind === 'summary') return { now: total, total }
  const before = screen.kind === 'gap' ? FACT_IDS.length : 0
  return { now: before + screen.index + 1, total }
}
