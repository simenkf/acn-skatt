import { describe, expect, it } from 'vitest'
import { bookSchema, blank, base, patched, validate, D, type Book, type Trade } from '../src/lib/model'
import { calculate, total } from '../src/lib/engine'
import { certEnd, certificateActive, deduction } from '../src/lib/estimates'
import { csvRows } from '../src/lib/excel'
import { diagnose } from '../src/lib/diagnostics'
import { examples, fullExample, simpleExample } from '../src/lib/examples'
import { bankHistory, remaining } from '../src/lib/inventory'
import { names, trace, type Metric } from '../src/lib/trace'

describe('Filer og V2A', () => {
  it('gir presis filhjelp og gyldig JSON uten kommentarer', () => {
    const input = validate(JSON.parse(examples.simple.text))
    expect(Object.keys(input)).toEqual(Object.keys(blank()))
    expect(input.trades.filter((t) => t.kind === 'sale')).toHaveLength(1)
    expect(input.certificates).toEqual([{ bank: 'UBS', from: '2024-01-01' }])
    expect(input.trades.every((t) => t.kind === 'espp' || t.kind === 'sale')).toBe(true)
    const bad = JSON.stringify({ ...input, trades: [{ ...input.trades[0], qty: 1.5 }] })
    expect(diagnose(bad, 'x.json', undefined).path).toBe('trades[0].qty')
    expect(diagnose('{\n"format":1,}', 'x.json', undefined).hint).toContain('JSON')
    expect(diagnose('!'.repeat(60000), 'x.json', undefined).partial).toBe(true)
  })
  it('viser full og delvis skjerming av utbytte i demoene', () => {
    const simple = calculate(simpleExample, base, '2026-01-01')
    const full = calculate(fullExample, base, '2026-01-01')
    expect(full[0].y).toBe(2012)
    expect(simpleExample.trades.filter((t) => t.kind === 'espp').map((t) => t.day)).toEqual(
      [2022, 2023, 2024, 2025, 2026].flatMap((y) => [`${y}-05-01`, `${y}-11-01`]),
    )
    const a = simple.find((r) => r.y === 2025)!
    const b = full.find((r) => r.y === 2025)!
    expect(a.used?.gt(0)).toBe(true)
    expect(a.net?.isZero()).toBe(true)
    expect(b.used?.gt(0)).toBe(true)
    expect(b.net?.gt(0)).toBe(true)
    const sold = (year: number) =>
      full.find((r) => r.y === year)!.lines.reduce((n, l) => n + (l.sale ? l.n : 0), 0)
    expect(sold(2025)).toBeGreaterThan(sold(2024))
    expect(full[0].n).toBeGreaterThan(100)
  })
  it('gir gyldige, selvstendige eksempler med alle aktive datafelter i den fullstendige filen', () => {
    for (const sample of Object.values(examples)) {
      const parsed = validate(JSON.parse(sample.text))
      expect(parsed).toEqual(sample.portfolio)
      expect(bankHistory(parsed.trades).issues).toHaveLength(0)
      expect(
        calculate(parsed, base, '2026-01-02')
          .filter((y) => y.y <= 2025)
          .flatMap((y) => y.gaps),
      ).toEqual([])
    }
    expect(Object.keys(fullExample).sort()).toEqual(Object.keys(bookSchema.shape).sort())
    const fields = [...new Set(fullExample.trades.flatMap((t) => Object.keys(t)))]
    expect(fields.sort()).toEqual(
      ['id', 'day', 'bank', 'qty', 'note', 'kind', 'price', 'basis', 'fx', 'fee', 'to', 'picks'].sort(),
    )
    expect(fullExample.trades.filter((t) => t.kind === 'sale').map((t) => !!t.picks)).toEqual(
      expect.arrayContaining([true, false]),
    )
    expect(fullExample.trades.some((t) => t.kind === 'buy' && t.bank === 'DNB')).toBe(true)
    expect(fullExample.trades.some((t) => t.kind === 'sale' && t.day.startsWith('2025'))).toBe(true)
    expect(remaining(fullExample.trades).some((l) => l.n > 0)).toBe(true)
    expect(bookSchema.safeParse({ ...fullExample, unknownKey: {} }).success).toBe(false)
  })
  it('fordeler ett utbytte mellom to banker, mens brutto og skjerming forblir uendret', () => {
    const plain = { ...fullExample, dividendBanks: undefined }
    const year = (b: Book) => calculate(b, base, '2026-01-02').find((r) => r.y === 2025)!
    const y = year(fullExample),
      automatic = year(plain)
    const p = y.payouts.find((d) => d.pay === '2025-02-14')!
    expect(p.n).toBe(940)
    expect(p.banks.get('UBS')).toBe(940)
    expect(deduction(p, plain, new Set()).usd?.toNumber()).toBe(0)
    expect(deduction(p, fullExample, new Set()).usd?.toNumber()).toBe(1.48)
    expect(y.gross).toEqual(automatic.gross)
    expect(y.closing).toEqual(automatic.closing)
    expect(y.banks).toEqual(automatic.banks)
    for (const other of y.payouts.filter((d) => d !== p)) {
      expect(deduction(other, fullExample, new Set()).usd).toEqual(deduction(other, plain, new Set()).usd)
    }
  })
  it('finner tilsvarende felt i eksemplet ved en annen utbetalingsdato og ved en annen rekkefølge på handlene', () => {
    const bank = diagnose(
      JSON.stringify({ ...fullExample, dividendBanks: { '2025-05-15': [{ bank: 'DNB', qty: -1 }] } }),
      'x.json',
      null,
    )
    expect(bank.positions.simple).toBeUndefined()
    expect(examples.full.text.slice(bank.positions.full)).toMatch(/^"qty": 936/)
    const sale = diagnose(
      JSON.stringify({
        ...blank(),
        trades: [
          ...fullExample.trades.slice(0, 2),
          { ...fullExample.trades.find((t) => t.picks), picks: [{ id: 'abc', qty: 0 }] },
        ],
      }),
      'x.json',
      null,
    )
    expect(sale.body.slice(sale.position)).toMatch(/^"qty": 0/)
    expect(sale.positions.simple).toBeUndefined()
    expect(examples.full.text.slice(sale.positions.full)).toMatch(/^"qty": 3/)
  })
  it('avviser V2A uten bank, tom bank og bakvendt periode', () => {
    const from = '2022-01-12'
    for (const c of [from, { from }, { from, bank: '  ' }, { from, bank: 'DNB', until: '2021-12-31' }]) {
      const data = { ...blank(), certificates: [c] }
      expect(bookSchema.safeParse(data).success).toBe(false)
      expect(diagnose(JSON.stringify(data), 'x.json', null).path).toContain('certificates[0]')
    }
  })
  it('bruker avtalt sluttdato i rett bank, også på siste dag', () => {
    const b = validate({
      ...blank(),
      certificates: [{ from: '2022-01-12', bank: 'UBS', until: '2025-02-14' }],
    })
    expect(certificateActive(b, '2025-02-14', 'UBS')).toBe(true)
    expect(certificateActive(b, '2025-02-15', 'UBS')).toBe(false)
    expect(certificateActive(b, '2025-02-14', 'DNB')).toBe(false)
    expect(certEnd({ from: '2022-01-12', bank: 'UBS' })).toBe('2027-12-31')
  })
  it('leser to kolonner med norske, internasjonale og anførte CSV-felt', () => {
    for (const sep of [',', ';', '\t']) {
      const source =
        '\uFEFFsep=' +
        sep +
        '\r\nDato' +
        sep +
        'Antall\r\n"01.05.2024"' +
        sep +
        '"10"\r\n2024-11-01' +
        sep +
        '14\n'
      expect(csvRows(source, []).map((r) => [r.day, r.qty, r.selected])).toEqual([
        ['2024-05-01', 10, true],
        ['2024-11-01', 14, true],
      ])
    }
    expect(csvRows('01.05.2024,10\n01.05.2024,10', [])[1].duplicate).toBe(true)
    expect(csvRows('30.02.2024;2\n01.11.2024;1;2\n01.05.2024;1,5', []).every((r) => r.issue)).toBe(true)
    expect(() => csvRows('"01.05.2024;1', [])).toThrow()
  })
})

const buy: Trade = { id: 'a', kind: 'espp', bank: 'UBS', day: '2023-05-01', qty: 12 }
const ex = base.div.find((d) => d.pay.startsWith('2025'))!
const portfolio: Book = {
  ...blank(),
  trades: [
    buy,
    { id: 'b', kind: 'buy', day: '2024-01-02', bank: 'DNB', qty: 5, price: 410, fx: 10 },
    { id: 's', kind: 'sale', day: ex.ex, bank: 'UBS', qty: 6, price: 400, fee: 20, fx: 11 },
    { id: 'c', kind: 'buy', day: ex.ex, bank: 'UBS', qty: 1, price: 300, fx: 10 },
    { id: 'd', kind: 'move', day: '2025-03-31', bank: 'DNB', to: 'UBS', qty: 3 },
    { id: 'e', kind: 'sale', day: '2025-06-03', bank: 'UBS', qty: 1, price: 100, fx: 10 },
  ],
  certificates: [{ bank: 'DNB', from: '2022-06-01' }],
}
describe('Vis beregning', () => {
  const changes = [{ kind: 'fx' as const, key: ex.pay, value: 11.01 }]
  const data = patched(changes)
  const reports = calculate(portfolio, data, '2026-01-01')
  const report = reports.find((r) => r.y === 2025)!
  const ctx = {
    book: portfolio,
    changes,
    data,
    report,
    previous: reports.find((r) => r.y === 2024),
    years: [report],
    payments: report.payouts.map((p) => deduction(p, portfolio, new Set())),
  }
  it('viser beløp som summerer til kortets verdi, med delvis salg, tap, flytting og V2A', () => {
    for (const metric of Object.keys(names) as Metric[]) {
      const { amount, rows } = trace(metric, ctx)
      expect(amount, metric).not.toBeNull()
      expect(total(rows.map((r) => D(r.amount!)))?.eq(amount!), metric).toBe(true)
      for (const row of rows) expect(row.details().length, metric).toBeGreaterThan(0)
    }
    expect(trace('used', ctx).amount).toEqual(report.used)
    expect(trace('closing', ctx).amount).toEqual(report.closing)
  })
  it('viser riktig utbetaling ved salg og kjøp på ex-dato og merker midlertidig kurs', () => {
    const rows = trace('used', ctx).rows
    expect(rows[0].details().filter((p) => p.label.includes('Ex-dato'))).toHaveLength(1)
    expect(rows[0].details().some((p) => p.source === 'Kun i økten' && p.label.includes('11,01'))).toBe(
      true,
    )
    expect(
      rows
        .at(-1)!
        .details()
        .filter((p) => p.label.includes('Ex-dato')),
    ).toHaveLength(report.payouts.length - 1)
    const trades = trace('gross', ctx)
      .rows[0].details()
      .filter((p) => p.source === 'Egen registrering')
    expect(trades.map((p) => p.value)).toEqual(['12 aksjer', '5 aksjer'])
  })
  it('beholder manglende grunnlag som ukjent, også i detaljvisningen', () => {
    const data = { ...base, rates: {} }
    const r = calculate(portfolio, data, '2026-01-01').find((r) => r.y === 2025)!
    expect(trace('closing', { ...ctx, data, report: r }).amount).toBeNull()
  })
})
