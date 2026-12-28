import { describe, expect, it } from 'vitest'
import {
  base,
  blank,
  D,
  exchange,
  market,
  patched,
  validate,
  type Trade,
  type Data,
} from '../src/lib/model'
import { calculate } from '../src/lib/engine'
import { afterTax, deduction } from '../src/lib/estimates'
let seq = 0
function trade(props: Partial<Trade> = {}): Trade {
  return {
    id: String(++seq),
    bank: 'UBS',
    qty: 1,
    kind: 'buy',
    price: 100,
    fx: 1,
    day: '2022-01-01',
    ...props,
  }
}
function payout(y: number, usd: number) {
  return { ex: y + '-05-01', pay: y + '-06-01', declared: y + '-04-01', usd }
}
const data: Data = {
  ...base,
  fx: { '2022-06-01': 1, '2023-06-01': 1 },
  rates: { 2022: 2, 2023: 2, 2024: 2 },
  div: [],
}
const run = (trades: Trade[], ref = data) => calculate(validate({ ...blank(), trades }), ref, '2024-12-31')
describe('Aksjonærmodellen', () => {
  it('skiller retten på ex-dato fra skatteår og betaling etter delsalg og flytting', () => {
    const div = [{ declared: '2022-12-01', ex: '2022-12-15', pay: '2023-01-10', usd: 1 }]
    const input = { ...data, div, fx: { '2022-12-15': 8, '2023-01-10': 10 } }
    const book = validate({
      ...blank(),
      trades: [
        trade({ qty: 3 }),
        trade({ day: '2022-12-15', kind: 'sale', qty: 2 }),
        trade({ day: '2022-12-20', kind: 'move', to: 'DNB' }),
        trade({ day: '2022-12-21', qty: 5 }),
      ],
      certificates: [{ bank: 'UBS', from: '2023-01-01' }],
    })
    const [a, b] = calculate(book, input, '2023-12-31')
    const [c, d] = calculate(book, { ...input, dividendDate: 'pay' }, '2023-12-31')
    expect([a, b, c, d].map((r) => +r.gross!)).toEqual([30, 0, 0, 30])
    expect([a, b, c, d].map((r) => +r.receivedGross!)).toEqual([0, 30, 0, 30])
    expect(a.net?.toNumber()).toBe(28)
    expect(d.net?.toNumber()).toBe(25.96)
    expect(d.n).toBe(6)
    expect(d.cost?.toNumber()).toBe(600)
    expect(d.received[0].banks.get('UBS')).toBe(3)
    expect(deduction(d.received[0], book, new Set()).usd?.toNumber()).toBe(0)
    expect(d.lines.filter((l) => l.sale)).toHaveLength(0)
  })
  it('beholder utbytte etter fullt salg og venter på kurs uten å føre fremtidig kontantutbytte', () => {
    const book = { ...blank(), trades: [trade(), trade({ day: '2022-12-16', kind: 'sale' })] }
    const div = [{ declared: '2022-12-01', ex: '2022-12-15', pay: '2023-01-10', usd: 1 }]
    const [pending] = calculate(book, { ...data, div }, '2022-12-31')
    expect(pending.gross).toBeNull()
    expect(pending.gaps).toContainEqual({ kind: 'fx', key: '2023-01-10' })
    expect(pending.received).toHaveLength(0)
    const [, paid] = calculate(
      book,
      { ...data, div, dividendDate: 'pay', fx: { '2023-01-10': 10 } },
      '2023-03-01',
    )
    expect(paid.n).toBe(0)
    expect(paid.net?.toNumber()).toBe(10)
    expect(paid.earned?.toNumber()).toBe(0)
    expect(afterTax([paid], D(10), D(110), D(0))?.gainCount).toBe(0)
  })
  it('velger norsk sats på hver side av 6. oktober 2022 uten å bytte valutakurs', () => {
    const div = [{ declared: '2022-09-01', ex: '2022-10-05', pay: '2022-10-06', usd: 10 }]
    const tax = (dividendDate: 'ex' | 'pay') => {
      const years = calculate(
        { ...blank(), trades: [trade()] },
        {
          ...data,
          div,
          dividendDate,
          fx: { '2022-10-05': 8, '2022-10-06': 10 },
        },
        '2022-12-31',
      )
      return afterTax(years, D(100), D(100), D(0))?.dividends.toNumber()
    }
    expect(tax('ex')).toBe(35.2)
    expect(tax('pay')).toBe(37.84)
  })
  it('fører ubrukt skjerming videre én gang og gir rente på restbeløpet', () => {
    const [, b, c] = run([trade({ price: 10000 })], {
      ...data,
      div: [payout(2022, 200), payout(2023, 100)],
    })
    expect(b.closing?.toNumber()).toBe(100)
    expect(c.earned?.toNumber()).toBe(202)
    expect(c.closing?.toNumber()).toBe(302)
  })
  it('tildeler på ex-dag før handler og bruker utbetalingsdagens kurs', () => {
    const [a] = run(
      [
        trade({ qty: 5 }),
        trade({ day: '2022-05-01', kind: 'sale', qty: 2 }),
        trade({ day: '2022-05-01', qty: 12 }),
      ],
      { ...data, fx: { '2022-06-01': 10 }, div: [payout(2022, 2)] },
    )
    expect(a.gross?.toNumber()).toBe(100)
    expect(a.earned?.toNumber()).toBe(30)
    expect(a.used?.toNumber()).toBe(6)
    expect(a.net?.toNumber()).toBe(94)
    expect(a.closing?.toNumber()).toBe(24)
  })
  it('splitt, FIFU på tvers av bank, ingen ny skjerming på salg, utbytte før gevinst', () => {
    const [, b] = run(
      [
        trade({ qty: 5 }),
        trade({ day: '2022-09-01', bank: 'DNB', qty: 7, price: 400 }),
        trade({ day: '2023-05-04', kind: 'sale', qty: 3, bank: 'DNB', price: 110, fee: 3 }),
      ],
      { ...data, div: [payout(2023, 1.5)] },
    )
    expect(b.lines[0].buy.bank).toBe('UBS')
    expect(b.banks.get('DNB')).toBe(4)
    expect(b.gain?.toNumber()).toBe(25.5)
    expect(b.offset?.toNumber()).toBe(1.5)
    expect(b.earned?.toNumber()).toBe(61.2)
  })
  it('skaper aldri tap og lar overskytende skjerming falle bort på salg', () => {
    const [, b] = run([
      trade({ qty: 2 }),
      trade({ kind: 'sale', day: '2023-02-02', price: 101 }),
      trade({ kind: 'sale', day: '2023-02-03', price: 90 }),
    ])
    expect(b.gain?.toNumber()).toBe(0)
    expect(b.loss?.toNumber()).toBe(10)
    expect(b.expired?.toNumber()).toBe(3)
    expect(b.closing?.toNumber()).toBe(0)
  })
  it('håndterer hvert kjøp og kjøpskostnader separat', () => {
    const [a] = run([trade({ price: 50, qty: 2, fee: 2 }), trade({ price: 300 })], {
      ...data,
      div: [payout(2022, 3)],
    })
    expect(a.net?.toNumber()).toBe(3.96)
    expect(a.closing?.toNumber()).toBe(3)
  })
  it('bruker full ESPP-verdi og ikke rabattert pris', () => {
    const [a] = run([trade({ kind: 'espp', day: '2022-05-01', price: 1 })])
    expect(a.cost?.toNumber()).toBe(market(data.espp['2022-05-01']))
    expect(exchange(base, '2022-05-01')?.date).toBe('2022-04-29')
  })
  it('overstyring er midlertidig, mangler forplanter seg uten at null oppgis', () => {
    const [a, b] = run([trade()], { ...data, rates: { 2023: 1 } })
    expect(a.earned).toBeNull()
    expect(b.closing).toBeNull()
    expect(b.gaps).toContainEqual({ kind: 'rates', key: '2022' })
    expect(patched([{ kind: 'rates', key: '2022', value: 1 }]).rates[2022]).toBe(1)
    expect(base.rates[2022]).toBe(1.7)
  })
  it('avviser oversalg, ugyldig fil, brøkdeler og negative priser', () => {
    for (const x of [{ qty: 1.5 }, { price: -1 }, { kind: 'sale' as const }])
      expect(() => run([trade(x)])).toThrow()
    expect(() => validate({ ...blank(), version: 99 } as never)).toThrow()
  })
  it('behandler 2000 transjer over 20 år og bevarer alle saldi', () => {
    const all = calculate(
      {
        ...blank(),
        trades: Array.from({ length: 2000 }, (_, i) =>
          trade({ day: 2006 + (i % 20) + '-03-01', qty: (i % 5) + 1 }),
        ),
      },
      base,
      '2025-12-31',
    )
    expect(all).toHaveLength(20)
    expect(all.at(-1)?.n).toBe(6000)
    for (const y of all) {
      const balance = y.opening!.plus(y.earned!).minus(y.used!).minus(y.offset!).minus(y.expired!)
      expect(balance.toFixed(6)).toBe(y.closing!.toFixed(6))
    }
  })
})

describe('Kontroll mot publiserte kurser og uavhengig regneeksempel', () => {
  it('10 ACN fra november 2024 gjennom alle fire utbetalinger i 2025', () => {
    const b = {
      ...blank(),
      trades: [trade({ day: '2024-11-01', fx: undefined, kind: 'espp', qty: 10, price: undefined })],
    }
    const [a, r] = calculate(b, base, '2026-01-01')
    expect(a.cost?.toNumber()).toBe(38059.94764)
    expect(r.opening?.toNumber()).toBe(1484.33795796)
    expect(r.earned?.toNumber()).toBe(1423.59428152656)
    expect(r.net?.toNumber()).toBe(0)
    expect(r.gross?.toNumber()).toBe(633.48909)
    expect(r.closing?.toNumber()).toBe(2274.44314948656)
    expect(r.value?.toNumber()).toBe(27042.2253)
    expect(r.complete).toBe(true)
  })
  it('skiller personlig skatt fra skjerming og beholder inngangsverdi ved flytting', () => {
    const trades = [trade({ qty: 2, basis: 85 }), trade({ qty: 2, kind: 'move', to: 'DNB' })]
    const book = {
      ...blank(),
      trades,
      certificates: [{ bank: 'DNB', from: '2021-03-08' }],
    }
    const input = { ...data, div: [payout(2022, 10)] }
    const [r] = calculate(validate(book), input, '2023-01-01')
    expect(r.net?.toNumber()).toBe(16.6)
    expect(r.cost?.toNumber()).toBe(170)
    expect(r.banks.get('DNB')).toBe(2)
  })
  it('beregner ingen ny skjerming ved kjøp og salg i samme år', () => {
    const [r] = run([trade(), trade({ kind: 'sale', day: '2022-03-05', price: 140 })], {
      ...data,
      rates: {},
    })
    expect(r.gain?.toNumber()).toBe(40)
    expect(r.earned?.toNumber()).toBe(0)
    expect(r.closing?.toNumber()).toBe(0)
  })
  it('skiller manglende salgsvaluta fra salg til null', () => {
    const [r] = run([trade(), trade({ kind: 'sale', day: '2022-03-05', fx: undefined })])
    expect(r.lines[0].proceeds).toBeNull()
    expect(r.gain).toBeNull()
    expect(r.gaps).toContainEqual({ kind: 'fx', key: '2022-03-05' })
  })
})

it('holder kontantavkastningen separat fra skatteberegningen', async () => {
  const { returnEstimate } = await import('../src/lib/engine')
  const b = { ...blank(), trades: [trade({ kind: 'espp', day: '2022-05-01', price: 10, qty: 5 })] }
  const years = calculate(b, base, '2023-01-01')
  const result = returnEstimate(b, base, years, 200)
  expect(result!.paid.toNumber()).toBe(50)
  expect(result!.profit.minus(result!.dividends).toNumber()).toBe(150)
  expect(years[0].cost!.toNumber()).not.toBe(50)
})
it('finner tidligere kurs på fridager, men skjuler ikke en manglende ordinær virkedag', () => {
  expect(exchange({ ...base, fx: { '2025-04-16': 10 } }, '2025-04-21')?.date).toBe('2025-04-16')
  expect(exchange({ ...base, fx: { '2025-04-16': 10 } }, '2025-04-22')).toBeNull()
  for (const d of [
    ...Object.keys(base.espp),
    ...base.div.filter((d) => d.pay < '2026-12-25').map((d) => d.pay),
  ])
    expect(exchange(base, d), d).not.toBeNull()
})
