import { afterEach, expect, it, vi } from 'vitest'
import { stock } from '../scripts/update.mjs'

afterEach(() => vi.unstubAllGlobals())

function reference(last, asOf) {
  const previousYear = Number(last.slice(0, 4)) - 1
  const prior = previousYear + '-12-31'
  const days = [prior, last, asOf]
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      text: async () =>
        JSON.stringify({
          chart: {
            result: [
              {
                meta: { symbol: 'ACN', currency: 'USD', exchangeName: 'NYQ' },
                timestamp: days.map((d) => Date.parse(d + 'T16:00:00Z') / 1000),
                indicators: {
                  quote: [{ low: [99, 109, 998], high: [101, 111, 1000], close: [100, 110, 999] }],
                },
              },
            ],
          },
        }),
    })),
  )
  return {
    acn: {
      end: { [previousYear]: { date: prior, close: 100 } },
      espp: { [previousYear + '-11-01']: { date: previousYear + '-10-31', close: 100 } },
      latest: { date: prior, close: 100 },
    },
    'acn-history': { [prior]: 100 },
  }
}

it.each([
  ['2026-12-31', '2027-01-01'],
  ['2033-12-30', '2034-01-01'],
  ['2028-12-29', '2029-01-01'],
])('lagrer årssluttkurs fra %s ved første oppdatering %s', async (last, asOf) => {
  const data = reference(last, asOf)
  await stock(data, asOf)
  expect(data.acn.end[last.slice(0, 4)]).toEqual({ date: last, close: 110 })
  expect(data.acn.latest).toEqual({ date: last, close: 110 })
  expect(data['acn-history'][asOf]).toBeUndefined()
  expect(data.acn.end[asOf.slice(0, 4)]).toBeUndefined()
})

it('avviser en forsinket kurs i stedet for å låse feil handelsdag ved nyttår', async () => {
  const data = reference('2026-12-30', '2027-01-01')
  await expect(stock(data, '2027-01-01')).rejects.toThrow('2026-12-31')
  expect(data.acn.end[2026]).toBeUndefined()
})

it('lagrer ikke årssluttkurs før året er avsluttet', async () => {
  const data = reference('2026-12-30', '2026-12-31')
  await stock(data, '2026-12-31')
  expect(data.acn.end[2026]).toBeUndefined()
  expect(data.acn.latest.date).toBe('2026-12-30')
})
