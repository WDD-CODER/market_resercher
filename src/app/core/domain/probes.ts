/** The two questions about one problem; without the AI they are fixed. */
import { HE } from '@content/he'
import { Probe, Problem } from '@models/visit.model'

export function fixedProbes(): Probe[] {
  return [HE['dig.exception'], HE['dig.lookedForWhat']].map((question) => ({
    question,
    choices: [],
    choice: '',
    note: '',
  }))
}

export function probesOf(problem: Problem): Probe[] {
  return problem.probes?.length === 2 ? problem.probes : fixedProbes()
}

export function isAnswered(probes: Probe[] | undefined): boolean {
  return !!probes?.some((probe) => probe.choice || probe.note.trim())
}

/** What was answered, as the label of the tapped answer and the note. */
export function probeAnswer(probe: Probe): string {
  const label = probe.choices.find((choice) => choice.id === probe.choice)?.label ?? ''
  return [label, probe.note.trim()].filter(Boolean).join('. ')
}
