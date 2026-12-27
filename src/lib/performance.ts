import Decimal from 'decimal.js'
import { D, esppPrice, exchange, market, sorted, year, type Book, type Data, type Trade } from './model'
import { planSale, type Choice } from './inventory'
import type { Report } from './engine'

// Measure price at purchase FX. The FX component therefore includes the cross-term.
export function attribution(book: Book, data: Data) {
  let price = D(0),
    fx = D(0),
    awards = D(0),
    fees = D(0)
  let open: { n: number; usd: Decimal.Value; rate: number; t: Trade }[] = []
  function exit(n: number, usd: number, rate: number, picks?: Choice[]) {
    for (const { lot, n: x } of planSale(open, n, picks).parts) {
      price = price.plus(D(usd).minus(lot.usd).mul(lot.rate).mul(x))
      fx = fx.plus(D(rate).minus(lot.rate).mul(usd).mul(x))
      lot.n -= x
    }
    open = open.filter((lot) => lot.n > 0)
  }
  for (const t of sorted(book.trades)) {
    if (t.kind === 'move') continue
    const rate = t.fx ?? exchange(data, t.day)?.rate
    if (!rate) return
    if (t.kind === 'rsu') {
      awards = awards.plus(D(t.basis!).mul(t.qty))
      open.push({ t, n: t.qty, usd: D(t.basis!).div(rate), rate })
      continue
    }
    const usd = t.kind === 'espp' ? market(data.espp[t.day]) : t.price
    if (!usd) return
    fees = fees.minus(D(t.fee ?? 0).mul(rate))
    if (t.kind === 'sale') exit(t.qty, usd, rate, t.picks)
    else open.push({ t, n: t.qty, usd, rate })
  }
  if (open.length) {
    const rate = exchange(data, data.latest.date)?.rate
    if (!rate) return
    exit(
      open.reduce((sum, l) => sum + l.n, 0),
      data.latest.close,
      rate,
    )
  }
  return { price, fx, awards, fees }
}
export function yearChange(book: Book, data: Data, years: Report[], endValue: Decimal | null) {
  const last = years.at(-1)
  if (!last) return
  const prev = years.at(-2),
    y = last.y
  let shares = 0,
    sales = 0,
    cost = D(0),
    received = D(0)
  let known = true
  for (const t of book.trades) {
    if (year(t.day) !== y || t.kind === 'move') continue
    if (t.kind === 'sale') sales += t.qty
    else shares += t.qty
    if (t.kind === 'rsu') continue
    const fx = t.fx ?? exchange(data, t.day)?.rate
    const quote = t.kind === 'espp' ? market(data.espp[t.day]) : 0
    const price = t.price ?? (quote ? esppPrice(quote) : null)
    if (!fx || !price) {
      known = false
      continue
    }
    const sum = D(price).mul(t.qty)
    if (t.kind === 'sale') received = received.plus(sum.minus(t.fee ?? 0).mul(fx))
    else cost = cost.plus(sum.plus(t.fee ?? 0).mul(fx))
  }
  const start = prev ? prev.value : D(0)
  const profit =
    known && start && endValue && last.gross
      ? endValue.minus(start).minus(cost).plus(received).plus(last.gross)
      : null
  return {
    initial: prev?.n ?? 0,
    shares,
    sales,
    now: last.n,
    start,
    cost: known ? cost : null,
    received: known ? received : null,
    profit,
    gross: last.gross,
    y,
  }
}
