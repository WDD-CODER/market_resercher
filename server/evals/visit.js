import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { ask, countingClient } from './ai.js'
import { playOwner } from './owners.js'

/* One whole visit through the app's own interview, in the order the app does it. The cheap model plays the owner. */

const PLAYER = 'claude-haiku-5-5'
const ANSWER = {
  type: 'object',
  properties: { answer: { type: 'string' } },
  required: ['answer'],
  additionalProperties: false
}
const BRIEFS = new URL('./runs/briefs/', import.meta.url)

/** `server` is the server folder of the version to measure, so that an older version can take today's exam. */
export async function loadEngine(server) {
  const load = file => import(pathToFileURL(`${server}/${file}`).href)
  const [claude, interview, prompts] = await Promise.all([
    load('services/claude.js'),
    load('services/interview/interview.js'),
    load('services/interview/prompts.js')
  ])
  const { createAskClaude, createSearchClaude } = claude
  return { ...interview, createAskClaude, createSearchClaude, prompts }
}

export async function runVisit(engine, owner, model) {
  const apiKey = process.env.CLAUDE_KEY_MAIN
  const askAi = engine.createAskClaude(countingClient('engine'))
  const searchAi = engine.createSearchClaude(countingClient('search'))
  const gate = {
    ask: request => askAi({ apiKey, model, ...request }),
    search: request => searchAi({ apiKey, model, ...request })
  }
  const waits = { retries: [] }
  const timed = async (name, work) => {
    const from = Date.now()
    // One retry, as an owner would tap "try again".
    const value = await work().catch(error => {
      waits.retries.push(`${name}: ${error.message}`)
      return work()
    })
    waits[name] = Math.round((Date.now() - from) / 100) / 10
    return value
  }

  const visit = {
    telling: owner.telling, area: owner.area, kind: '', brief: '', said: [], clues: [], theories: [], insights: [], saved: []
  }
  const log = []
  const answer = async (question, isThought = false) => {
    const before = visit.said.map(entry => `Q: ${entry.question}\nA: ${entry.answer}`).join('\n')
    const labels = (question.choices ?? []).map(choice => choice.label)
    const lines = isThought
      ? [`The consultant shows you this thought and asks if it is right: ${question.question}`]
      : [
          `The consultant asks: ${question.question}`,
          labels.length ? `Choices: ${labels.join(' / ')}` : '',
          question.kind === 'number' ? `(a number, ${question.unit})` : ''
        ]
    const { answer: words } = await ask({
      model: PLAYER,
      system: playOwner(owner),
      input: `So far:\n${before}\n\n${lines.filter(Boolean).join('\n')}\nAnswer as the owner.`,
      schema: ANSWER,
      what: 'player'
    })
    const said = words.replace(/\s*\|\s*/g, ', ')
    visit.said.push({
      question: isThought ? `(shown to the owner) ${question.question}` : question.question,
      answer: said,
      lens: question.lens ?? ''
    })
    log.push({ question: question.question, choices: labels, answer: said, isThought })
  }

  const start = await timed('start', () => engine.startInterview({ ask: gate.ask, telling: owner.telling, area: owner.area }))
  Object.assign(visit, { kind: start.kind, area: start.area })
  const research = timed('research', () => readBrief(engine, gate, owner, start)).catch(() => '')
  for (const question of start.questions) await answer(question)
  visit.brief = await research

  let draft
  for (const round of [1, 2, 3, 4]) {
    const asked = { ...visit, said: [...visit.said] }
    // As in the app: the draft is worked out while the last questions are answered.
    if (round === 4) {
      draft = timed('draft', () => engine.draftResult({ ask: gate.ask, visit: asked }))
      draft.catch(() => {})
    }
    const next = await timed(`round${round}`, () => engine.nextRound({ ask: gate.ask, visit: asked, round }))
    Object.assign(visit, { clues: next.clues, theories: next.theories })
    if (next.insight) {
      visit.insights.push(next.insight)
      await answer({ question: next.insight }, true)
    }
    for (const question of next.questions) await answer(question)
  }
  const made = await draft
  const result = await timed('edit', () => engine.editResult({ ask: gate.ask, visit, draft: made }))
  return { id: owner.id, telling: owner.telling, log, theories: visit.theories, draft: made, result, waits }
}

/** The web is read once for each wording of the search, so that two versions differ in the interview, not in a lucky search. */
async function readBrief(engine, gate, owner, { kind, area, searchTopics }) {
  const wording = createHash('sha256').update(engine.prompts.RESEARCH.system).digest('hex').slice(0, 8)
  mkdirSync(BRIEFS, { recursive: true })
  const file = new URL(`${owner.id}-${wording}.txt`, BRIEFS)
  if (existsSync(file)) return readFileSync(file, 'utf8')
  const { brief } = await engine.researchTrade({ search: gate.search, kind, area, searchTopics })
  writeFileSync(file, brief)
  return brief
}
