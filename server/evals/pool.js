/*
 * The change between two versions when each was measured more than once. Costs nothing: it only reads stored grades.
 *   node server/evals/pool.js <older run,older run…> <newer run,newer run…>
 * Runs of one version are averaged per owner first, so an owner counts once however often they were visited.
 */
import { existsSync, readFileSync } from 'node:fs'
import { WEIGHTS, remark } from './grade.js'
import { OWNERS } from './owners.js'

const [older, newer] = process.argv.slice(2).map(runs => runs.split(','))
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length

function gradesOf(runs, owner) {
  return runs
    .map(run => new URL(`./runs/${run}/${owner.id}.grade.json`, import.meta.url))
    .filter(existsSync)
    .map(url => remark(owner, JSON.parse(readFileSync(url, 'utf8'))))
}

const rows = OWNERS.map(owner => ({ id: owner.id, set: owner.set, a: gradesOf(older, owner), b: gradesOf(newer, owner) })).filter(
  ({ a, b }) => a.length && b.length
)

/** The middle 95 of 100 averages when the same owners are drawn again 10,000 times. */
function spread(changes) {
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const means = Array.from({ length: 10000 }, () => mean(changes.map(() => changes[Math.floor(next() * changes.length)])))
  means.sort((x, y) => x - y)
  return [means[250], means[9749]]
}

for (const set of ['practice', 'exam', 'all']) {
  const some = rows.filter(row => set === 'all' || row.set === set)
  if (!some.length) continue
  const of = (side, pick) => mean(some.map(row => mean(row[side].map(pick))))
  const changes = some.map(row => mean(row.b.map(one => one.total)) - mean(row.a.map(one => one.total)))
  const [low, high] = spread(changes)
  const visits = side => some.reduce((sum, row) => sum + row[side].length, 0)
  console.log(
    `${set}: ${of('a', one => one.total).toFixed(1)} (${visits('a')} visits) -> ${of('b', one => one.total).toFixed(1)} (${visits('b')} visits),`,
    `change ${mean(changes).toFixed(1)} (95%: ${low.toFixed(1)} to ${high.toFixed(1)}), better for ${changes.filter(change => change > 0).length} of ${changes.length}`
  )
  const parts = Object.keys(WEIGHTS).map(key => {
    const pick = one => one.marks[key]
    return `${key} ${of('a', pick).toFixed(0)}->${of('b', pick).toFixed(0)}`
  })
  console.log(`   ${parts.join(', ')}`)
}
