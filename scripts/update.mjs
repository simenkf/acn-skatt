// This script is the only part of the application that requests financial data.
// It may run on a schedule without access to any individual's portfolio.
import { record, publishStatus } from './status.mjs'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { read, check, names } from './check.mjs'
const initial = read()
let data = structuredClone(initial)
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(new Date())
const latestYear = Number(today.slice(0, 4))
const sec = (s) => Date.parse(s) / 1000
const iso = (t) => new Date(t * 1000).toISOString().slice(0, 10)
const fetchText = async (url) => {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(30000),
    headers: { 'User-Agent': 'ACN-Skatt/1.0 (historical data, weekdays)' },
  })
  if (!r.ok) throw Error(r.status + ' ' + new URL(url).hostname)
  return r.text()
}
const requireData = (condition, label) => {
  if (!condition) throw Error(label)
}
const rows = (html) =>
  Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi), (tr) =>
    Array.from(tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), (td) =>
      td[1].replace(/<[^>]+>/g, '').trim(),
    ),
  ).filter((row) => row.length)
async function currency(x) {
  const last = Object.keys(x.usd).at(-1)
  const url =
    'https://data.norges-bank.no/api/data/EXR/B.USD.NOK.SP?format=csv&startPeriod=' +
    iso(sec(last) - 86400 * 10) +
    '&endPeriod=' +
    today +
    '&locale=en'
  const [head, ...rows] = (await fetchText(url))
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split(';'))
  const time = head.indexOf('TIME_PERIOD'),
    value = head.indexOf('OBS_VALUE')
  requireData(time !== -1 && value !== -1 && rows.length, 'Ukjent CSV-format')
  const deviations = []
  for (const r of rows) {
    const d = r[time],
      v = Number(r[value])
    if (!v || d > today) continue
    if (x.usd[d] && x.usd[d] !== v) deviations.push(d)
    else x.usd[d] = v
  }
  x.usd = Object.fromEntries(Object.entries(x.usd).sort(([a], [b]) => a.localeCompare(b)))
  requireData(sec(today) - sec(Object.keys(x.usd).at(-1)) < 86400 * 8, 'Valutakurser er utdaterte')
  if (deviations.length) return 'Kontroller tidligere USD/NOK manuelt. ' + deviations.join(', ')
}
async function rates(x) {
  const html = await fetchText(
    'https://www.skatteetaten.no/satser/skjermingsrente-for-aksjer-og-enkeltpersonforetak/',
  )
  const part = html.split(/Skjermingsrente for personlige aksjon/i)[1]?.split(/<h[23]/i)[0]
  const m = part
    ?.replace(/<[^>]*>/g, ' ')
    .replace(/&aring;/g, 'å')
    .match(/(\d+(?:[.,]\d+)?)\s*prosent\s*for inntektsåret\s*(20\d\d)/i)
  requireData(m && Number(m[2]) < latestYear, 'Fant ingen fastsatt aksjonærrente')
  const r = Number(m[1].replace(',', '.')),
    y = m[2]
  requireData(!(y in x.renter) || x.renter[y] === r, 'Renten er endret, kontroller ' + y)
  requireData(
    today <= latestYear + '-01-31' || +y === latestYear - 1,
    'Venter fortsatt på ny skjermingsrente',
  )
  x.renter[y] = r
}
export async function stock({ acn: prices, 'acn-history': history }, asOf = today) {
  const latestYear = Number(asOf.slice(0, 4))
  const extra = Math.min(
    Number(Object.keys(prices.end).at(-1)),
    Number(Object.keys(prices.espp).sort().at(-1).slice(0, 4)),
  )
  const start = extra + '-01-01'
  const url =
    'https://query1.finance.yahoo.com/v8/finance/chart/ACN?period1=' +
    sec(start) +
    '&period2=' +
    (sec(asOf) + 86400) +
    '&interval=1d&events=div'
  const chart = JSON.parse(await fetchText(url)).chart.result[0]
  requireData(
    chart.meta.symbol === 'ACN' && chart.meta.currency === 'USD' && chart.meta.exchangeName === 'NYQ',
    'Feil aksje eller valuta',
  )
  const q = chart.indicators.quote[0]
  const p = {}
  chart.timestamp.forEach((time, i) => {
    const d = iso(time)
    if (d >= asOf || ![q.low[i], q.high[i], q.close[i]].every((v) => v > 0)) return
    const round = (v) => Number(v.toFixed(2))
    p[d] = { date: d, low: round(q.low[i]), high: round(q.high[i]), close: round(q.close[i]) }
  })
  const days = Object.keys(p).sort()
  const last = days.at(-1)
  requireData(last && sec(asOf) - sec(last) < 86400 * 8, 'Ingen ferske børskurser')
  const previous = (d) => p[days.findLast((k) => k <= d)]
  for (let y = extra; y <= latestYear; y++) {
    const final = y + '-12-31'
    if (!prices.end[y] && final < asOf) {
      // A delayed feed must not permanently turn an earlier close into the year-end price.
      const weekday = new Date(final).getUTCDay()
      const expected = iso(sec(final) - (weekday === 0 ? 2 : weekday === 6 ? 1 : 0) * 86400)
      requireData(p[expected], 'Mangler forventet årssluttkurs for ACN ' + expected)
      const { date, close } = p[expected]
      prices.end[y] = { date, close }
    }
    for (const d of [y + '-05-01', y + '-11-01'])
      if (!prices.espp[d] && d <= last) prices.espp[d] = previous(d)
  }
  if (last > prices.latest.date) prices.latest = { date: last, close: p[last].close }
  const known = Object.keys(history).at(-1)
  const deviations = []
  for (const d of days) {
    const { close } = p[d]
    if (d > known) history[d] = close
    // A share split rewrites the source's entire history. Keep all old data until it is reviewed.
    else if (history[d] && Math.abs(history[d] / close - 1) > 0.01) deviations.push(d)
  }
  requireData(
    !deviations.length,
    'Kontroller tidligere ACN-kurser manuelt. ' + deviations.length + ' avvik fra ' + deviations[0],
  )
}
async function payouts(x) {
  const [ir, calendar] = await Promise.all([
    fetchText('https://investor.accenture.com/stock-information/dividend-history'),
    fetchText('https://www.digrin.com/stocks/detail/ACN/'),
  ])
  const reported = rows(ir).filter((r) => /^\$\d/.test(r[1]) && /^\d\d\/\d\d\/\d\d$/.test(r[2]))
  const sched = rows(calendar).filter(
    (r) => /^\d{4}-\d\d-\d\d$/.test(r[0]) && r[1] && r[2]?.includes('USD'),
  )
  requireData(reported.length && sched.length, 'Ukjent formatering i utbyttehistorikken')
  const last = x.utbytter.at(-1)
  for (const r of reported.reverse()) {
    const [m, d, y] = r[2].split('/')
    const declared = '20' + y + '-' + m + '-' + d,
      usd = Number(r[1].slice(1))
    if (declared <= last.declared) continue
    // Never infer ex dates from a quarterly pattern or accept ambiguous matches.
    const matches = sched.filter(
      (row) =>
        row[0] > last.ex &&
        row[0] >= declared &&
        sec(row[0]) - sec(declared) < 65 * 86400 &&
        parseFloat(row[2]) === usd,
    )
    requireData(matches.length === 1, 'Kontroller ny utdeling fra ' + declared + ' manuelt')
    const [ex, pay] = matches[0]
    x.utbytter.push({ declared, ex, pay, usd })
  }
  const lastPaid = x.utbytter
    .map((d) => d.pay)
    .filter((day) => day <= today)
    .sort()
    .at(-1)
  requireData(
    lastPaid && sec(today) - sec(lastPaid) <= 110 * 86400,
    'Ingen registrert utbetaling de siste 110 dagene',
  )
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const status = JSON.parse(readFileSync('data/status.json', 'utf8'))
  const log = []
  const failures = []
  for (const [name, run] of Object.entries({ currency, rates, stock, payouts })) {
    const next = structuredClone(data)
    try {
      const warning = await run(next)
      check(next)
      if (warning) {
        failures.push(name)
        console.warn('::warning::' + warning)
      }
      log.push(record(status, name, data, next, today, warning || null))
      data = next
      console.log(name, warning ? 'Kontroller avvik' : 'OK')
    } catch (e) {
      console.error('::warning::' + name + ' beholdt tidligere data. ' + e.message)
      failures.push(name)
      log.push(record(status, name, data, data, today, e.message))
    }
  }
  check(data)
  for (const name of names)
    if (JSON.stringify(data[name]) !== JSON.stringify(initial[name])) {
      const path = 'data/' + name + '.json'
      writeFileSync(path + '.tmp', JSON.stringify(data[name], null, 2) + '\n')
      renameSync(path + '.tmp', path)
      console.log('Oppdatert', path)
    }
  writeFileSync('data/status.json.tmp', JSON.stringify(status, null, 2) + '\n')
  renameSync('data/status.json.tmp', 'data/status.json')
  publishStatus(log)
  if (failures.length === 4 || (failures.length && process.argv.includes('--strict'))) process.exitCode = 1
}
