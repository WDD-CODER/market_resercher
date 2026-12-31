/*
 * Measures the interview:
 *   node --env-file=server/.env server/evals/run.js <run name> [practice|exam|all|owner ids] [server folder of another version]
 * A run that stopped goes on where it was: a visit or a grade that is already stored is not paid for again.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { spentNow, spentSoFar } from './ai.js'
import { WEIGHTS, grade, remark } from './grade.js'
import { OWNERS } from './owners.js'
import { loadEngine, runVisit } from './visit.js'

const HERE = fileURLToPath(new URL('..', import.meta.url))
const [name, which = 'all', server = HERE] = process.argv.slice(2)
const MODEL = process.env.EVAL_MODEL ?? 'claude-sonnet-5-6'
const folder = new URL(`./runs/${name}/`, import.meta.url)
mkdirSync(folder, { recursive: true })
const owners = OWNERS.filter(({ id, set }) => which === 'all' || which === set || which.split(',').includes(id))
const engine = await loadEngine(server)

async function stored(file, make) {
  const url = new URL(file, folder)
  if (existsSync(url)) return JSON.parse(readFileSync(url, 'utf8'))
  const value = await make()
  writeFileSync(url, JSON.stringify(value, null, 1))
  return value
}

const rows = await Promise.all(
  owners.map(async owner => {
    try {
      const visit = await stored(`${owner.id}.visit.json`, () => runVisit(engine, owner, MODEL))
      return { owner, visit, grade: remark(owner, await stored(`${owner.id}.grade.json`, () => grade(owner, visit))) }
    } catch (error) {
      return { owner, error: String(error.stack ?? error).slice(0, 400) }
    }
  })
)

const keys = Object.keys(WEIGHTS)
const print = (label, marks, total) =>
  console.log(`${label.padEnd(13)}${total.toFixed(0).padStart(6)} |${keys.map(key => marks[key].toFixed(0).padStart(10)).join('')}`)
console.log(`${' '.repeat(14)}TOTAL |${keys.map(key => key.padStart(10)).join('')}`)
for (const set of ['practice', 'exam']) {
  const done = rows.filter(row => row.grade && row.owner.set === set)
  for (const { owner, grade: one } of done) print(owner.id, one.marks, one.total)
  if (!done.length) continue
  const mean = pick => done.reduce((sum, row) => sum + pick(row.grade), 0) / done.length
  print(`= ${set}`, Object.fromEntries(keys.map(key => [key, mean(one => one.marks[key])])), mean(one => one.total))
}
const slowest = rows.filter(row => row.visit).map(row => row.visit.waits)
for (const step of ['start', 'round1', 'round2', 'round3', 'round4', 'draft', 'edit']) {
  const waits = slowest.map(wait => wait[step]).filter(Boolean).sort((a, b) => a - b)
  if (waits.length) console.log(`${step} ${waits[Math.floor(waits.length / 2)]}s, at most ${waits.at(-1)}s`)
}
for (const { owner, error } of rows.filter(row => row.error)) console.log(owner.id, 'FAILED', error)
console.log(`paid $${spentNow().toFixed(2)} in this run, $${spentSoFar().toFixed(2)} in all`)
process.exit(rows.some(row => row.error) ? 1 : 0)
