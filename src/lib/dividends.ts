import { computed } from 'vue'
import { book, ordered, data } from '../state'
import { date, D, key, today } from './model'
import { certificateActive, certEnd, deduction } from './estimates'
import { bankHistory } from './inventory'
export const upcoming = computed(() => {
  const distribution = data.value.div
    .filter((d) => d.pay > today)
    .sort((a, b) => a.pay.localeCompare(b.pay))[0]
  if (!distribution) return
  const { balances } = bankHistory(ordered.value.filter((t) => t.day < distribution.ex))
  const n = [...balances.values()].reduce((a, b) => a + b, 0)
  if (!n) return
  const detail = deduction(
    { ...distribution, n, dollars: D(distribution.usd).mul(n), gross: null, fx: null, banks: balances },
    book.value,
    new Set(),
  )
  return { ...detail, net: detail.usd ? detail.p.dollars.minus(detail.usd) : null }
})
export const expiring = computed(() =>
  Array.from(new Set(book.value.certificates.map((c) => c.bank))).flatMap((bank) => {
    const dates = book.value.certificates
      .filter((c) => c.bank === bank && c.from <= today)
      .map(certEnd)
      .sort()
    const last = dates.at(-1)
    if (
      !last ||
      last < today ||
      Date.parse(last) - Date.parse(today) > 366 * 86400000 ||
      !certificateActive(book.value, today, bank)
    )
      return []
    return [{ bank, last }]
  }),
)
export function reminderDate(expiry: string, lead: number) {
  const day = new Date(Date.parse(expiry) - lead * 86400000).toISOString().slice(0, 10)
  return day > today ? day : today
}
export function calendar(expiry: string, lead: number) {
  const start = reminderDate(expiry, lead)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ACN Skatt//V2A//EN',
    'BEGIN:VEVENT',
    // A random ID keeps reminders for different banks apart without naming the bank.
    'UID:' + key() + '@acnskatt.local',
    'DTSTAMP:' +
      new Date()
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d+Z/, 'Z'),
    'DTSTART;VALUE=DATE:' + start.replaceAll('-', ''),
    'SUMMARY:V2A · ' + date(expiry),
    'BEGIN:VALARM',
    'TRIGGER:PT0S',
    'ACTION:DISPLAY',
    'DESCRIPTION:V2A',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }))
  a.download = 'V2A-' + expiry + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
