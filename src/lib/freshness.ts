import { translatedLabels } from './i18n'
import status from '../../data/status.json'
import { today, nowYear, type Data } from './model'
export type Source = keyof typeof status.sources
export const health = status.sources
export const history = status.history as {
  day: string
  source: Source
  manual?: boolean
  entries: { name: string; value: number; old: null | number }[]
}[]
export const lastChecked = [
  status.baseline,
  ...history.map((h) => h.day),
  ...Object.values(health).map((s) => s.checked || ''),
]
  .sort()
  .at(-1)!
export const sourceNames = translatedLabels({
  currency: 'USD/NOK',
  stock: 'ACN',
  rates: 'Skjermingsrente',
  payouts: 'Utbytte',
})
export const age = (d: string) => (Date.parse(today) - Date.parse(d)) / 86400000
export const rateOverdue = (year: number) => today >= `${year + 1}-02-01`
export function stale(data: Data) {
  const lastPay = data.div
    .map((d) => d.pay)
    .filter((day) => day <= today)
    .sort()
    .at(-1)
  return {
    stock: age(data.latest.date) > 8,
    fx:
      age(
        Object.keys(data.fx)
          .filter((d) => d <= today)
          .sort()
          .at(-1)!,
      ) > 8,
    dividends: !lastPay || age(lastPay) > 110,
    rate: rateOverdue(nowYear - 1) && data.rates[nowYear - 1] === undefined,
  }
}
