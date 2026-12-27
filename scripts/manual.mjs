// Record reviewed corrections before committing the four shared data files.
import { execFileSync } from 'node:child_process'
import { writeFileSync, renameSync } from 'node:fs'
import { check, names, read } from './check.mjs'
import { sources, record } from './status.mjs'
const previous = (name) =>
  JSON.parse(execFileSync('git', ['show', 'HEAD:data/' + name + '.json'], { encoding: 'utf8' }))
const status = previous('status')
const before = Object.fromEntries(names.map((n) => [n, previous(n)]))
const data = read()
check(data)
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(new Date())
const changes = sources.map((key) => record(status, key, before, data, day, null, true))
if (changes.some((c) => c.changes)) {
  const path = 'data/status.json'
  writeFileSync(path + '.tmp', JSON.stringify(status, null, 2) + '\n')
  renameSync(path + '.tmp', path)
}
console.table(changes.map(({ key, changes }) => ({ key, changes })))
