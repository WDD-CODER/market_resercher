import { randomUUID } from 'node:crypto'
import drawingIds from '../../utils/drawing-ids.json' with { type: 'json' }
import { AiError } from '../claude.js'
import { DIAGNOSE, EDIT, KINDS, LENS_IDS, RESEARCH, ROUND, START } from './prompts.js'

/*
 * The interview that grows from the answers: a free telling, a few questions that draw the money map, three rounds that
 * each build on the one before, and three leaks with their sums. The app keeps the whole state in the visit and sends it.
 */

const SHORT_MS = 60000
const LONG_MS = 120000
const ROOM = 16000
const MAX_QUESTION = 200
const MAX_LABEL = 40
const MAX_INSIGHT = 200
const MAX_BRIEF = 8000

/** How many questions each round asks; the last check may ask none. */
export const ROUND_SIZE = { 1: 4, 2: 3, 3: 3, 4: 2 }
const MAX_MAP = 3
const LEAKS = 3
/* Work that comes back is shown after the leaks, on the same kind of card. */
const TASKS = 5

const HEBREW = /[\u0590-\u05FF]/
const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.trim().length <= max
const isHebrew = (value, max) => isText(value, max) && HEBREW.test(value)
const trimmed = value => (typeof value === 'string' ? value.trim() : '')
/** The owner's words without quote marks around them: the page adds its own. */
const bareQuote = value => trimmed(value).replace(/^["״”“](.*)["״”“]$/s, '$1')

/** The question as the app shows it, or null when any part of it cannot be shown. */
export function checkQuestion(entry, part) {
  const { question, kind, unit, choices, lens, from, purpose, why } = entry ?? {}
  if (!isHebrew(question, MAX_QUESTION) || !KINDS.includes(kind)) return null

  const shown = kind === 'choice' && Array.isArray(choices) ? choices : []
  const good = shown.every(choice => isText(choice?.label, MAX_LABEL) && drawingIds.includes(choice.drawing))
  const different = new Set(shown.map(choice => choice.label.trim())).size === shown.length
  if (!good || !different || (kind === 'choice' && (shown.length < 2 || shown.length > 6))) return null

  return {
    id: randomUUID(),
    part,
    question: question.trim(),
    kind,
    unit: kind === 'number' ? trimmed(unit).slice(0, MAX_LABEL) : '',
    choices: shown.map(({ label, drawing }, index) => ({ id: `a${index + 1}`, label: label.trim(), drawing })),
    lens: LENS_IDS.includes(lens) ? lens : '',
    from: trimmed(from).slice(0, 200),
    purpose: trimmed(purpose ?? why).slice(0, 200)
  }
}

/** Only questions that can be shown and were not asked before. */
function usable(entries, part, asked, most) {
  const seen = new Set(asked)
  const questions = []
  for (const entry of Array.isArray(entries) ? entries : []) {
    const question = checkQuestion(entry, part)
    if (questions.length === most || !question || seen.has(question.question)) continue
    seen.add(question.question)
    questions.push(question)
  }
  return questions
}

/** What the free telling means, and the two or three questions that draw the money map. */
export async function startInterview({ ask, telling, area }) {
  const answer = await ask({
    system: START.system,
    input: START.input({ telling, area }),
    schema: START.schema,
    timeoutMs: SHORT_MS,
    effort: 'low',
    maxTokens: ROOM
  })
  const questions = usable(answer?.questions, 'map', [], MAX_MAP)
  if (!isHebrew(answer?.kind, 120) || !questions.length) throw new AiError('bad_answer')
  return {
    kind: answer.kind.trim(),
    area: area.trim() || trimmed(answer.area).slice(0, 80),
    searchTopics: (Array.isArray(answer.searchTopics) ? answer.searchTopics : []).filter(topic => isText(topic, 200)).slice(0, 4),
    understood: isHebrew(answer.understood, 500) ? answer.understood.trim() : '',
    questions
  }
}

/** A private brief about the trade, from the web. */
export async function researchTrade({ search, kind, area, searchTopics }) {
  const brief = await search({
    system: RESEARCH.system,
    input: RESEARCH.input({ kind, area, searchTopics }),
    timeoutMs: LONG_MS
  })
  if (!isText(brief, Infinity)) throw new AiError('bad_answer')
  return { brief: brief.trim().slice(0, MAX_BRIEF) }
}

const notesOf = (entries, fields, most) =>
  (Array.isArray(entries) ? entries : [])
    .slice(0, most)
    .map(entry => Object.fromEntries(fields.map(field => [field, field === 'asked' ? entry?.asked === true : trimmed(entry?.[field]).slice(0, 500)])))

/** The next questions, what we begin to see, and the notes that travel to the round after. */
export async function nextRound({ ask, visit, round }) {
  const size = ROUND_SIZE[round]
  const answer = await ask({
    system: ROUND.system(round, size),
    input: ROUND.input(visit),
    schema: ROUND.schema,
    timeoutMs: SHORT_MS,
    effort: 'low',
    maxTokens: ROOM
  })
  const questions = usable(answer?.questions, 'ask', visit.said.map(entry => entry.question), size)
  // The last check may have nothing to ask; a round that is short of one question still works.
  if (round < 4 && questions.length < size - 1) throw new AiError('bad_answer')

  const clues = notesOf(answer.clues, ['words', 'couldMean', 'asked'], 12)
  const theories = notesOf(answer.theories, ['claim', 'evidence', 'worthAMonth', 'missing'], 6)
  const insight = round > 1 && round < 4 && isHebrew(answer.insight, MAX_INSIGHT) ? answer.insight.trim() : ''
  return {
    questions,
    insight: visit.insights.includes(insight) ? '' : insight,
    clues: clues.length ? clues : visit.clues,
    theories: theories.length ? theories : visit.theories
  }
}

/** Every text of the draft with the editor's replacements in it. */
export function applyChanges(value, changes) {
  if (typeof value === 'string') {
    return changes
      .reduce((text, { old, new: next }) => (old && text.includes(old) ? text.replace(old, () => next) : text), value)
      .replace(/ {2,}/g, ' ')
      .trim()
  }
  if (Array.isArray(value)) return value.map(entry => applyChanges(entry, changes)).filter(entry => entry !== '')
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, applyChanges(entry, changes)]))
  }
  return value
}

const WORDS = { 'they said it': 'said', follows: 'follows', 'to check': 'check' }
const TOOLS = { 'ready text': 'prompt', assistant: 'assistant', automation: 'automation', 'new habit': 'habit' }

/** A note that slipped in from the English thinking is not shown. */
const figure = worth => (HEBREW.test(worth) || /\d/.test(worth) ? trimmed(worth) : '')

function checkResult(answer, brief) {
  const leaks = (Array.isArray(answer?.leaks) ? answer.leaks : [])
    .filter(leak => isHebrew(leak?.title, 400) && isHebrew(leak.how, 1000) && Array.isArray(leak.proof))
    .slice(0, LEAKS)
    .map(leak => ({
      title: trimmed(leak.title),
      proof: leak.proof.filter(line => isText(line, 400)).map(bareQuote).slice(0, 4),
      how: trimmed(leak.how),
      sum: trimmed(leak.sum),
      worth: figure(leak.worth),
      sure: WORDS[leak.sure] ?? 'check',
      firstStep: trimmed(leak.firstStep),
      solution: TOOLS[leak.kindOfSolution] ?? 'habit'
    }))
  if (!leaks.length || !isHebrew(answer.readyNow?.content, 3000)) throw new AiError('bad_answer')
  const tasks = (Array.isArray(answer.tasks) ? answer.tasks : [])
    .filter(entry => isHebrew(entry?.task, 200) && isHebrew(entry.instead, 600))
    .slice(0, TASKS)
    .map(entry => ({
      title: trimmed(entry.task),
      proof: [],
      how: trimmed(entry.now),
      sum: trimmed(entry.sum),
      worth: figure(entry.worth),
      sure: WORDS[entry.sure] ?? 'check',
      firstStep: trimmed(entry.instead),
      solution: TOOLS[entry.kindOfSolution] ?? 'habit'
    }))

  // A source is shown only when it came from the search.
  const { text, url } = answer.compare ?? {}
  const sourced = isHebrew(text, 600) && /^https:\/\/\S+$|^[\w.-]+\.[a-z]{2,}(?:\/\S*)?$/i.test(trimmed(url)) && brief.includes(trimmed(url))
  const lines = value => (Array.isArray(value) ? value.filter(line => isText(line, 500)).map(trimmed).slice(0, 5) : [])
  return {
    leaks: [...leaks, ...tasks],
    notNoticed: trimmed(answer.notNoticed),
    move: { what: lines(answer.move?.what), build: trimmed(answer.move?.build), stays: trimmed(answer.move?.stays) },
    readyNow: { title: trimmed(answer.readyNow.title), content: trimmed(answer.readyNow.content) },
    compare: sourced ? { text: trimmed(text), url: trimmed(url) } : null,
    leaveAlone: trimmed(answer.leaveAlone),
    checkFirst: trimmed(answer.checkFirst)
  }
}

/** The draft of the result; it can be worked out while the last questions are answered. */
export async function draftResult({ ask, visit }) {
  const answer = await ask({
    system: DIAGNOSE.system,
    input: DIAGNOSE.input(visit),
    schema: DIAGNOSE.schema,
    timeoutMs: LONG_MS,
    effort: 'medium',
    maxTokens: ROOM
  })
  return checkResult(answer, visit.brief)
}

/** The draft without what the owner never said. When the editor fails, the draft is not shown as checked. */
export async function editResult({ ask, visit, draft }) {
  const answer = await ask({
    system: EDIT.system,
    input: EDIT.input(visit, draft),
    schema: EDIT.schema,
    timeoutMs: SHORT_MS,
    effort: 'medium',
    maxTokens: ROOM
  })
  if (!Array.isArray(answer?.changes)) throw new AiError('bad_answer')
  const changes = answer.changes.filter(change => typeof change?.old === 'string' && typeof change.new === 'string')
  // Kinds, marks and addresses are not wording.
  const { compare, leaks, ...rest } = draft
  const edited = {
    ...applyChanges(rest, changes),
    leaks: leaks.map(({ sure, solution, ...leak }) => ({ ...applyChanges(leak, changes), sure, solution })),
    compare: compare && { ...compare, text: applyChanges(compare.text, changes) }
  }
  if (!edited.compare?.text) edited.compare = null
  edited.leaks = edited.leaks
    .filter(leak => leak.title)
    .map(leak => ({ ...leak, proof: leak.proof.map(bareQuote) }))
  if (!edited.leaks.length || !edited.readyNow.content) throw new AiError('bad_answer')
  return edited
}
