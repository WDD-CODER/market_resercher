/** The preliminary finding of a visit that stopped early: what was told, never hours or money. */
import { EarlyFinding, HuntAnswer, HuntPrompt, Visit } from '@models/visit.model'
import { text } from './format'
import { byWeight } from './rank'

export interface Strongest {
  answer: HuntAnswer
  prompt: HuntPrompt
  /** The words of the tapped answer. */
  label: string
}

/** The problem with the highest times x bother. */
export function strongestAnswer(visit: Visit): Strongest | null {
  for (const answer of byWeight(visit.hunt)) {
    const prompt = visit.prompts.find((entry) => entry.id === answer.promptId)
    if (!prompt) continue
    const label = prompt.choices.find((choice) => choice.id === answer.choice)?.label ?? ''
    return { answer, prompt, label }
  }
  return null
}

function timesLine(times: number | null): string {
  if (!times) return ''
  return times === 1 ? text.t('early.once') : text.t('early.times', { n: times })
}

/** The fixed wording, for a visit without AI; `null` while no problem was found. */
export function earlyTemplate(visit: Visit): EarlyFinding | null {
  const found = strongestAnswer(visit)
  if (!found) return null
  const { answer, prompt, label } = found
  return {
    headline: text.t('early.headline', { title: prompt.title }),
    told: [label && `${label}.`, timesLine(answer.timesLastMonth), answer.note.trim()]
      .filter(Boolean)
      .join(' '),
    solution: text.t('early.solution'),
    unknown: text.t('early.unknown'),
    answers: visit.hunt.length,
  }
}
