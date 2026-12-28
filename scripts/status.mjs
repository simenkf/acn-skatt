import { appendFileSync } from 'node:fs'
export const sources = ['currency', 'rates', 'stock', 'payouts']
function summary(data, key) {
  switch (key) {
    case 'stock':
      return {
        ...Object.fromEntries(
          Object.entries(data.acn.espp).map(([d, x]) => ['ESPP ' + d, (x.low + x.high) / 2]),
        ),
        ...Object.fromEntries(Object.entries(data.acn.end).map(([d, x]) => ['ACN ' + d, x.close])),
        [data.acn.latest.date]: data.acn.latest.close,
      }
    case 'currency':
      return data.usd
    case 'rates':
      return data.renter
    case 'payouts':
      return Object.fromEntries(data.utbytter.map((d) => [d.pay, d.usd]))
  }
}
export function record(status, key, oldData, data, today, error, manual = false) {
  const previous = status.sources[key],
    old = summary(oldData, key),
    next = summary(data, key)
  const entries = Object.entries(next)
    .filter(([name, v]) => v !== old[name])
    .map(([name, value]) => ({ name, value, old: old[name] ?? null }))
  const latest = key === 'stock' ? data.acn.latest.date : Object.keys(next).sort().at(-1)
  status.sources[key] = manual
    ? { ...previous, latest }
    : {
        attempt: today,
        checked: error ? previous.checked : today,
        failures: error ? previous.failures + 1 : 0,
        latest,
      }
  if (entries.length) status.history.unshift({ day: today, source: key, entries, manual })
  status.history = status.history.slice(0, 100)
  return {
    key,
    latest,
    checked: status.sources[key].checked,
    failed: status.sources[key].failures,
    changes: entries.length,
    error,
  }
}
export function publishStatus(rows) {
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      [
        '## ACN Skatt · Fellesdata',
        '',
        '| Kilde | Resultat | Siste kontroll | Siste verdi | Nye / endrede | Feil på rad |',
        '|---|---|---|---|---|---|',
        ...rows.map(
          (r) =>
            '| ' +
            [
              r.key,
              r.failed ? 'Krever kontroll' : 'OK',
              r.checked || '–',
              r.latest,
              r.changes,
              r.failed,
            ].join(' | ') +
            ' |',
        ),
        '',
        ...rows
          .filter((r) => r.failed)
          .map((r) => '- ' + r.key + ' · ' + r.error.replace(/[\r\n|]/g, ' ').slice(0, 200)),
        '',
      ].join('\n'),
    )
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      'failed=' +
        rows
          .filter((r) => r.failed)
          .map((r) => r.key)
          .join(', ') +
        '\n',
    )
}
