import { describe, it, expect } from 'vitest'
import { blank, base, D, type Trade, type Data } from '../src/lib/model'
import { calculate, returnEstimate, type Payout } from '../src/lib/engine'
import { afterTax, deduction, dividendsByYear, shareRate, taxTotals } from '../src/lib/estimates'

function event(pay: string, usd = 1.5): Payout {
  return {
    pay,
    usd,
    n: 1,
    ex: pay,
    banks: new Map([['UBS', 1]]),
    declared: pay,
    dollars: D(usd),
    fx: { date: pay, rate: 10 },
    gross: D(usd * 10),
  }
}
describe('Historiske utbetalinger', () => {
  it('summerer én, to og fire utbetalinger i kalenderåret og beholder overgangsåret', () => {
    const yearly = dividendsByYear([...base.div].reverse())
    expect(yearly[0]).toEqual({ label: '2005', v: 0.3 })
    expect(yearly.filter((a) => ['2018', '2019', '2020'].includes(a.label)).map((a) => a.v)).toEqual([
      2.79, 2.26, 3.28,
    ])
  })
  it('bruker historiske satser og avrunder til cent før NOK', () => {
    const b = blank()
    const rows = ['2019-12-31', '2020-01-01'].map((d) => deduction(event(d), b, new Set()))
    expect(rows.map((r) => r.usd?.toNumber())).toEqual([0.3, 0.38])
    expect(taxTotals(rows).nok?.toNumber()).toBe(6.8)
    expect(deduction(event('2008-12-31'), b, new Set()).usd).toBeNull()
  })
  it('støtter både attestasjon og et uavhengig valg per utbetaling', () => {
    const b = { ...blank(), certificates: [{ bank: 'UBS', from: '2020-04-01' }] }
    const rows = ['2020-03-31', '2020-04-01', '2025-12-31', '2026-01-01'].map((d) =>
      deduction(event(d), b, new Set(['2020-03-31|UBS'])),
    )
    expect(rows.map((r) => r.certified)).toEqual([false, true, true, false])
    expect(rows.map((r) => r.usd?.toNumber())).toEqual([0, 0, 0, 0.38])
    expect(taxTotals(rows).savedNok?.toNumber()).toBe(11.4)
  })
  it('utelater kildeskatten hvis antallet i en bankfordeling ikke stemmer', () => {
    const p = event('2020-05-04')
    const book = { ...blank(), dividendBanks: { [p.pay]: [{ bank: 'UBS', qty: 2 }] } }
    const result = deduction(p, book, new Set())
    expect(result.invalid).toBe(true)
    expect(result.usd).toBeNull()
    expect(result.paidNok).toBeNull()
  })
})

const buy: Trade = { id: '1', day: '2024-12-20', kind: 'buy', qty: 1, price: 100, bank: 'UBS', fx: 1 }
const payment = { pay: '2025-02-14', declared: '2024-12-01', ex: '2025-01-10', usd: 4 }
function years(usd = 4, trades = [buy]) {
  const data: Data = {
    ...base,
    rates: { 2024: 10, 2025: 12 },
    div: [...base.div.filter((d) => d.pay.startsWith('2024')), { ...payment, usd }],
    fx: { '2025-02-14': 1 },
  }
  return calculate({ ...blank(), trades }, data, '2025-10-01')
}
describe('Anslag ved salg nå', () => {
  it('bruker 10 fra i fjor, først 4 på utbytte og så 6 på gevinst, uten ny skjerming i salgsåret', () => {
    const reports = years()
    const answer = afterTax(reports, D(24), D(120), D(1))!
    expect(answer.gain.toNumber()).toBe(14)
    expect(answer.dividends.toNumber()).toBe(0)
    expect(answer.saleTax.toNumber()).toBe(5.2976)
    expect(answer.result.toNumber()).toBe(17.7024)
    expect(reports[1].closing?.toNumber()).toBe(19.2)
  })
  it('beregner norsk skatt av brutto etter skjerming, uavhengig av irsk trekk', () => {
    const reports = years(16)
    const a = afterTax(reports, D(36), D(120), D(4))!
    const b = afterTax(reports, D(36), D(120), D(0))!
    expect(a.dividends.toNumber()).toBe(2.2704)
    expect(a.dividends.eq(b.dividends)).toBe(true)
    expect(b.result.minus(a.result).toNumber()).toBe(4)
    expect(afterTax(reports, D(36), D(120), null)).toBeNull()
  })
  it('beregner skatteverdi av reelt tap, uten å øke tapet med ubrukt skjerming', () => {
    const a = afterTax(years(), D(-16), D(80), D(1))!
    expect(a.saleTax.toNumber()).toBe(-7.568)
    expect(a.loss.toNumber()).toBe(20)
  })
  it('tar bare med skatt på tidligere salg ved aktivt valg', () => {
    const reports = years(4, [buy, { ...buy, id: '2', day: '2025-03-01', price: 120, kind: 'sale' }])
    const a = afterTax(reports, D(24), D(0), D(1))!
    const b = afterTax(reports, D(24), D(0), D(1), true)!
    expect(a.saleTax.toNumber()).toBe(0)
    expect(a.result.toNumber()).toBe(23)
    expect(b.result.toNumber()).toBe(17.7024)
  })
  it('trekker bare fra rabatten når egen betalt pris mangler, og beholder gebyrer', () => {
    const data: Data = { ...base, espp: { [buy.day]: { date: buy.day, high: 110, low: 90, close: 104 } } }
    for (const price of [undefined, 80]) {
      const b = { ...blank(), trades: [{ ...buy, price, kind: 'espp' as const, qty: 3, fee: 2 }] }
      const reports = calculate(b, data, '2024-12-31')
      const answer = returnEstimate(b, data, reports, D(300))!
      expect(answer.paid.toNumber()).toBe(price ? 242 : 257)
      expect(answer.estimates).toBe(price ? 0 : 1)
      expect(reports[0].cost?.toNumber()).toBe(302)
    }
  })
  it('skiller mellom satsene i oktober 2022', () => {
    expect(shareRate('2022-10-05')).toBe(0.352)
    expect(shareRate('2022-10-06')).toBe(0.3784)
  })
})
describe('Fordeling av skjerming og skatt per kjøp', () => {
  it('skiller gevinst fra tap og lar ubrukt skjerming på tapsaksjer falle bort', () => {
    const tx = [buy, { ...buy, id: '2', price: 200 }]
    const reports = years(4, tx)
    const n = afterTax(reports, D(0), D(120), D(2))!
    expect([n.gainCount, n.lossCount]).toEqual([1, 1])
    expect([n.opening, n.onDividend, n.onGain, n.expired].map((v) => v.toNumber())).toEqual([30, 8, 6, 16])
    expect(n.opening.eq(n.onDividend.plus(n.onGain).plus(n.expired))).toBe(true)
    expect([n.gainBefore, n.gain, n.loss].map((v) => v.toNumber())).toEqual([20, 14, 80])
    expect(n.lossRelief.toNumber()).toBe(30.272)
    expect(n.gainTax.toNumber()).toBe(5.2976)
    expect(n.result.toNumber()).toBe(22.9744)
    const actual = years(4, [
      ...tx,
      { ...buy, id: 's', kind: 'sale', qty: 2, day: '2025-10-01', price: 120 },
    ]).at(-1)!
    for (const [a, b] of [
      [n.gain, actual.gain],
      [n.loss, actual.loss],
      [n.onDividend, actual.used],
      [n.onGain, actual.offset],
      [n.expired, actual.expired],
    ]) {
      expect(a!.eq(b!)).toBe(true)
    }
  })
  it('bruker ikke skjerming på tvers når gevinstaksjen har brukt hele beløpet på utbytte', () => {
    const reports = years(6, [
      { ...buy, price: 50 },
      { ...buy, id: '2', price: 200 },
    ])
    const n = afterTax(reports, D(5), D(120), D(0))!
    expect([n.onDividend, n.onGain, n.expired].map((v) => v.toNumber())).toEqual([11, 0, 14])
    expect(n.gain.toNumber()).toBe(70)
    expect(n.dividends.toNumber()).toBe(0.3784)
  })
  it('viser avkastning med og uten rabatt, med gebyrer i begge beløp', () => {
    const data: Data = { ...base, espp: { [buy.day]: { date: buy.day, high: 110, low: 90, close: 104 } } }
    for (const price of [undefined, 80]) {
      const b = { ...blank(), trades: [{ ...buy, kind: 'espp' as const, qty: 3, fee: 2, price }] }
      const r = calculate(b, data, '2024-12-31')
      const v = returnEstimate(b, data, r, D(270))!
      expect(v.fullPrice?.toNumber()).toBe(302)
      expect(v.withoutDiscount?.toNumber()).toBe(-32)
      expect(v.profit.toNumber()).toBe(price ? 28 : 13)
      expect(v.discount.total?.toNumber()).toBe(price ? 60 : 45)
      expect(v.withoutDiscount!.plus(v.discount.total!).eq(v.profit)).toBe(true)
      const n = afterTax(r, v.profit, D(90), D(0))!
      expect(n.loss.toNumber()).toBeCloseTo(32)
      expect(n.result.gt(v.profit)).toBe(true)
    }
  })
  it('unngår et falskt nullbeløp når ESPP-kursen mangler, men betalt pris er oppgitt', () => {
    const b = { ...blank(), trades: [{ ...buy, kind: 'espp' as const, price: 85, basis: 100 }] }
    const data = { ...base, espp: {} }
    const v = returnEstimate(b, data, calculate(b, data, '2024-12-31'), D(90))!
    expect(v.profit.toNumber()).toBe(5)
    expect(v.withoutDiscount).toBeNull()
    expect(v.discount.total).toBeNull()
  })
})
