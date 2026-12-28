import Decimal from 'decimal.js'
import { D, year, validUntil, type Book, type Distribution } from './model'
import { entitled, total, type Report, type Payout, type Line } from './engine'

export type Certificate = Book['certificates'][number]
export const certEnd = (c: Certificate) => c.until ?? validUntil(c.from)
export const certificateActive = (book: Book, day: string, bank: string) =>
  book.certificates.some((c) => c.bank === bank && c.from <= day && day <= certEnd(c))
export function deduction(p: Payout, book: Book, temporary: ReadonlySet<string>) {
  const date = p.pay
  const override = book.dividendBanks?.[date]
  const distribution = override
    ? override.map((r) => [r.bank, r.qty] as const)
    : [...p.banks].filter(([, n]) => n !== 0)
  const invalid =
    distribution.some(([, n]) => n < 0) || distribution.reduce((sum, [, n]) => sum + n, 0) !== p.n
  const rows = distribution
    .filter(([, n]) => n > 0)
    .map(([bank, n]) => {
      const rate = date < '2009-09-01' || invalid ? null : date < '2020-01-01' ? 0.2 : 0.25
      const standard = rate === null ? null : p.dollars.mul(n).div(p.n).mul(rate).toDecimalPlaces(2)
      const certified = certificateActive(book, date, bank)
      const key = date + '|' + bank
      const temp = !certified && temporary.has(key)
      const usd = standard && (certified || temp) ? D(0) : standard
      return { bank, n, standard, certified, key, temp, usd }
    })
  const standard = invalid ? null : total(rows.map((d) => d.standard))
  const temp = rows.some((d) => d.temp)
  const certified = rows.length > 0 && rows.every((d) => d.certified)
  const active = rows.some((d) => d.certified || d.temp)
  const usd = invalid ? null : total(rows.map((d) => d.usd))
  const saved = standard && usd ? (active ? Decimal.max(0, standard.minus(usd)) : D(0)) : null
  const nok = (v: Decimal | null) => (v?.isZero() ? D(0) : p.fx && v ? v.times(p.fx.rate) : null)
  return {
    p,
    standard,
    usd,
    saved,
    certified,
    temp,
    active,
    rows,
    invalid,
    paidNok: nok(usd),
    savedNok: nok(saved),
  }
}
export type Deduction = ReturnType<typeof deduction>
export function taxTotals(rows: Deduction[]) {
  return {
    usd: total(rows.map((d) => d.usd)),
    nok: total(rows.map((d) => d.paidNok)),
    savedUsd: total(rows.map((d) => d.saved)),
    savedNok: total(rows.map((d) => d.savedNok)),
  }
}
export function dividendsByYear(div: Distribution[]) {
  const amounts = new Map<number, Decimal>()
  for (const d of div) {
    const y = year(d.pay)
    amounts.set(y, (amounts.get(y) ?? D(0)).plus(d.usd))
  }
  return Array.from(amounts, ([y, n]) => ({ label: String(y), v: +n })).sort((a, b) =>
    a.label.localeCompare(b.label),
  )
}
// Ordinary Norwegian rates for individuals. After the last known year, keep its
// rate in this illustration only. These rates never change tax return fields.
export const lastKnownTaxYear = 2027
export function shareRate(day: string) {
  const y = year(day)
  if (y < 2014) return 0.28
  if (y < 2016) return 0.27
  if (y === 2016) return 0.2875
  if (y === 2017) return 0.2976
  if (y === 2018) return 0.3059
  if (y < 2022) return 0.3168
  return day < '2022-10-06' ? 0.352 : 0.3784
}
function dividendTax(report: Report, line: Line, net: Decimal) {
  if (report.y !== 2022 || net.isZero()) return net.times(shareRate(report.y + '-12-31'))
  // Approximate the split across the 2022 rate change by weighting each
  // eligible distribution by gross NOK on this specific portion of the lot.
  let gross = D(0),
    weighted = D(0)
  for (const d of report.payouts) {
    if (!entitled(line, d)) continue
    if (!d.gross) return null
    const amount = d.gross.div(d.n)
    gross = gross.plus(amount)
    weighted = weighted.plus(amount.times(shareRate(d[report.dividendDate])))
  }
  return gross.isZero() ? null : net.mul(weighted).div(gross)
}
export function afterTax(
  years: Report[],
  profit: Decimal,
  unitNok: Decimal,
  withheld: Decimal | null,
  includePast = false,
) {
  if (!withheld || !years.length || years.some((r) => r.legacy || r.possibleGap)) return null
  const last = years.at(-1)!
  const rate = shareRate(last.y + '-12-31')
  let dividends = D(0),
    pastGainTax = D(0),
    pastLossRelief = D(0)
  let gainBefore = D(0),
    loss = D(0),
    lossCount = 0,
    gainCount = 0
  let opening = D(0),
    onDividend = D(0),
    onGain = D(0)
  for (const r of years) {
    for (const line of r.lines) {
      let net = line.net
      if (r === last && !line.sale && !line.priorSale) {
        // The hypothetical sale leaves no shares at year end. Allocate the opening
        // balance per lot, first to dividends, then only to positive gains on that lot.
        if (!line.opening || !line.basis || !line.gross) return null
        const used = Decimal.min(line.opening, line.gross)
        const left = line.opening.minus(used)
        net = line.gross.minus(used)
        opening = opening.plus(line.opening)
        onDividend = onDividend.plus(used)
        const diff = unitNok.mul(line.n).minus(line.basis)
        if (diff.gt(0)) {
          gainCount += line.n
          gainBefore = gainBefore.plus(diff)
          onGain = onGain.plus(Decimal.min(left, diff))
        } else if (diff.lt(0)) {
          lossCount += line.n
          loss = loss.minus(diff)
        }
      } else if (line.sale) {
        if (!line.gain || !line.loss) return null
        const saleRate = shareRate(line.sale.day)
        pastGainTax = pastGainTax.plus(line.gain.times(saleRate))
        pastLossRelief = pastLossRelief.plus(line.loss.times(saleRate))
      }
      if (net === null) return null
      const tax = dividendTax(r, line, net)
      if (tax === null) return null
      dividends = dividends.plus(tax)
    }
  }
  const gain = gainBefore.minus(onGain)
  const expired = opening.minus(onDividend).minus(onGain)
  const gainTax = gain.times(rate)
  const lossRelief = loss.times(rate)
  const taxes = withheld
    .plus(dividends)
    .plus(gainTax)
    .plus(includePast ? pastGainTax : 0)
  const relief = lossRelief.plus(includePast ? pastLossRelief : 0)
  const delta = relief.minus(taxes)
  return {
    dividends,
    withheld,
    rate,
    opening,
    onDividend,
    onGain,
    expired,
    gainBefore,
    gain,
    gainCount,
    loss,
    lossCount,
    gainTax,
    lossRelief,
    pastGainTax,
    pastLossRelief,
    taxes,
    relief,
    delta,
    saleTax: gainTax.minus(lossRelief),
    result: profit.plus(delta),
  }
}
