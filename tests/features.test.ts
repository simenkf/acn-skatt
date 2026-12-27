import { describe, expect, it } from 'vitest'
import { base, blank, D, nowYear, validate, type Trade } from '../src/lib/model'
import { bankHistory, remaining } from '../src/lib/inventory'
import { calculate, returnEstimate } from '../src/lib/engine'
import { attribution, yearChange } from '../src/lib/performance'
import { saleScenario } from '../src/lib/scenarios'
import { deduction } from '../src/lib/estimates'
import { csvRows, pastedRows } from '../src/lib/excel'
import { stale } from '../src/lib/freshness'
import { tr, setLanguage } from '../src/lib/i18n'

const buy: Trade = { id: 'a', bank: 'UBS', kind: 'buy', day: '2025-01-06', qty: 10, fx: 10, price: 100 }
const sale: Trade = { ...buy, id: 's', kind: 'sale', qty: 4, bank: 'DNB', day: '2025-02-01', price: 130 }
describe('Transaksjoner og bank', () => {
  it('beholder advarselen ved en midlertidig negativ bankbeholdning', () => {
    const trades = [buy, sale, { ...buy, day: '2025-03-01', bank: 'DNB', qty: 4, id: 'b' }]
    const status = bankHistory(trades)
    expect(status.issues).toEqual([{ t: sale, missing: 4 }])
    expect(status.balances.get('DNB')).toBe(0)
    expect(remaining(trades)[0].n).toBe(6)
  })
  it('godtar bare fordeling av aksjer fra den første delvis realiserte datoen', () => {
    const trades = [
      { ...buy, id: 'older', qty: 1, day: '2025-01-02' },
      buy,
      { ...buy, id: 'b', price: 120 },
    ]
    const orders = [...trades, { ...sale, picks: [{ id: 'b', qty: 3 }] }]
    expect(remaining(orders).map((l) => [l.t.id, l.n])).toEqual([
      ['a', 10],
      ['b', 7],
    ])
    for (const picks of [
      [{ id: 'b', qty: 4 }],
      [{ id: 'older', qty: 3 }],
      [{ id: 'b', qty: 1 }],
      [
        { id: 'a', qty: 1 },
        { id: 'a', qty: 2 },
      ],
    ]) {
      expect(() => validate({ ...blank(), trades: [...trades, { ...sale, picks }] })).toThrow()
    }
  })
  it('tar hensyn til ulike bankdatoer og flytting uten å endre brutto utbytte', () => {
    const b = {
      ...blank(),
      trades: [buy, { ...buy, bank: 'DNB', id: 'b' }],
      certificates: [{ bank: 'UBS', from: '2025-04-01', until: '2029-12-31' }],
    }
    const { payouts } = calculate(b, base, '2025-12-31')[0]
    const rows = payouts.map((p) => deduction(p, b, new Set()))
    expect(rows[0].active).toBe(false)
    expect(rows[1].rows.map((r) => r.certified)).toEqual([true, false])
    const other = deduction(
      payouts[1],
      { ...b, dividendBanks: { [payouts[1].pay]: [{ bank: 'UBS', qty: 20 }] } },
      new Set(),
    )
    expect(other.usd?.isZero()).toBe(true)
    expect(other.p.gross).toEqual(rows[1].p.gross)
  })
  it('krever aktivt valg for duplikat og uvanlig kjøpsdato', () => {
    const rows = pastedRows(
      'Dato\tAntall\n01.05.2024\t2\n2024-05-01;2\n02.05.2024 1\n31.02.2024 10\n01.11.2024 -1',
      [],
    )
    expect(rows.map((r) => r.selected)).toEqual([true, false, false, false, false])
    expect(rows[1].duplicate).toBe(true)
    expect(rows.filter((r) => r.issue)).toHaveLength(2)
  })
})
it('avviser punktum og komma i antall, men godtar mellomrom i tusentall', () => {
  for (const n of ['1.000', '1,000', '12,0'])
    expect(pastedRows('01.05.2024 ' + n, [])[0]).toMatchObject({ issue: 'Ugyldig antall', selected: false })
  expect(csvRows('2024-05-01,"1,000"', [])[0].selected).toBe(false)
  expect(csvRows('01.05.2024;1 000', [])[0]).toMatchObject({ qty: 1000, selected: true })
})
describe('Simulering og oversikt', () => {
  it('skiller ny skjerming etter årsskiftet fra oppgjøret og bevarer originalen', () => {
    const day = nowYear + '-01-02'
    const b = { ...blank(), trades: [{ ...buy, day }] }
    const data = { ...base, div: [] }
    const order = { ...sale, bank: 'UBS', day: nowYear + '-12-31', fee: 2 }
    const before = saleScenario(b, data, order, 3, true)!
    const after = saleScenario(b, data, { ...order, day: nowYear + 1 + '-01-04' }, 3, true)!
    expect(before.proceeds.toNumber()).toBe(5180)
    expect(after.proceeds.eq(before.proceeds)).toBe(true)
    expect(before.used.toNumber()).toBe(0)
    expect(after.used.toNumber()).toBe(120)
    expect(after.after.gt(before.after)).toBe(true)
    expect(b.trades).toHaveLength(1)
    expect(data.rates).toBe(base.rates)
  })
  it('summerer valuta, pris, tildeling, rabatt, utbytte og gebyr til kontantavkastningen', () => {
    const b = {
      ...blank(),
      trades: [
        { ...buy, fee: 2 },
        { ...buy, price: 120, fx: 9, id: 'b' },
        { ...sale, fee: 4, bank: 'UBS', picks: [{ id: 'b', qty: 4 }] },
        { ...buy, day: '2025-05-01', kind: 'espp' as const, id: 'es', price: 200 },
        { ...buy, day: '2025-05-01', kind: 'rsu' as const, id: 'rs', price: undefined, basis: 2000 },
      ],
    }
    const data = {
      ...base,
      latest: { date: '2025-11-04', close: 150 },
      fx: { ...base.fx, '2025-11-04': 11 },
    }
    const years = calculate(b, data, '2025-11-04')
    const value = D(150 * 11 * 36)
    const cash = returnEstimate(b, data, years, value)!
    const a = attribution(b, data)!
    const sum = a.price.add(a.fx).add(a.awards).add(a.fees).add(cash.discount.total!).add(cash.dividends)
    expect(sum.toFixed(2)).toBe(cash.profit.toFixed(2))
    expect(yearChange(b, data, years, value)?.profit?.toFixed(2)).toBe(sum.toFixed(2))
  })
  it('varsler om utdaterte kurser og manglende utbetalinger', () => {
    const old = stale({
      ...base,
      latest: { date: '2010-01-01', close: 100 },
      fx: { '2010-01-01': 6 },
      div: [],
    })
    expect(old.fx && old.stock && old.dividends).toBe(true)
  })
  it('oversetter begreper, beholder ukjent tekst og bruker norsk som standard', () => {
    expect(tr('Skjermingsfradrag')).toBe('Skjermingsfradrag')
    try {
      setLanguage('en')
      expect(tr('Skjermingsfradrag')).toBe('Deduction for risk-free return')
      expect(tr('UBS')).toBe('UBS')
    } finally {
      setLanguage('nb')
    }
  })
})
