import Decimal from 'decimal.js'
import { planSale } from './inventory'
import { D, esppPrice, exchange, market, sorted, type Book, type Data, type Trade } from './model'

// What the owner actually paid per share, fees included. RSUs arrive without a cash outlay.
export function outlay(t: Trade, data: Data) {
  if (t.kind === 'rsu') return { usd: D(0), nok: D(0) }
  const quote = t.kind === 'espp' ? market(data.espp[t.day]) : undefined
  const price = t.price ? D(t.price) : quote ? esppPrice(quote) : null
  const usd = price?.plus(D(t.fee ?? 0).div(t.qty)) ?? null
  const rate = t.fx ?? exchange(data, t.day)?.rate
  return { usd, nok: usd && rate ? usd.times(rate) : null }
}
export type TimelinePoint = {
  date: string
  n: number
  nok: Decimal | null
  usd: Decimal
  paidNok: Decimal | null
  paidUsd: Decimal | null
  bought: number
  sold: number
}
export type Interval = 'day' | 'week' | 'month'
const monday = (day: string) => {
  const t = Date.parse(day)
  return t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000
}
// Keep the last trading day of each period, at the finest interval that stays readable.
function thin(days: string[]): { interval: Interval; days: string[] } {
  if (days.length <= 270) return { interval: 'day', days }
  const last = (period: (d: string) => string | number) =>
    days.filter((d, i) => i === days.length - 1 || period(d) !== period(days[i + 1]))
  const weeks = last(monday)
  return weeks.length <= 270
    ? { interval: 'week', days: weeks }
    : { interval: 'month', days: last((d) => d.slice(0, 7)) }
}
const held = (book: Book) => sorted(book.trades).filter((t) => t.kind !== 'move')
export const yearsBefore = (day: string, years: number) => +day.slice(0, 4) - years + day.slice(4)

// Zero years means the whole period of ownership.
export function timeline(book: Book, data: Data, years = 0) {
  const trades = held(book)
  if (!trades.length) return { interval: 'day' as Interval, points: [] }
  const latest = data.latest.date
  const start = years ? yearsBefore(latest, years) : ''
  const from = start > trades[0].day ? start : trades[0].day
  const { interval, days } = thin([
    ...Object.keys(data.history).filter((d) => d >= from && d < latest),
    latest,
  ])
  let open: { t: Trade; n: number; cost: ReturnType<typeof outlay> }[] = []
  let at = 0,
    n = 0,
    paidNok: Decimal | null = D(0),
    paidUsd: Decimal | null = D(0)
  const paid = (k: 'usd' | 'nok') =>
    open.reduce<Decimal | null>(
      (sum, l) => (sum && l.cost[k] ? sum.plus(l.cost[k].times(l.n)) : null),
      D(0),
    )
  const points = days.map((date): TimelinePoint => {
    // The current holding also includes trades made after the latest known price.
    const until = date === latest ? '9999-12-31' : date
    const before = at
    let bought = 0,
      sold = 0
    for (; at < trades.length && trades[at].day <= until; at++) {
      const t = trades[at]
      const visible = t.day >= from
      if (t.kind !== 'sale') {
        if (visible) bought += t.qty
        open.push({ t, n: t.qty, cost: outlay(t, data) })
        continue
      }
      if (visible) sold += t.qty
      for (const { lot, n } of planSale(open, t.qty, t.picks).parts) lot.n -= n
      open = open.filter((l) => l.n)
    }
    if (at !== before) {
      n = open.reduce((sum, l) => sum + l.n, 0)
      paidNok = paid('nok')
      paidUsd = paid('usd')
    }
    const usd = D(date === latest ? data.latest.close : data.history[date]).times(n)
    const fx = n ? exchange(data, date)?.rate : 0
    return { date, n, usd, nok: fx === undefined ? null : usd.times(fx), paidNok, paidUsd, bought, sold }
  })
  return { interval, points }
}
