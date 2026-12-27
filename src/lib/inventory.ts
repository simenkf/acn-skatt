import { tr } from './i18n'
import type { Trade, Book } from './model'
type Holding = { t: Trade; n: number }
export type Choice = { id: string; qty: number }
// Only purchases on the first partly sold acquisition day are interchangeable.
export function planSale<T extends Holding>(open: T[], qty: number, picks?: Choice[]) {
  const parts: { lot: T; n: number }[] = []
  let tied: T[] = [],
    needed = 0
  const byId = picks ? new Map(picks.map((p) => [p.id, p.qty])) : undefined
  let left = qty
  for (let i = 0; left > 0 && i < open.length;) {
    const start = i,
      day = open[i].t.day
    let count = 0
    while (i < open.length && open[i].t.day === day) count += open[i++].n
    const group = open.slice(start, i)
    if (count > left && group.length > 1) {
      tied = group
      needed = left
    }
    for (const lot of group) {
      const n = tied.length && byId ? (byId.get(lot.t.id) ?? 0) : Math.min(left, lot.n)
      if (!Number.isInteger(n) || n < 0 || n > lot.n || n > left)
        throw Error(tr('Kontroller fordelingen av aksjer kjøpt samme dag.'))
      if (n) parts.push({ lot, n })
      left -= n
    }
    if (tied.length && left) break
  }
  if (
    picks &&
    (left ||
      !needed ||
      byId?.size !== picks.length ||
      tied.filter((l) => byId?.has(l.t.id)).length !== picks.length)
  )
    throw Error(tr('Et tidligere valg for kjøp samme dag passer ikke lenger. Kontroller salget først.'))
  if (left) throw Error(tr('Salget overstiger beholdningen.'))
  return { parts, tied, needed }
}
export function remaining(trades: Trade[]) {
  let open: Holding[] = []
  for (const t of trades) {
    if (t.kind === 'move') continue
    if (t.kind !== 'sale') {
      open.push({ t, n: t.qty })
      continue
    }
    for (const { lot, n } of planSale(open, t.qty, t.picks).parts) lot.n -= n
    open = open.filter((l) => l.n)
  }
  return open
}
export function bankHistory(trades: Trade[]) {
  const balances = new Map<string, number>()
  const issues: { t: Trade; missing: number }[] = []
  for (const t of trades) {
    const n = (balances.get(t.bank) ?? 0) + (t.kind === 'sale' || t.kind === 'move' ? -t.qty : t.qty)
    balances.set(t.bank, n)
    if (n < 0 && (t.kind === 'sale' || t.kind === 'move')) issues.push({ t, missing: -n })
    if (t.kind === 'move') balances.set(t.to!, (balances.get(t.to!) ?? 0) + t.qty)
  }
  return { balances, issues }
}
export const bankNames = (book: Book) =>
  Array.from(new Set(book.trades.flatMap((t) => [t.bank, ...(t.to ? [t.to] : [])])))
