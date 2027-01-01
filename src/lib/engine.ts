import { planSale } from './inventory'
import Decimal from 'decimal.js'
import {
  D,
  end,
  cashPrice,
  exchange,
  market,
  sorted,
  today,
  year,
  type Book,
  type Data,
  type Distribution,
  type Trade,
  type Patch,
} from './model'

type Money = Decimal | null
const times = (a: Money, n: number) => a?.times(n) ?? null
const add = (a: Money, b: Money) => (a && b ? a.plus(b) : null)
const sub = (a: Money, b: Money) => (a && b ? a.minus(b) : null)
export function total(list: Money[]) {
  return list.reduce<Money>(add, D(0))
}
export type Gap = { kind: Patch['kind']; key: string }
export function uniqueGaps(reports: Report[]) {
  return [...new Map(reports.flatMap((r) => r.gaps.map((g) => [g.kind + g.key, g] as const))).values()]
}
export function basis(t: Trade, data: Data): Money {
  if (t.basis) return D(t.basis)
  const usd = t.kind === 'espp' ? market(data.espp[t.day]) : t.price
  const fx = t.fx || exchange(data, t.day)?.rate
  return usd && fx
    ? D(usd)
        .plus(D(t.fee ?? 0).div(t.qty))
        .mul(fx)
    : null
}
type Lot = { t: Trade; n: number; cost: Money; carry: Money; gross: Money; gaps: Gap[] }
export type Payout = Distribution & {
  banks: Map<string, number>
  n: number
  dollars: Decimal
  gross: Money
  fx: ReturnType<typeof exchange>
}
export type Line = {
  buy: Trade
  sale?: Trade
  priorSale?: Trade
  n: number
  basis: Money
  opening: Money
  earned: Money
  gross: Money
  used: Money
  net: Money
  proceeds: Money
  profit: Money
  offset: Money
  gain: Money
  loss: Money
  expired: Money
  closing: Money
}
export function entitled(line: Line, p: Distribution) {
  const sale = line.sale ?? line.priorSale
  return line.buy.day < p.ex && (!sale || sale.day >= p.ex)
}
function settle(lot: Lot, n: number, rate: number | undefined, sale?: Trade, unitProceeds?: Money): Line {
  // Each share carries its own balance. Selling part leaves the rest untouched.
  const opening = lot.carry
  const earned = sale
    ? D(0)
    : rate === undefined
      ? null
      : (add(lot.cost, opening)?.mul(rate).div(100) ?? null)
  const available = add(opening, earned)
  const used = lot.gross?.isZero()
    ? D(0)
    : available && lot.gross
      ? Decimal.min(lot.gross, available)
      : null
  const left = sub(available, used)
  const profit = sale ? sub(unitProceeds ?? null, lot.cost) : D(0)
  const positive = profit ? Decimal.max(0, profit) : null
  const offset = !sale || positive?.isZero() ? D(0) : left && positive ? Decimal.min(left, positive) : null
  const closing = sale ? D(0) : left
  if (!sale) lot.carry = closing
  return {
    buy: lot.t,
    sale,
    n,
    basis: times(lot.cost, n),
    opening: times(opening, n),
    earned: times(earned, n),
    gross: times(lot.gross, n),
    used: times(used, n),
    net: times(sub(lot.gross, used), n),
    proceeds: times(sale ? (unitProceeds ?? null) : D(0), n),
    profit: times(profit, n),
    offset: times(offset, n),
    gain: times(sub(positive, offset), n),
    loss: profit ? Decimal.max(0, profit.neg()).times(n) : null,
    expired: sale ? times(sub(left, offset), n) : D(0),
    closing: times(closing, n),
  }
}
export type Report = {
  y: number
  n: number
  rate?: number
  lines: Line[]
  entitlements: Payout[]
  payouts: Payout[]
  dividendDate: 'ex' | 'pay'
  received: Payout[]
  receivedGross: Money
  gaps: Gap[]
  banks: Map<string, number>
  value: Money
  close?: number
  fx: ReturnType<typeof exchange>
  complete: boolean
  possibleGap: boolean
  legacy: boolean
  gross: Money
  net: Money
  earned: Money
  opening: Money
  used: Money
  offset: Money
  closing: Money
  gain: Money
  loss: Money
  expired: Money
  cost: Money
}
export function appliedShield(report: Pick<Report, 'used' | 'offset'>) {
  return add(report.used, report.offset)
}

export function calculate(book: Book, data: Data, asOf = today) {
  const trades = sorted(book.trades).filter((t) => t.day <= asOf)
  const years: Report[] = []
  if (!trades.length) return years
  const banks = new Map<string, number>()
  const change = (b: string, n: number) => banks.set(b, (banks.get(b) ?? 0) + n)
  let lots: Lot[] = []
  const dividendDate = data.dividendDate ?? 'ex'
  const distributions: (Payout & { per: Money })[] = []
  let at = 0
  let uncertain = false
  for (let y = year(trades[0].day); y <= year(asOf); y++) {
    const rate = data.rates[y]
    const lines: Line[] = [],
      payouts: Payout[] = []
    const issues = new Map<string, Gap>()
    const gap = (g: Gap) => issues.set(g.kind + g.key, g)
    const divs = data.div
      .filter((d) => year(d.ex) === y && d.ex <= asOf)
      .sort((a, b) => a.ex.localeCompare(b.ex))
    let di = 0
    // A deferred dividend belongs to the original shares, even after a partial or full sale.
    const deferred = distributions.filter((p) => year(p[dividendDate]) === y)
    function allocate(lot: Lot, p: Payout & { per: Money }) {
      lot.gross = add(lot.gross, p.per)
      if (!p.fx) lot.gaps.push({ kind: 'fx', key: p.pay })
    }
    for (let i = 0; i < lots.length; i++) {
      lots[i].gross = D(0)
      lots[i].gaps.forEach(gap)
    }
    if (deferred.length) {
      payouts.push(...deferred)
      for (const p of deferred) {
        if (!p.fx) gap({ kind: 'fx', key: p.pay })
        for (const lot of lots) if (lot.t.day < p.ex) allocate(lot, p)
      }
      for (const prior of years) {
        for (const line of prior.lines) {
          if (!line.sale) continue
          const due = deferred.filter((p) => entitled(line, p))
          if (!due.length) continue
          // Shielding expired at sale. Report the dividend without reopening the position.
          const lot: Lot = { t: line.buy, n: line.n, cost: D(0), carry: D(0), gross: D(0), gaps: [] }
          for (const p of due) allocate(lot, p)
          lines.push({ ...settle(lot, lot.n, 0), priorSale: line.sale })
        }
      }
    }
    const nextTrade = () => at < trades.length && year(trades[at].day) === y
    while (nextTrade() || di < divs.length) {
      if (di < divs.length && (!nextTrade() || divs[di].ex <= trades[at].day)) {
        const d = divs[di++]
        const fx = exchange(data, d.pay)
        const per = fx ? D(d.usd).mul(fx.rate) : null
        const n = lots.reduce((sum, lot) => sum + lot.n, 0)
        if (n) {
          const p = {
            ...d,
            per,
            n,
            dollars: D(d.usd).mul(n),
            gross: times(per, n),
            fx,
            banks: new Map(banks),
          }
          distributions.push(p)
          if (year(d[dividendDate]) === y) {
            payouts.push(p)
            if (!fx) gap({ kind: 'fx', key: d.pay })
            for (const lot of lots) allocate(lot, p)
          }
        }
        continue
      }
      const t = trades[at++]
      if (t.kind === 'move') {
        change(t.bank, -t.qty)
        change(t.to!, t.qty)
        continue
      }
      if (t.kind !== 'sale') {
        change(t.bank, t.qty)
        const gaps: Gap[] = []
        if (!t.basis) {
          if (t.kind === 'espp' && !market(data.espp[t.day])) gaps.push({ kind: 'espp', key: t.day })
          if (!t.fx && !exchange(data, t.day)) gaps.push({ kind: 'fx', key: t.day })
        }
        gaps.forEach(gap)
        lots.push({ t, n: t.qty, cost: basis(t, data), gross: D(0), carry: D(0), gaps })
        continue
      }
      change(t.bank, -t.qty)
      const fx = t.fx || exchange(data, t.day)?.rate
      const proceeds = fx
        ? D(t.price!)
            .minus(D(t.fee ?? 0).div(t.qty))
            .mul(fx)
        : null
      if (!fx) gap({ kind: 'fx', key: t.day })
      for (const { lot: l, n: sold } of planSale(lots, t.qty, t.picks).parts) {
        lines.push(settle(l, sold, rate, t, proceeds))
        l.n -= sold
      }
      lots = lots.filter((l) => l.n)
    }
    let n = 0
    for (let i = 0; i < lots.length; i++) {
      const l = lots[i]
      n += l.n
      if (rate === undefined && y >= 2006) {
        const g: Gap = { kind: 'rates', key: String(y) }
        gap(g)
        l.gaps.push(g)
      }
      lines.push(settle(l, l.n, y < 2006 ? 0 : rate))
    }
    const completed = end(y) < asOf
    const close = data.end[y]?.close
    const next = y + 1 + '-01-01'
    const fx = completed || close ? exchange(data, data.fx[next] ? next : end(y)) : null
    if (n && completed && !close) gap({ kind: 'end', key: String(y) })
    if (n && completed && !fx) gap({ kind: 'fx', key: end(y) })
    const value = n === 0 ? D(0) : close && fx ? D(close).mul(fx.rate).mul(n) : null
    const sum = (
      k:
        | 'gross'
        | 'net'
        | 'earned'
        | 'opening'
        | 'used'
        | 'offset'
        | 'closing'
        | 'gain'
        | 'loss'
        | 'expired',
    ) => total(lines.map((l) => l[k]))
    // Missing an entire payout can otherwise look just like a dividend of zero.
    const expected = y >= 2020 ? 4 : y >= 2010 ? 2 : y >= 2005 ? 1 : 0
    if (completed && divs.length < expected && lines.length) uncertain = true
    const legacy = lines.some((l) => l.buy.day < '2009-09-01')
    const received = distributions.filter((p) => year(p.pay) === y && p.pay <= asOf)
    years.push({
      y,
      n,
      lines,
      entitlements: distributions.filter((p) => year(p.ex) === y),
      rate,
      payouts,
      dividendDate,
      received,
      receivedGross: total(received.map((p) => p.gross)),
      gaps: [...issues.values()],
      banks: new Map(banks),
      value,
      close,
      fx,
      complete: completed && !issues.size && !uncertain && !legacy,
      possibleGap: uncertain,
      legacy,
      gross: sum('gross'),
      net: sum('net'),
      earned: sum('earned'),
      opening: sum('opening'),
      used: sum('used'),
      offset: sum('offset'),
      closing: sum('closing'),
      gain: sum('gain'),
      loss: sum('loss'),
      expired: sum('expired'),
      cost: total(lines.filter((l) => !l.sale && !l.priorSale).map((l) => l.basis)),
    })
    if (!n) uncertain = false
  }
  return years
}

// Keep total cash flows separate from the per-share tax basis.
export function cashAmount(t: Trade, data: Data) {
  if (t.kind === 'rsu' || t.kind === 'move') return D(0)
  const price = cashPrice(t, data)
  const fx = t.fx ?? exchange(data, t.day)?.rate
  if (!price || !fx) return null
  const amount = price.mul(t.qty)
  return (t.kind === 'sale' ? amount.minus(t.fee ?? 0) : amount.plus(t.fee ?? 0)).mul(fx)
}
export function esppSaving(t: Trade, data: Data) {
  const fx = t.fx ?? exchange(data, t.day)?.rate
  const quote = market(data.espp[t.day])
  const price = cashPrice(t, data)
  return quote && price && fx ? D(quote).minus(price).mul(t.qty).mul(fx) : null
}
export function esppSummary(book: Book, data: Data) {
  let n = 0,
    missing = 0,
    estimates = 0,
    total = D(0)
  for (const t of book.trades) {
    if (t.kind !== 'espp') continue
    n++
    if (!t.price) estimates++
    const saving = esppSaving(t, data)
    if (saving == null) missing++
    else total = total.plus(saving)
  }
  return { n, missing, estimates, total: missing ? null : total }
}
export function returnEstimate(
  book: Book,
  data: Data,
  years: Report[],
  marketValue: number | Decimal | null,
) {
  let paid = D(0),
    received = D(0)
  for (const t of book.trades) {
    const amount = cashAmount(t, data)
    if (!amount) return null
    if (t.kind === 'sale') received = received.plus(amount)
    else paid = paid.plus(amount)
  }
  const dividends = total(years.map((y) => y.receivedGross))
  if (marketValue === null || !dividends || years.some((y) => y.possibleGap || y.legacy)) return null
  const discount = esppSummary(book, data)
  const profit = received.plus(dividends).plus(marketValue).minus(paid)
  return {
    estimates: discount.estimates,
    discount,
    paid,
    fullPrice: add(paid, discount.total),
    withoutDiscount: sub(profit, discount.total),
    received,
    dividends,
    profit,
  }
}
