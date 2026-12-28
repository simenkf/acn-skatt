import type Decimal from 'decimal.js'
import {
  date,
  fmt,
  kr,
  money,
  types,
  market,
  exchange,
  type Book,
  type Data,
  type Trade,
  type Patch,
} from './model'
import { appliedShield, entitled, esppSaving, esppSummary, total, type Report, type Payout } from './engine'
import { taxTotals, type Deduction } from './estimates'
import { tr, translatedLabels } from './i18n'

export const names = translatedLabels({
  applied: 'Anvendt skjerming',
  used: 'Brukt på utbytte',
  gross: 'Brutto utbytte',
  net: 'Utbytte etter skjerming',
  usd: 'Brutto utbytte i USD',
  opening: 'Fremført fra tidligere år',
  earned: 'Årets nye skjerming',
  available: 'Tilgjengelig totalt',
  offset: 'Brukt på gevinst',
  expired: 'Bortfalt ved salg',
  closing: 'Til neste år',
  gain: 'Gevinst etter skjerming',
  loss: 'Tap',
  cost: 'Inngangsverdi i behold',
  n: 'Antall aksjer',
  value: 'Formuesverdi',
  paid: 'Anslått betalt kildeskatt',
  saved: 'Spart med V2A',
  discount: 'Anslått ESPP-rabatt',
})
export type Metric = keyof typeof names
export const explanations: Record<Metric, string> = translatedLabels({
  applied:
    'Vi summerer skjermingen som er brukt på utbytte og gevinst for hver aksje. Ubrukt skjerming er ikke med.',
  used: 'For hver aksje bruker vi det laveste av brutto utbytte og tilgjengelig skjerming. Åpne et kjøp for å se utbetalingene og kursene.',
  gross:
    'Vi ganger antall aksjer før ex-dato med satsen i USD og dollarkursen for hver utbetaling. Kildeskatt er ikke trukket fra.',
  usd: 'Antall aksjer før ex-dato ganger utbytte per aksje, summert for alle utbetalingene.',
  net: 'Brutto utbytte minus skjerming brukt på utbytte. Hver aksje bruker bare sin egen skjerming.',
  opening:
    'Skjermingen som var igjen ved forrige årsskifte følger de samme aksjene. Nye kjøp starter med null.',
  earned:
    'For aksjer i behold ved årsslutt ganger vi inngangsverdi pluss ubrukt skjerming fra tidligere år med årets rente.',
  available:
    'Fremført skjerming pluss årets nye skjerming. Bare renten av det fremførte beløpet inngår i årets nye skjerming.',
  offset: 'Etter utbytte kan resten av skjermingen redusere gevinsten på de solgte aksjene, ned til null.',
  expired: 'Når en aksje selges, faller skjerming som ikke ble brukt på utbytte eller gevinst bort.',
  closing: 'Tilgjengelig skjerming minus det som er brukt på utbytte og gevinst eller falt bort ved salg.',
  gain: 'For hver solgte aksje trekker vi inngangsverdien og brukt skjerming fra netto salgsbeløp. Vi summerer bare positive gevinster.',
  loss: 'Vi summerer tap der netto salgsbeløp er lavere enn inngangsverdien. Skjerming øker ikke et tap.',
  cost: 'Inngangsverdien til aksjene du har igjen. På ESPP-kjøp bruker vi markedsverdi før rabatt eller din egen dokumenterte inngangsverdi.',
  n: 'Inngående beholdning pluss kjøp og overføringer inn, minus salg og overføringer ut, fordelt på bank.',
  value: 'Aksjer ved årsslutt ganger sluttkurs og USD/NOK. Beløpet er før eventuell verdsettingsrabatt.',
  paid: 'Vi summerer anslått trekk per bank og omregner hver utbetaling til NOK. Kontroller trekket mot bankens oppgave.',
  saved:
    'For utbetalinger med V2A viser vi differansen mellom trekk uten fritak og trekket etter fritak, omregnet til NOK.',
  discount:
    'Markedspris minus betalt pris, ganget med antall og USD/NOK. Mangler betalt pris, anslår vi 15 % rabatt.',
})
type Amount = Decimal | null | number
export type TraceRow = { title: string; subtitle: string; amount: Amount; details: () => Part[] }
type Part = { label: string; value: string; source?: string }
type Inputs = {
  report: Report
  previous?: Report
  years: Report[]
  payments: Deduction[]
  data: Data
  book: Book
  changes: Patch[]
}

const shares = (n: number) => fmt(n, 0) + (n === 1 ? tr(' aksje') : tr(' aksjer'))
export const displayed = (n: Amount, m: Metric) =>
  m === 'n' ? shares(Number(n)) : m === 'usd' ? money(n) : kr(n, 2)
const part = (label: string, value: string, source?: string): Part => ({ label, value, source })
const own = () => tr('Egen registrering')
const calc = () => tr('Beregnet')
const temp = () => tr('Kun i økten')
const purchase = (t: Trade) => date(t.day) + ' · ' + types[t.kind] + ' · ' + t.bank
const fxText = (fx: Payout['fx']) =>
  fx ? 'USD/NOK ' + fmt(fx.rate, 6, 4) + ' · ' + date(fx.date) : 'USD/NOK –'

// The value on the card and the amount of each row come from the same report.
// Details are resolved only for an expanded row, even with a long transaction history.
export function trace(m: Metric, context: Inputs): { amount: Amount; rows: TraceRow[] } {
  const { report: r, data, book, changes, years, payments } = context
  const source = (kind: Patch['kind'], key?: string) =>
    key && changes.some((c) => c.kind === kind && (c.key === key || c.div?.ex === key))
      ? temp()
      : tr('Fellesdata')
  const rate = (t: Trade) => {
    const fx = exchange(data, t.day)
    return t.fx
      ? part('USD/NOK', fmt(t.fx, 8, 4), own())
      : part('USD/NOK · ' + date(fx?.date), fmt(fx?.rate, 6, 4), source('fx', fx?.date))
  }
  const price = (t: Trade) => {
    const p = data.espp[t.day]
    if (t.kind !== 'espp') return part(tr('Pris per aksje'), money(t.price), own())
    const range = !p?.fmv && p?.high && p.low ? '(' + money(p.high) + ' + ' + money(p.low) + ') ÷ 2 = ' : ''
    return part(tr('Markedspris') + ' · ' + date(p?.date), range + money(market(p)), source('espp', t.day))
  }
  const dividend = (p: Payout, n: number): Part[] => [
    part(
      date(p.pay) + ' · ' + tr('Ex-dato') + ' ' + date(p.ex),
      fmt(n, 0) + ' × ' + money(p.usd),
      source('div', p.ex),
    ),
    part(fxText(p.fx), kr(p.gross?.div(p.n).mul(n), 2), source('fx', p.fx?.date)),
  ]
  if (m === 'discount') {
    return {
      amount: esppSummary(book, data).total,
      rows: book.trades
        .filter((t) => t.kind === 'espp')
        .map((t) => ({
          title: purchase(t),
          subtitle: shares(t.qty),
          amount: esppSaving(t, data),
          details: () => [
            price(t),
            part(
              tr('Betalt per aksje'),
              t.price ? money(t.price) : tr('85 % av markedspris'),
              t.price ? own() : tr('Anslag'),
            ),
            rate(t),
          ],
        })),
    }
  }
  if (m === 'paid' || m === 'saved' || m === 'gross' || m === 'usd') {
    const tax = taxTotals(payments)
    const amount =
      m === 'paid'
        ? tax.nok
        : m === 'saved'
          ? tax.savedNok
          : m === 'gross'
            ? total(payments.map((d) => d.p.gross))
            : total(payments.map((d) => d.p.dollars))
    return {
      amount,
      rows: payments.map((d) => {
        const p = d.p
        return {
          title: date(p.pay),
          subtitle: shares(p.n) + ' × ' + money(p.usd),
          amount: m === 'paid' ? d.paidNok : m === 'saved' ? d.savedNok : m === 'usd' ? p.dollars : p.gross,
          details: () => {
            const parts = dividend(p, p.n)
            if (m === 'gross' || m === 'usd') {
              const lots =
                years
                  .find((y) => y.payouts.some((item) => item.ex === p.ex))
                  ?.lines.filter((l) => entitled(l, p)) ?? []
              const counts = new Map<Trade, number>()
              for (const l of lots) counts.set(l.buy, (counts.get(l.buy) ?? 0) + l.n)
              for (const [t, n] of counts) parts.push(part(purchase(t), shares(n), own()))
            } else {
              if (d.invalid) parts.push(part(tr('Kontroller bankbeholdningen'), '–'))
              else
                for (const row of d.rows)
                  parts.push(
                    part(
                      row.bank + ' · ' + shares(row.n),
                      money(row.standard) +
                        (row.certified || row.temp ? ' → ' + money(row.usd) + ' · V2A' : ''),
                      row.temp ? temp() : row.certified ? tr('Registrert V2A') : tr('Anslag'),
                    ),
                  )
              parts.push(
                part(
                  m === 'saved' ? tr('Spart med V2A') : tr('Trekk USD'),
                  money(m === 'saved' ? d.saved : d.usd) + ' × ' + fmt(p.fx?.rate, 6, 4),
                  calc(),
                ),
              )
            }
            return parts
          },
        }
      }),
    }
  }
  if (m === 'n') {
    return {
      amount: r.n,
      rows: [...r.banks].map(([bank, n]) => ({
        title: bank,
        subtitle: String(r.y),
        amount: n,
        details: () => {
          const start = context.previous?.banks.get(bank) ?? 0
          const detail = [part(tr('Ved årets start'), shares(start), calc())]
          for (const t of book.trades
            .filter((t) => t.day.startsWith(String(r.y)) && (t.bank === bank || t.to === bank))
            .sort((a, b) => a.day.localeCompare(b.day))) {
            const out = t.kind === 'sale' || (t.kind === 'move' && t.bank === bank)
            detail.push(part(date(t.day) + ' · ' + types[t.kind], (out ? '−' : '+') + shares(t.qty), own()))
          }
          return detail
        },
      })),
    }
  }
  if (m === 'value') {
    const quote = data.end[r.y]
    const fx = r.fx
    const amount = r.value
    return {
      amount,
      rows: [
        {
          title: shares(r.n),
          subtitle: money(quote?.close) + ' × ' + fmt(fx?.rate, 6, 4),
          amount,
          details: () => [
            part(
              tr('Sluttkurs') + ' · ' + date(quote?.date),
              money(quote?.close),
              source('end', String(r.y)),
            ),
            part('USD/NOK · ' + date(fx?.date), fmt(fx?.rate, 6, 4), source('fx', fx?.date)),
            ...[...r.banks].filter(([, n]) => n).map(([bank, n]) => part(bank, shares(n), calc())),
          ],
        },
      ],
    }
  }
  const amount =
    m === 'available' ? total([r.opening, r.earned]) : m === 'applied' ? appliedShield(r) : r[m]
  const lines = r.lines.filter((l) =>
    m === 'cost'
      ? !l.sale && !l.priorSale
      : ['offset', 'expired', 'gain', 'loss'].includes(m)
        ? !!l.sale
        : true,
  )
  return {
    amount,
    rows: lines.map((l) => {
      const t = l.buy,
        s = l.sale
      const available = total([l.opening, l.earned])
      const value =
        m === 'cost' ? l.basis : m === 'available' ? available : m === 'applied' ? appliedShield(l) : l[m]
      const details = () => {
        const parts = [part(tr('Opprinnelig kjøp'), shares(t.qty) + ' · ' + t.bank, own())]
        if (l.priorSale) {
          parts.push(part(tr('Solgt'), date(l.priorSale.day)))
          for (const p of r.payouts) if (entitled(l, p)) parts.push(...dividend(p, l.n))
          return parts
        }
        if (t.basis) parts.push(part(tr('Inngangsverdi per aksje'), kr(t.basis, 2), own()))
        else {
          parts.push(price(t), rate(t))
          if (t.fee) parts.push(part(tr('Gebyr på hele kjøpet'), money(t.fee), own()))
        }
        parts.push(part(tr('Inngangsverdi') + ' · ' + shares(l.n), kr(l.basis, 2), calc()))
        if (m === 'cost') return parts
        parts.push(part(names.opening, kr(l.opening, 2), calc()))
        if (m === 'opening') return parts
        if (!s)
          parts.push(
            part(
              tr('Skjermingsgrunnlag') + ' × ' + tr('rente'),
              kr(total([l.basis, l.opening]), 2) + ' × ' + (r.rate == null ? '–' : fmt(r.rate) + ' %'),
              source('rates', String(r.y)),
            ),
          )
        parts.push(
          part(s ? tr('Solgt i året · ingen ny skjerming') : names.earned, kr(l.earned, 2), calc()),
          part(names.available, kr(available, 2), calc()),
        )
        if (['earned', 'available'].includes(m)) return parts
        for (const p of r.payouts) if (entitled(l, p)) parts.push(...dividend(p, l.n))
        parts.push(
          part(names.gross, kr(l.gross, 2), calc()),
          part(names.used, kr(l.used, 2), tr('Laveste av tilgjengelig skjerming og brutto utbytte')),
        )
        if (m === 'net') parts.push(part(names.net, kr(l.net, 2), calc()))
        if (s && m !== 'used' && m !== 'net') {
          parts.push(
            part(tr('Salg') + ' · ' + date(s.day), shares(l.n) + ' × ' + money(s.price), own()),
            rate(s),
          )
          if (s.fee) parts.push(part(tr('Gebyr på hele salget'), money(s.fee), own()))
          parts.push(
            part(tr('Netto salg'), kr(l.proceeds, 2), calc()),
            part(tr('Resultat før skjerming'), kr(l.profit, 2), calc()),
            part(names.offset, kr(l.offset, 2), calc()),
            part(names.expired, kr(l.expired, 2), calc()),
          )
          if (m === 'loss' || m === 'gain') parts.push(part(names[m], kr(value, 2), calc()))
        }
        if (m === 'applied') parts.push(part(names.applied, kr(value, 2), calc()))
        if (m === 'closing') parts.push(part(names.closing, kr(l.closing, 2), calc()))
        return parts
      }
      return {
        title: purchase(t),
        subtitle: shares(l.n) + (s ? ' · ' + tr('Solgt') + ' ' + date(s.day) : ''),
        amount: value,
        details,
      }
    }),
  }
}
