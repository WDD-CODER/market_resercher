/*
 * Writes only the finding again, from the conversations of an earlier run, so that two ways of finding can be compared
 * without the luck of two different conversations. Grade it afterwards with run.js:
 *   node --env-file=server/.env server/evals/refind.js <earlier run> <new run> <model> <effort> [practice|exam|all]
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { countingClient, spentNow } from './ai.js'
import { OWNERS } from './owners.js'
import { loadEngine } from './visit.js'

const [from, to, model, effort, which = 'practice'] = process.argv.slice(2)
const runs = new URL('./runs/', import.meta.url)
const engine = await loadEngine(fileURLToPath(new URL('..', import.meta.url)))
const askAi = engine.createAskClaude(countingClient('engine'))
const apiKey = process.env.CLAUDE_KEY_MAIN
mkdirSync(new URL(`${to}/`, runs), { recursive: true })

const briefOf = id => readFileSync(new URL(`briefs/${readdirSync(new URL('briefs/', runs)).find(name => name.startsWith(`${id}-`))}`, runs), 'utf8')

await Promise.all(
  OWNERS.filter(({ set }) => which === 'all' || set === which).map(async ({ id, area, telling }) => {
    const file = new URL(`${to}/${id}.visit.json`, runs)
    if (existsSync(file)) return
    const old = JSON.parse(readFileSync(new URL(`${from}/${id}.visit.json`, runs), 'utf8'))
    const said = old.log.map(({ question, answer, isThought }) => ({
      question: isThought ? `(shown to the owner) ${question}` : question,
      answer,
      lens: ''
    }))
    const insights = old.log.filter(entry => entry.isThought).map(entry => entry.question)
    const visit = { telling, area, kind: '', brief: briefOf(id), said, clues: [], theories: old.theories, insights }
    const started = Date.now()
    const ask = request => askAi({ apiKey, model, ...request, effort, maxTokens: 32000, timeoutMs: 240000 })
    const draft = await engine.draftResult({ ask, visit })
    const seconds = Math.round((Date.now() - started) / 1000)
    const edit = request => askAi({ apiKey, model: 'claude-sonnet-5-6', ...request })
    const result = await engine.editResult({ ask: edit, visit, draft })
    writeFileSync(file, JSON.stringify({ ...old, draft, result, waits: { draft: seconds } }, null, 1))
  })
)
console.log(`paid $${spentNow().toFixed(2)}`)
