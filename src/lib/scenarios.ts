import Decimal from 'decimal.js'
import { calculate, total } from './engine'
import { shareRate } from './estimates'
import { outlay } from './timeline'
import { D, end, nowYear, today, year, type Book, type Data, type Trade } from './model'

// Only a local snapshot sees the assumed price, rate, future cash flows and synthetic sale.
export function saleScenario(
  book: Book,
  data: Data,
  order: Trade,
  assumedRate: number,
  announced: boolean,
) {
  const y = year(order.day)
  const fx = { ...data.fx }
  const div = data.div.filter((d) => d.pay <= today || ((d.ex <= today || announced) && d.ex <= order.day))
  const future = div.filter((d) => d.pay > today)
  for (const d of future) fx[d.pay] = fx[d.pay] ?? order.fx!
  const reference = { ...data, fx, div, rates: { ...data.rates, [nowYear]: assumedRate } }
  const years = calculate({ ...book, trades: [...book.trades, order] }, reference, end(y))
  const r = years.at(-1)!
  const lines = r.lines.filter((l) => l.sale === order)
  if (!lines.length || years.some((a) => a.legacy || (a.possibleGap && a.y < nowYear))) return null
  const proceeds = total(lines.map((l) => l.proceeds))
  const gain = total(lines.map((l) => l.gain))
  const loss = total(lines.map((l) => l.loss))
  const used = total(lines.map((l) => l.offset))
  const expired = total(lines.map((l) => l.expired))
  if (!proceeds || !gain || !loss || !used || !expired) return null
  const tax = gain.minus(loss).times(shareRate(order.day))
  // Do not forecast new shielding on the remaining shares for a year beyond the comparison.
  const remaining = total(
    r.lines
      .filter((l) => !l.sale && !l.priorSale)
      .map((l) => (l.opening && l.gross ? Decimal.max(0, l.opening.minus(l.gross)) : null)),
  )
  return {
    day: order.day,
    lines,
    proceeds,
    gain,
    loss,
    used,
    expired,
    tax,
    after: proceeds.minus(tax),
    n: r.n,
    remaining,
    future,
  }
}

// Sell everything today at one price, then read the result of each purchase separately.
export function saleByLot(book: Book, data: Data, price: number, fx: number) {
  const qty = book.trades.reduce(
    (n, t) => n + (t.kind === 'move' ? 0 : t.kind === 'sale' ? -t.qty : t.qty),
    0,
  )
  if (!qty) return null
  const order: Trade = { id: 'scenario', kind: 'sale', day: today, bank: '', qty, price, fx }
  const lines = saleScenario(book, data, order, 0, false)?.lines
  return (
    lines?.map((l) => {
      const shield = l.opening!.minus(l.used!)
      return {
        buy: l.buy,
        n: l.n,
        value: l.proceeds!,
        basis: l.basis!,
        paid: l.buy.kind === 'rsu' ? null : (outlay(l.buy, data).nok?.times(l.n) ?? null),
        shield,
        tax: l.gain!.minus(l.loss!).times(shareRate(today)),
        status: l.loss!.gt(0) ? 'loss' : l.gain!.gt(0) ? 'gain' : 'free',
        lossBelow: l.basis!.div(l.n).div(fx),
        taxAbove: l.basis!.plus(shield).div(D(l.n).times(fx)),
      }
    }) ?? null
  )
}
