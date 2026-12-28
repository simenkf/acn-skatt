import { tr, translatedLabels, language } from './i18n'
import { remaining } from './inventory'
import { z } from 'zod'
import Decimal from 'decimal.js'
import stocks from '../../data/acn.json'
import history from '../../data/acn-history.json'
import usd from '../../data/usd.json'
import dividends from '../../data/utbytter.json'
import rates from '../../data/renter.json'

Decimal.set({ precision: 40 })
export const D = (v: Decimal.Value) => new Decimal(v)
export function osloDay(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Oslo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}
export const today = osloDay()
export const year = (d: string) => Number(d.slice(0, 4))
export const nowYear = year(today)
export const date = (d?: string) =>
  d
    ? d
        .split('-')
        .reverse()
        .join(language.value === 'en' ? '/' : '.')
    : '–'
export const end = (y: number) => y + '-12-31'
export const amount = (v: unknown) => {
  if (v === null || v === undefined || String(v).trim() === '') return undefined
  const s = String(v).replace(/\s/g, '').replace(',', '.')
  return /^\d+(\.\d{1,10})?$/.test(s) ? Number(s) : NaN
}
// Reject separators in share counts. 1.000 can mean one or one thousand.
export const quantity = (v: unknown) => (/[.,]/.test(String(v ?? '')) ? NaN : amount(v))
export function fmt(v: number | Decimal | null | undefined, places = 2, min = places) {
  if (v == null || !Number.isFinite(+v)) return '–'
  return Number(v).toLocaleString(language.value === 'en' ? 'en-GB' : 'nb-NO', {
    minimumFractionDigits: min,
    maximumFractionDigits: places,
  })
}
export const kr = (n: number | Decimal | null | undefined, p = 0) =>
  n == null ? '–' : fmt(n, p) + (language.value === 'en' ? ' NOK' : ' kr')
export const money = (n: number | Decimal | null | undefined) => (n == null ? '–' : '$' + fmt(n, 4, 2))
export const types = translatedLabels({
  espp: 'ESPP',
  buy: 'Ordinært kjøp',
  reinvest: 'Reinvestering',
  sale: 'Salg',
  move: 'Flytting',
  veip: 'VEIP',
  rsu: 'RSU',
})
export const banks = [
  'UBS',
  'Nordnet',
  'DNB',
  'Nordea',
  'Saxo Bank',
  'Pareto Securities',
  'Interactive Brokers',
  'SpareBank 1',
]
export const rounds = [
  '2002-03-31',
  '2002-09-30',
  ...Array.from({ length: nowYear - 2002 }, (_, i) => [2003 + i + '-05-01', 2003 + i + '-11-01']).flat(),
]
  .filter((d) => d <= today)
  .reverse()
const value = z.number().positive().max(1e10)
const nonneg = z.number().min(0).max(1e10)
const day = z.iso.date().refine((s) => s >= '2002-01-01' && s <= today)
const bank = z.string().trim().min(1).max(60)
const txSchema = z.strictObject({
  id: z.string().min(1).max(90),
  kind: z.enum(['espp', 'buy', 'reinvest', 'sale', 'move', 'veip', 'rsu']),
  day,
  qty: z.number().int().positive().max(1e8),
  bank,
  to: bank.optional(),
  price: value.optional(),
  basis: value.optional(),
  fx: value.optional(),
  fee: nonneg.optional(),
  picks: z
    .array(z.strictObject({ id: z.string().min(1).max(90), qty: z.number().int().positive().max(1e8) }))
    .min(1)
    .max(50000)
    .optional(),
  note: z.string().max(500).optional(),
})
export type Trade = z.infer<typeof txSchema>
export type Kind = Trade['kind']
export const isBuyKind = (kind: Kind) => kind !== 'move' && kind !== 'sale'
export const isBuy = (t: Trade) => isBuyKind(t.kind)
export const order = (a: Trade, b: Trade) => a.day.localeCompare(b.day)
export const sorted = (tx: Trade[]) => [...tx].sort(order)
export const key = () =>
  crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
export const bookSchema = z.strictObject({
  format: z.literal('acn-skatt'),
  version: z.literal(1),
  trades: z.array(txSchema).max(50000),
  certificates: z
    .array(
      z
        .strictObject({ bank, from: day, until: z.iso.date().optional(), active: day.optional() })
        .refine((c) => !c.active || c.active >= c.from, { path: ['active'] })
        .refine((c) => (c.until ?? validUntil(c.from)) >= (c.active ?? c.from), { path: ['until'] })
        .transform((c) =>
          c.active
            ? { bank: c.bank, from: c.active, until: c.until ?? validUntil(c.from) }
            : { bank: c.bank, from: c.from, ...(c.until ? { until: c.until } : {}) },
        ),
    )
    .max(200),
  skipped: z.array(day).max(300).optional(),
  dividendBanks: z
    .record(
      day,
      z
        .array(z.strictObject({ bank, qty: z.number().int().positive() }))
        .min(1)
        .max(500)
        .refine((rows) => new Set(rows.map((r) => r.bank)).size === rows.length),
    )
    .optional(),
})
export type Book = z.infer<typeof bookSchema>
export const blank = (): Book => ({
  format: 'acn-skatt',
  version: 1,
  trades: [],
  certificates: [],
})
export const validUntil = (from: string) => end(year(from) + 5)
export function validate(book: Book): Book {
  const result = bookSchema.safeParse(book)
  if (!result.success)
    throw Error(tr('Kontroller filversjon, gyldige datoer, antall hele aksjer og beløp i porteføljen.'))
  const ids = new Set<string>()
  let n = 0
  for (const t of sorted(result.data.trades)) {
    if (ids.has(t.id)) throw Error(tr('Filen har flere transaksjoner med samme ID.'))
    ids.add(t.id)
    if (t.kind === 'move') {
      if (!t.to || t.bank === t.to || t.qty > n)
        throw Error(tr('Angi to ulike banker og et antall du eier på flyttedagen.'))
      continue
    }
    if (['sale', 'buy', 'veip', 'reinvest'].includes(t.kind) && !t.price)
      throw Error(tr('Fyll ut faktisk pris per aksje i USD.'))
    if (t.kind === 'rsu' && !t.basis)
      throw Error(tr('RSU krever dokumentert inngangsverdi i NOK per aksje.'))
    if (isBuy(t) && year(t.day) < 2006 && !t.basis)
      throw Error(
        tr('Før 2006 må du angi dokumentert inngangsverdi per aksje ved overgangen til aksjonærmodellen.'),
      )
    n += t.kind === 'sale' ? -t.qty : t.qty
    if (n < 0)
      throw Error(
        tr('Salget ') +
          date(t.day) +
          tr(' overstiger beholdningen med ') +
          -n +
          tr(' aksjer. Kontroller også senere salg.'),
      )
  }
  if (result.data.trades.some((t) => t.picks)) {
    if (result.data.trades.some((t) => t.picks && t.kind !== 'sale'))
      throw Error(tr('Bare salg kan ha en transjefordeling.'))
    remaining(sorted(result.data.trades))
  }
  return result.data
}
export type Distribution = { ex: string; pay: string; declared: string; usd: number }
export type Price = { date: string; close: number; low?: number; high?: number; fmv?: number }
type Prices = Record<string, Price>
type Numbers = Record<string, number>
export type Data = {
  espp: Prices
  end: Prices
  history: Numbers
  latest: Price
  fx: Numbers
  rates: Numbers
  div: Distribution[]
}
export const base: Data = { ...stocks, history, fx: usd, rates, div: dividends }
export const lastFX = Object.keys(base.fx).at(-1)!
export type Patch = {
  kind: 'espp' | 'end' | 'fx' | 'rates' | 'div'
  key: string
  value: number
  div?: Distribution
  compare?: boolean
}
export const labels = translatedLabels({
  espp: 'Markedsverdi ved ESPP',
  end: 'Sluttkurs ved årsskiftet',
  fx: 'USD/NOK',
  rates: 'Skjermingsrente',
  div: 'Utbytte',
})
export function patched(changes: Patch[]): Data {
  if (!changes.length) return base
  const x = structuredClone(base)
  for (const c of changes) {
    switch (c.kind) {
      case 'espp':
        x.espp[c.key] = { ...x.espp[c.key], date: x.espp[c.key]?.date ?? c.key, fmv: c.value }
        break
      case 'end':
        if (x.end[c.key]) x.history[x.end[c.key].date] = c.value
        x.end[c.key] = { date: end(+c.key), close: c.value }
        break
      case 'div':
        x.div = x.div.filter((d) => d.ex !== c.key && d.ex !== c.div!.ex).concat({ ...c.div! })
        break
      default:
        x[c.kind][c.key] = c.value
    }
  }
  x.div.sort((a, b) => a.ex.localeCompare(b.ex))
  return x
}
// Do not infer Friday's rate for an ordinary Monday if a refresh failed.
// Gregorian Easter (Meeus/Jones/Butcher), then the movable Norwegian holidays.
function closed(d: string) {
  const weekday = new Date(d + 'T12:00:00Z').getUTCDay()
  if (
    weekday === 0 ||
    weekday === 6 ||
    ['01-01', '05-01', '05-17', '12-24', '12-25', '12-26'].includes(d.slice(5))
  )
    return true
  const y = year(d)
  const f = Math.floor
  const a = y % 19,
    b = f(y / 100),
    c = y % 100
  const h = (19 * a + b - f(b / 4) - f((b - f((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * f(c / 4) - h - (c % 4)) % 7
  const n = h + l - 7 * f((a + 11 * h + 22 * l) / 451) + 114
  const easter = Date.UTC(y, f(n / 31) - 1, (n % 31) + 1)
  return [-3, -2, 1, 39, 50].includes((Date.parse(d) - easter) / 86400000)
}
export function exchange(data: Data, d: string) {
  if (!Number.isFinite(Date.parse(d))) return null
  for (let i = 0; i <= 6; i++) {
    const k = i === 0 ? d : new Date(Date.parse(d) - i * 86400000).toISOString().slice(0, 10)
    if (data.fx[k]) return { date: k, rate: data.fx[k] }
    if (!closed(k)) return null
  }
  return null
}
export function market(p?: Price) {
  if (p?.fmv) return p.fmv
  return p?.low && p.high ? D(p.low).plus(p.high).div(2).toNumber() : undefined
}
// The plan gives a 15 % discount when the price paid is not registered.
export const esppPrice = (quote: number) => D(quote).times('0.85')
export function demo(): Book {
  const b = blank()
  for (let y = 2018; y <= 2025; y++) {
    for (const m of ['05', '11'])
      b.trades.push({
        id: key(),
        day: y + '-' + m + '-01',
        bank: 'UBS',
        kind: 'espp',
        qty: 5 + ((y * 3 + Number(m)) % 8),
      })
  }
  b.trades.push(
    { id: key(), kind: 'buy', day: '2023-03-08', qty: 10, bank: 'Nordnet', price: 264, fee: 5 },
    { id: key(), kind: 'sale', day: '2025-06-05', qty: 14, bank: 'UBS', price: 317, fee: 8 },
  )
  b.certificates = [{ from: '2023-01-10', bank: 'UBS' }]
  return b
}
