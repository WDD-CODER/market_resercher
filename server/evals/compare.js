/*
 * What changed between two runs, and which of the two visits each owner would rather have had:
 *   node --env-file=server/.env server/evals/compare.js <older run> <newer run>
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { spentNow, spentSoFar } from './ai.js'
import { prefer, remark } from './grade.js'
import { OWNERS } from './owners.js'

const [older, newer] = process.argv.slice(2)
function read(file) {
  const url = new URL(`./runs/${file}`, import.meta.url)
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : null
}

const FILE = `${older}--${newer}.json`
const kept = read(FILE) ?? []
const rows = (
  await Promise.all(
    OWNERS.map(async owner => {
      const { id, set } = owner
      const known = kept.find(row => row.id === id)
      const [a, b, gradeA, gradeB] = [
        read(`${older}/${id}.visit.json`),
        read(`${newer}/${id}.visit.json`),
        read(`${older}/${id}.grade.json`),
        read(`${newer}/${id}.grade.json`)
      ]
      if (!a || !b || !gradeA || !gradeB) return null
      const change = remark(owner, gradeB).total - remark(owner, gradeA).total
      return { ...(known ?? (await prefer(owner, a, b))), id, set, change }
    })
  )
).filter(Boolean)
writeFileSync(new URL(`./runs/${FILE}`, import.meta.url), JSON.stringify(rows, null, 1))

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length

/** How much of the average change could be luck: 10,000 draws from the same owners, and the middle 95 of 100. */
function spread(changes) {
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const draw = () => mean(changes.map(() => changes[Math.floor(next() * changes.length)]))
  const means = Array.from({ length: 10000 }, draw).sort((x, y) => x - y)
  return [means[250], means[9749]]
}

for (const set of ['practice', 'exam', 'all']) {
  const some = rows.filter(row => set === 'all' || row.set === set)
  if (!some.length) continue
  const changes = some.map(row => row.change)
  const [low, high] = spread(changes)
  const wins = Math.round(mean(some.map(row => row.newerWins)) * 100)
  console.log(
    `${set.padEnd(9)} change ${mean(changes).toFixed(1)} (95%: ${low.toFixed(1)} to ${high.toFixed(1)}),`,
    `better for ${changes.filter(change => change > 0).length} of ${changes.length}, newer preferred ${wins}%`
  )
}
for (const { id, change, newerWins } of rows) console.log(id.padEnd(13), change.toFixed(1).padStart(6), newerWins)
console.log(`paid $${spentNow().toFixed(2)}, $${spentSoFar().toFixed(2)} in all`)
