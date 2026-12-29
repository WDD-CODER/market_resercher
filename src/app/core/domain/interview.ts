import { Interview, Leak, TalkEntry } from '@models/interview.model'
import { Visit } from '@models/visit.model'

/** How many questions the three rounds ask; the last check may add up to two. */
export const ROUND_SIZES = [4, 3, 3]
export const LAST_CHECK = 4
const MAP_QUESTIONS = 3
/** A result can be made once a few of the ten questions were answered. */
const FEWEST_TO_STOP = 2

export function emptyInterview(): Interview {
  return {
    telling: '',
    area: '',
    kind: '',
    understood: '',
    searchTopics: [],
    brief: '',
    entries: [],
    round: 0,
    clues: [],
    theories: [],
    insights: [],
    result: null,
  }
}

/** What was answered, in words: the tapped answer and what was added to it. */
export function answerText(entry: TalkEntry): string {
  const chosen = entry.choices.find((choice) => choice.id === entry.choice)?.label ?? ''
  const unit = entry.kind === 'number' && entry.note.trim() ? ` ${entry.unit}` : ''
  return [chosen, `${entry.note.trim()}${unit}`.trim()].filter(Boolean).join(', ')
}

export const isAnswered = (entry: TalkEntry) => answerText(entry) !== ''

const asked = (entries: TalkEntry[]) => entries.filter((entry) => entry.part === 'ask')

/** The part and the place of a screen. `at` is the index of the open entry; before the first there is the telling. */
export function talkProgress(
  interview: Interview,
  at: number,
): { part: 'know' | 'ask'; now: number; total: number } {
  const { entries, round } = interview
  const open = entries[at]
  if (!open || open.part === 'map') {
    const map = entries.filter((entry) => entry.part === 'map').length || MAP_QUESTIONS
    return { part: 'know', now: open ? at + 2 : 1, total: map + 1 }
  }
  // A round that came with one question less makes the whole shorter; the last check makes it longer.
  const total =
    asked(entries).length + ROUND_SIZES.slice(round).reduce((sum, size) => sum + size, 0)
  const now = asked(entries.slice(0, at + 1)).length
  return { part: 'ask', now: Math.max(1, now), total }
}

export function canStopTalk(interview: Interview): boolean {
  return asked(interview.entries).filter(isAnswered).length >= FEWEST_TO_STOP
}

/** Whether there is something left to ask, so that more answers can still sharpen the result. */
export function hasMore(interview: Interview): boolean {
  return interview.round < LAST_CHECK || interview.entries.some((entry) => !isAnswered(entry))
}

/**
 * What the AI gets: the answers in order, never the name, the contact or the phone. With `unknownToo` also the
 * questions that were passed without an answer, so that they are not asked again.
 */
export function talkRequest(interview: Interview, unknownToo = false) {
  const { telling, area, kind, brief, entries, clues, theories, insights } = interview
  return {
    telling,
    area,
    kind,
    brief,
    clues,
    theories,
    insights,
    said: entries
      .filter((entry) => isAnswered(entry) || (unknownToo && entry.part !== 'check'))
      .map((entry) => ({
        question:
          entry.part === 'check' ? `(shown to the owner) ${entry.question}` : entry.question,
        answer: answerText(entry) || '(they do not know)',
        lens: entry.lens,
      })),
  }
}

/** Plain text for building the solution. The business name, contact name and phone are never part of it. */
export function talkHandOff(
  visit: Visit,
  label: (key: 'told' | 'yes' | 'sum' | 'first' | 'leave') => string,
): string {
  const { interview } = visit
  if (!interview?.result) return ''
  const { leaks, notNoticed, move, readyNow, compare, leaveAlone, checkFirst } = interview.result
  const lines = (values: string[]) =>
    values
      .filter(Boolean)
      .map((value) => `- ${value}`)
      .join('\n')
  const about = ({ proof, how, worth, sum, firstStep }: Leak) =>
    lines([
      ...proof.map((words) => `"${words}"`),
      how,
      worth,
      sum && `${label('sum')} ${sum}`,
      firstStep && `${label('first')} ${firstStep}`,
    ])
  const [main, ...others] = leaks
  return [
    `# ${main.title}`,
    `${interview.kind}${interview.area ? `, ${interview.area}` : ''}`,
    `## ${label('told')}\n${interview.telling}`,
    about(main),
    notNoticed,
    lines([...move.what, move.build, move.stays]),
    `## ${readyNow.title}\n${readyNow.content}`,
    ...others.map((leak) => `## ${leak.title}\n${about(leak)}`),
    compare ? `${compare.text}\n${compare.url}` : '',
    leaveAlone && `${label('leave')}: ${leaveAlone}`,
    lines([checkFirst]),
    interview.entries
      .filter(isAnswered)
      .map((entry) => `${entry.question}\n${label('yes')} ${answerText(entry)}`)
      .join('\n\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
}
