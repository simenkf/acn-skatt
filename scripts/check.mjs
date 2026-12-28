import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

export const names = ['acn', 'acn-history', 'renter', 'utbytter', 'usd']
export const read = () =>
  Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync('data/' + n + '.json', 'utf8'))]))
const day = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d).toISOString().slice(0, 10) === d
const positive = (n) => Number.isFinite(n) && n > 0
const dateRange = (a, b) => day(a) && day(b) && a <= b && Date.parse(b) - Date.parse(a) < 7 * 86400000
export function check({ acn, renter, utbytter, usd, 'acn-history': history }) {
  assert(
    Object.keys(usd).length > 6000 && Object.keys(acn.espp).length >= 50 && utbytter.length >= 54,
    'Historiske data mangler',
  )
  let prior = ''
  for (const [d, v] of Object.entries(usd)) {
    assert(day(d) && d > prior && positive(v) && v < 100, 'USD/NOK ' + d)
    prior = d
  }
  for (const [y, r] of Object.entries(renter))
    assert(/^20\d\d$/.test(y) && r >= 0 && r <= 30 && Number.isFinite(r), 'Rente ' + y)
  for (const years of [renter, acn.end])
    for (let y = 2006; y <= Math.max(2025, ...Object.keys(years)); y++)
      assert(y in years, 'År mangler ' + y)
  for (const [d, p] of Object.entries(acn.espp)) {
    assert(
      positive(p.low) &&
        positive(p.high) &&
        positive(p.close) &&
        p.low <= p.close &&
        p.close <= p.high &&
        dateRange(p.date, d),
      'ESPP ' + d,
    )
  }
  for (const [y, p] of Object.entries(acn.end))
    assert(positive(p.close) && dateRange(p.date, y + '-12-31'), 'Årsskifte ' + y)
  assert(day(acn.latest.date) && positive(acn.latest.close))
  const days = Object.keys(history)
  assert(days.length >= 6286 && days[0] === '2002-01-02', 'Kurshistorikk mangler')
  days.forEach((d, i) => {
    assert(day(d) && positive(history[d]), 'Kurshistorikk ' + d)
    // The longest closure since 2002 left five days between two trading days.
    const gap = i ? (Date.parse(d) - Date.parse(days[i - 1])) / 86400000 : 1
    assert(gap > 0 && gap <= 7, 'Hull i kurshistorikken før ' + d)
  })
  assert(days.at(-1) === acn.latest.date, 'Kurshistorikken er ikke oppdatert')
  for (const p of [...Object.values(acn.espp), ...Object.values(acn.end), acn.latest])
    // The source may correct a close by a few cents after the history was saved.
    assert(Math.abs(history[p.date] / p.close - 1) <= 0.01, 'Kurshistorikken avviker ' + p.date)
  prior = ''
  const paid = new Set()
  for (const d of utbytter) {
    assert(
      [d.declared, d.ex, d.pay].every(day) &&
        d.declared <= d.ex &&
        d.ex <= d.pay &&
        d.ex.slice(0, 4) === d.pay.slice(0, 4) &&
        d.ex > prior &&
        !paid.has(d.pay) &&
        positive(d.usd) &&
        d.usd < 100,
      'Utbytte ' + d.pay,
    )
    paid.add(d.pay)
    prior = d.ex
  }
  console.log(
    Object.keys(usd).length,
    'valutakurser,',
    days.length,
    'aksjekurser,',
    Object.keys(acn.espp).length,
    'kjøpsrunder,',
    utbytter.length,
    'utbytter,',
    Object.keys(renter).length,
    'skjermingsrenter.',
  )
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) check(read())
