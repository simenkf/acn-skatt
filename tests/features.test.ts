import { describe, expect, it, vi } from 'vitest'
import { base, blank, D, nowYear, today, validate, type Trade } from '../src/lib/model'
import { bankHistory, remaining } from '../src/lib/inventory'
import { calculate, returnEstimate } from '../src/lib/engine'
import { attribution, yearChange } from '../src/lib/performance'
import { saleByLot, saleScenario } from '../src/lib/scenarios'
import { timeline } from '../src/lib/timeline'
import { afterTax, deduction } from '../src/lib/estimates'
import { csvRows, pastedRows } from '../src/lib/excel'
import { stale } from '../src/lib/freshness'
import { tr, setLanguage } from '../src/lib/i18n'

const buy: Trade = { id: 'a', bank: 'UBS', kind: 'buy', day: '2025-01-06', qty: 10, fx: 10, price: 100 }
const sale: Trade = { ...buy, id: 's', kind: 'sale', qty: 4, bank: 'DNB', day: '2025-02-01', price: 130 }

function demo() {
  const b = blank()
  for (let y = 2018; y <= 2025; y++) {
    for (const m of ['05', '11'])
      b.trades.push({
        id: `${y}-${m}`,
        day: y + '-' + m + '-01',
        bank: 'UBS',
        kind: 'espp',
        qty: 5 + ((y * 3 + Number(m)) % 8),
      })
  }
  b.trades.push(
    { id: 'buy', kind: 'buy', day: '2023-03-08', qty: 10, bank: 'Nordnet', price: 264, fee: 5 },
    { id: 'sale', kind: 'sale', day: '2025-06-05', qty: 14, bank: 'UBS', price: 317, fee: 8 },
  )
  b.certificates = [{ from: '2023-01-10', bank: 'UBS' }]
  return b
}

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

  it('bevarer brutto utbytte etter nyttår uten å gjette fjorårets skjerming eller salgsskatt', async () => {
    vi.setSystemTime(new Date('2026-12-31T23:00:00Z'))
    vi.resetModules()
    try {
      const model = await import('../src/lib/model')
      expect(model.today).toBe('2027-01-01')
      expect(model.nowYear).toBe(2027)
      const engine = await import('../src/lib/engine')
      const scenarios = await import('../src/lib/scenarios')
      const estimates = await import('../src/lib/estimates')
      const b = demo()
      const data = structuredClone(model.base)
      delete data.rates[2026]
      const years = engine.calculate(b, data)
      const prior = years.find((r) => r.y === 2026)!
      expect(years.at(-1)?.y).toBe(2027)
      expect(prior.received).toHaveLength(4)
      expect(prior.gross?.gt(0)).toBe(true)
      expect(prior.net).toBeNull()
      expect(prior.used).toBeNull()
      expect(prior.gaps).toContainEqual({ kind: 'rates', key: '2026' })
      expect(scenarios.saleByLot(b, data, 240, 10)).toBeNull()
      expect(estimates.afterTax(years, D(0), D(2400), D(0))).toBeNull()
      const assumed = model.patched([{ kind: 'rates', key: '2026', value: 3.6 }])
      const rows = scenarios.saleByLot(b, assumed, 240, 10)!
      const net = estimates.afterTax(engine.calculate(b, assumed), D(0), D(2400), D(0))!
      expect(rows.reduce((sum, r) => sum.plus(r.tax), D(0)).toFixed(2)).toBe(net.saleTax.toFixed(2))
      expect(data.rates[2026]).toBeUndefined()
    } finally {
      vi.setSystemTime(new Date('2026-12-26T12:00:00Z'))
      vi.resetModules()
    }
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
  it('følger årsverdiene i den detaljerte grafen og trekker solgte aksjer ut etter FIFU', () => {
    const b = demo()
    const all = timeline(b, base)
    expect(all.interval).toBe('month')
    for (const r of calculate(b, base).filter((r) => r.complete)) {
      const december = all.points.find((p) => p.date === base.end[r.y].date)!
      expect(december.n).toBe(r.n)
      expect(december.nok!.toFixed(4)).toBe(r.value!.toFixed(4))
    }
    const trades = [
      { ...buy, fee: 10 },
      { ...buy, id: 'b', day: '2025-01-21', price: 200 },
      { ...sale, day: '2025-02-03', qty: 12 },
    ]
    const data = { ...base, latest: { date: '2025-03-03', close: 340 } }
    const { interval, points } = timeline({ ...blank(), trades }, data)
    const on = (day: string) => points.find((p) => p.date === day)!
    expect(interval).toBe('day')
    expect([on('2025-01-21').bought, +on('2025-01-21').paidUsd!, +on('2025-01-21').paidNok!]).toEqual([
      10, 3010, 30100,
    ])
    expect([on('2025-02-03').n, on('2025-02-03').sold, +on('2025-02-03').paidNok!]).toEqual([8, 12, 16000])
  })
  it('har bare ett punkt per periode, også for den siste', () => {
    const months = timeline(demo(), base).points.map((p) => p.date.slice(0, 7))
    expect(months).toEqual([...new Set(months)])
    const weeks = timeline(demo(), base, 5)
    const days = weeks.points.map((p) => Date.parse(p.date) / 86400000)
    // Day 4 since 1970 was a Monday.
    const numbers = days.map((d) => Math.floor((d - 4) / 7))
    expect(weeks.interval).toBe('week')
    expect(numbers).toEqual([...new Set(numbers)])
  })
  it('teller ikke eldre kjøp som nye når grafen viser en kortere periode', () => {
    const recent = timeline(demo(), base, 1)
    const all = timeline(demo(), base)
    expect(recent.interval).toBe('day')
    expect(recent.points[0].n).toBeGreaterThan(100)
    expect(recent.points[0].bought).toBe(0)
    expect(recent.points.at(-1)).toEqual({ ...all.points.at(-1)!, bought: 0, sold: 0 })
  })
  it('lar en manglende valutakurs stå åpen i grafen', () => {
    const { '2025-01-08': _, ...fx } = base.fx
    const data = { ...base, fx, latest: { date: '2025-01-10', close: 350 } }
    const { points } = timeline({ ...blank(), trades: [buy] }, data)
    expect(points.filter((p) => p.nok === null).map((p) => p.date)).toEqual(['2025-01-08'])
  })
  it('summerer salg per kjøp til samme resultat som avkastningsanslaget', () => {
    const b = demo()
    const [price, fx] = [240, 10]
    const rows = saleByLot(b, base, price, fx)!
    const net = afterTax(calculate(b, base), D(0), D(price * fx), D(0))!
    const tax = rows.reduce((sum, r) => sum.plus(r.tax), D(0))
    expect(tax.toFixed(2)).toBe(net.saleTax.toFixed(2))
    expect(new Set(rows.map((r) => r.status)).size).toBeGreaterThan(1)
  })
  it('gir tap, skattefritt salg og skatt på hver side av kursgrensene', () => {
    const b = { ...blank(), trades: [{ ...buy, day: '2024-01-08', price: 500 }] }
    const { lossBelow, taxAbove } = saleByLot(b, base, 500, 10)![0]
    expect(taxAbove.gt(lossBelow)).toBe(true)
    const status = (price: number) => saleByLot(b, base, price, 10)![0].status
    expect(status(+lossBelow - 0.01)).toBe('loss')
    expect(status(+lossBelow.plus(taxAbove).div(2))).toBe('free')
    expect(status(+taxAbove + 0.01)).toBe('gain')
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
  it('ser bort fra fremtidige utbytter ved varsling om manglende utbetalinger', () => {
    const day = (offset: number) =>
      new Date(Date.parse(today) + offset * 86400000).toISOString().slice(0, 10)
    const payout = (offset: number) => ({
      declared: day(offset - 40),
      ex: day(offset - 20),
      pay: day(offset),
      usd: 1,
    })
    const old = payout(-111)
    const announced = payout(10)
    expect(stale({ ...base, div: [old, announced] }).dividends).toBe(true)
    expect(stale({ ...base, div: [old, payout(-1), announced] }).dividends).toBe(false)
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
