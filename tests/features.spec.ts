import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
const { version } = JSON.parse(readFileSync(resolve('package.json'), 'utf8'))
const rates = JSON.parse(readFileSync(resolve('data/renter.json'), 'utf8'))
const app = pathToFileURL(resolve('artifacts/ACN-Skatt.html')).href
const nav = (p: Page, id: string) => p.locator('nav [href="#' + id + '"]').click()
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
async function openDemo(p: Page, mode: 'simple' | 'full' = 'full') {
  await p.locator('button.choice.demo').click()
  await p.locator(`[data-demo="${mode}"]`).click()
}
const buy = { id: 'a', day: '2025-01-06', kind: 'buy', qty: 1, price: 100, bank: 'UBS', fx: 10 }
const book = (trades: unknown[]) => ({
  format: 'acn-skatt',
  version: 1,
  trades,
  certificates: [],
})
const open = async (p: Page, b: unknown) => {
  await p.locator('.json-input').setInputFiles({
    name: 'demo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(b)),
  })
  await expect(p.locator('.heroStats')).toBeVisible()
}
async function save(p: Page) {
  await button(p, 'Lagre fil').click()
  const event = p.waitForEvent('download')
  await button(p, 'Last ned fil').click()
  const file = await event
  return { name: file.suggestedFilename(), book: JSON.parse(await readFile(await file.path(), 'utf-8')) }
}
test.beforeEach(async ({ page: p }) => {
  await p.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'))
  await p.addInitScript(() => {
    Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true })
    Object.defineProperty(window, 'showOpenFilePicker', { value: undefined, configurable: true })
  })
  await p.goto(app)
  await p.evaluate(() => localStorage.setItem('acn-tour-seen', '1'))
})
for (const year of [2027, 2028]) {
  test(`demo og import bruker samme inntektsår etter nyttår ${year}`, async ({ page: p }) => {
    await p.clock.setFixedTime(new Date(`${year}-01-01T12:00:00Z`))
    for (const mode of ['simple', 'full'] as const) {
      await p.goto(app)
      await openDemo(p, mode)
      await expect(p.locator('.heroStats')).toContainText(`Brutto utbytte i ${year - 1}`)
      await nav(p, 'report')
      await expect(p.getByLabel('Inntektsår', { exact: true })).toHaveValue(String(year - 1))
    }
    await p.goto(app)
    await button(p, 'Excel eller CSV').click()
    await p.locator('dialog input[type=file]').setInputFiles({
      name: 'kjop.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Dato;Antall\n2024-11-01;10\n2026-11-01;1'),
    })
    await button(p, 'Legg til 2 kjøp').click()
    await expect(p.locator('.heroStats')).toContainText(`Brutto utbytte i ${year - 1}`)
    await nav(p, 'report')
    await expect(p.getByLabel('Inntektsår', { exact: true })).toHaveValue(String(year - 1))
  })
}
test('manglende skjermingsrente gir kontaktvalg fra 1. februar i Oslo', async ({ page: p }) => {
  const year = Math.max(...Object.keys(rates).map(Number)) + 1
  for (const overdue of [false, true]) {
    await p.clock.setFixedTime(new Date(`${year + 1}-01-31T${overdue ? '23:00:00' : '22:59:59'}Z`))
    await p.goto(app)
    await open(p, book([{ ...buy, day: `${year}-01-06` }]))
    await nav(p, 'report')
    const notice = p
      .locator('.notice')
      .filter({ hasText: `Vi mangler skjermingsrenten for ${year}.` })
      .first()
    await expect(notice).toBeVisible()
    await expect(notice.getByText(/i løpet av januar/)).toHaveCount(overdue ? 0 : 1)
    await expect(notice.getByRole('link', { name: /Skatteetaten/ })).toHaveCount(overdue ? 1 : 0)
    await expect(notice.getByRole('button', { name: /e-post til utvikleren/ })).toHaveCount(overdue ? 1 : 0)
  }
})
test('Kurser og satser varsler om fjorårets rente også uten aksjer ved årsskiftet', async ({ page: p }) => {
  const year = Math.max(...Object.keys(rates).map(Number)) + 1
  await p.clock.setFixedTime(new Date(`${year + 1}-01-15T12:00:00Z`))
  await p.goto(app)
  await open(p, book([{ ...buy, day: `${year + 1}-01-06` }]))
  await nav(p, 'data')
  const notice = p.getByText(`Vi mangler skjermingsrenten for ${year}.`)
  await expect(notice).toBeVisible()
  await button(p, 'Legg inn midlertidig rente').click()
  await expect(p.locator('dialog').getByLabel('Inntektsår')).toHaveValue(String(year))
  await p.getByLabel('Rente i prosent').fill('3,1')
  await button(p, 'Bruk i denne økten').click()
  await expect(notice).toHaveCount(0)
  await button(p, 'Angre').click()
  await expect(notice).toBeVisible()
})
test('utbyttegrafen beholder 2026 før og etter at skjermingsrenten kommer', async ({ page: p }) => {
  await p.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'))
  await p.goto(app)
  await openDemo(p)
  const missingRate = 'Vi mangler skjermingsrenten for 2026.'
  if (rates[2026] === undefined) {
    await expect(p.locator('.returns')).toContainText(missingRate)
    await expect(p.locator('.net-result')).toHaveText('–')
    for (const route of ['report', 'shield', 'simulate']) {
      await nav(p, route)
      await expect(p.locator('main')).toContainText(missingRate)
      await button(p, 'Legg inn midlertidig rente').click()
      await expect(p.locator('dialog').getByLabel('Inntektsår')).toHaveValue('2026')
      await button(p, 'Avbryt').click()
    }
  }
  await nav(p, 'div')
  const chart = p.locator('.divplots .chart').last()
  await expect(chart).toHaveAttribute(
    'aria-label',
    /2025\s+Brutto utbytte:.*2026\s+Brutto utbytte.*2027\s+Brutto utbytte:/s,
  )
  await chart.press('ArrowLeft')
  await chart.press('ArrowLeft')
  await expect(chart.locator('.tip')).toContainText('2026')
  if (rates[2026] === undefined) {
    await expect(chart.locator('.tip')).toContainText('fordeling mangler')
    await expect(chart.locator('.tip')).not.toContainText('Skattepliktig utbytte')
    await expect(p.locator('.divplots')).toContainText(missingRate)
    await button(p, 'Legg inn midlertidig rente').click()
    await p.getByLabel('Rente i prosent').fill('3,1')
    await button(p, 'Bruk i denne økten').click()
  }
  await expect(chart).toHaveAttribute('aria-label', /2026\s+Brutto utbytte: .*kr\s+Skattepliktig utbytte:/)
  await nav(p, 'home')
  await expect(p.locator('.net-result')).not.toHaveText('–')
  await nav(p, 'simulate')
  await expect(p.locator('.sale-lots')).toBeVisible()
})
test('JSON-fil åpnes uten omvisning, men brukerveiledningen kan starte den', async ({ page: p }) => {
  await p.evaluate(() => localStorage.removeItem('acn-tour-seen'))
  await open(p, book([buy]))
  await expect(p.locator('.acn-tour')).toHaveCount(0)
  await nav(p, 'help')
  const helpGroup = p.locator('nav > div').filter({ hasText: 'Hjelp og veiledning' })
  await expect(helpGroup.getByRole('link', { name: 'Brukerveiledning' })).toBeVisible()
  const guide = p.getByRole('link', { name: 'guide.acnskatt.app' })
  await expect(guide).toHaveAttribute('href', 'https://guide.acnskatt.app')
  await expect(guide).toHaveAttribute('target', '_blank')
  await p.locator('.pagehead').getByRole('button', { name: 'Start omvisning' }).click()
  await expect(p.locator('.acn-tour')).toContainText('JSON-fil')
  await expect(p.locator('.heroStats')).toContainText('773 aksjer')
  await expect(p.locator('.fileitem')).not.toContainText('demo.json')
  await button(p, 'Avslutt omvisning').click()
  await expect(p.locator('h1')).toHaveText('Brukerveiledning')
  expect((await save(p)).book).toEqual(book([buy]))
})
test('versjon, språk, rapport og valg av utskrift', async ({ page: p }) => {
  await expect(p.locator('.version')).toContainText(version)
  await p.locator('.lang').click()
  await p.locator('.version').click()
  await expect(p.locator('dialog')).toContainText('Release notes')
  await p.keyboard.press('Escape')
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('lang', 'en')
  await openDemo(p)
  await p.locator('.pieces summary').first().click()
  await expect(p.locator('.bar-row').first()).toContainText('Share price')
  await nav(p, 'report')
  const before = await p.locator('.reportrow strong').allTextContents()
  await expect(p.locator('.annual')).toContainText('Deduction for risk-free return')
  await p.evaluate(() => {
    window.print = () =>
      document.body.setAttribute('data-printed', String(!document.querySelector('dialog[open]')))
  })
  await p.locator('.pagehead').getByRole('button', { name: 'Print / PDF' }).click()
  await p.locator('.print-choice select').selectOption({ index: 1 })
  await p.locator('.print-choice button').click()
  await expect(p.locator('body')).toHaveAttribute('data-printed', 'true')
  await p.emulateMedia({ media: 'print' })
  await expect(p.locator('.annual table').first()).toBeHidden()
  await expect(p.locator('.annual .report-main').first()).toBeVisible()
  await p.emulateMedia({ media: 'screen' })
  await p.locator('.lang').click()
  await expect(p.locator('h1')).toContainText('Skattemelding')
  expect((await p.locator('.reportrow strong').allTextContents()).map((s) => s.replace(/\D/g, ''))).toEqual(
    before.map((s) => s.replace(/\D/g, '')),
  )
})
test('skjuler føringshjelpen og sentrerer tall ved siden av teksten på mobil', async ({ page: p }) => {
  await open(p, book([buy]))
  await nav(p, 'report')
  await p.setViewportSize({ width: 320, height: 750 })
  const help = p.locator('.report-intro p')
  await expect(help).toBeHidden()
  await p.getByText('Hvor fører jeg tallene i skattemeldingen?').click()
  await expect(help).toBeVisible()
  await expect(help).toContainText('Utenlandske aksjer')
  const rows = p.locator('.reportrow')
  await expect(rows).toHaveCount(4)
  for (const row of await rows.all()) {
    const text = await row.locator('div').boundingBox()
    const value = await row.locator('strong').boundingBox()
    expect(text!.width).toBeLessThanOrEqual((await row.boundingBox())!.width / 2)
    expect(value!.x - text!.x - text!.width).toBeGreaterThanOrEqual(16)
    expect(value!.y + value!.height / 2).toBeCloseTo(text!.y + text!.height / 2, 0)
  }
})
test('viser formue og skattepliktig utbytte i USD uten manuell kurs', async ({ page: p }) => {
  await open(p, book([buy]))
  const net = p.locator('.callout dl div').filter({ hasText: 'Skattepliktig utbytte' }).locator('dd')
  const nok = await net.innerText()
  await nav(p, 'report')
  const row = (name: string) => p.locator('.reportrow').filter({ hasText: name })
  await expect(row('Skattepliktig utbytte').locator('strong')).toHaveText(nok)
  await expect(p.locator('.account-fields')).toContainText('IE00B4BNMY34')
  await expect(p.locator('.report-sums h2')).toHaveText([
    /Grunnlag/,
    /Utbytte for inntektsåret/,
    /Skjermingsfradrag/,
  ])
  await button(p, 'USD').click()
  await expect(p.locator('.report-main input')).toHaveCount(0)
  await expect(row('Formue').locator('strong')).toHaveText('268 USD')
  await expect(row('Skattepliktig utbytte').locator('strong')).toHaveText('≈ 3 USD')
  await expect(row('Anvendt skjerming').locator('strong')).toHaveText('36 kr')
  await button(p, 'NOK').click()
  await expect(row('Skattepliktig utbytte').locator('strong')).toHaveText(nok)
})
test('salg av hele beholdningen viser tap og gevinst separat og inkluderer brukt skjerming', async ({
  page: p,
}) => {
  await open(
    p,
    book([
      { ...buy, day: '2024-12-20', qty: 2, bank: 'DNB' },
      { ...buy, id: 'b', kind: 'sale', day: '2025-01-06', price: 110, bank: 'DNB' },
      { ...buy, id: 'c', kind: 'sale', day: '2025-01-07', price: 90, bank: 'DNB' },
    ]),
  )
  const values = ['0', '0 kr', '0 kr', '61 kr', '100 kr', '39 kr']
  await expect(p.locator('.callout dd')).toHaveText(values)
  await nav(p, 'report')
  await expect(p.locator('.account-fields dd').nth(1)).toContainText('DNB')
  await expect(p.locator('.reportrow strong')).toHaveText(values)
  await p.locator('.report-main .trace-trigger').first().click()
  await expect(p.locator('.trace option:checked')).toHaveText('Anvendt skjerming')
  await expect(p.locator('.trace-total strong')).toHaveText('39,00 kr')
  await p.keyboard.press('Escape')
  await button(p, 'USD').click()
  await expect(p.locator('.reportrow strong').nth(2)).toHaveText('0 USD')
})
test('innliming, hull, utelatte rader og angre en hel import', async ({ page: p }) => {
  await button(p, 'Start tom portefølje').click()
  await nav(p, 'trades')
  await button(p, 'Lim inn kjøp').click()
  await p.locator('textarea').fill('01.05.2024 5\n01.05.2025 3\n01.05.2025 3\n2027-02-01 2\n2024-05-02 1')
  await button(p, 'Forhåndsvis').click()
  await expect(p.locator('dialog')).toContainText('8 aksjer · 3 utelatt')
  await p.getByLabel('Bank rad 2').fill('DNB')
  await button(p, 'Legg til 2 kjøp').click()
  await p.locator('.rounds summary').click()
  await p.locator('.rounds .line').filter({ hasText: '01.11.2024' }).getByText('Deltok ikke').click()
  await expect(p.locator('.rounds')).toContainText('01.11.2024 · Deltok ikke')
  await p.locator('.history button').first().click()
  await p.locator('.history button').first().click()
  await expect(p.locator('main tbody tr')).toHaveCount(0)
  await p.locator('.history button').last().click()
  await expect(p.locator('main tbody tr')).toHaveCount(2)
  await p.locator('main tbody tr button.link').first().click()
  await expect(p.locator('dialog')).toContainText('Bank ved kjøp · DNB')
  await button(p, 'Per aksje').click()
  await expect(p.locator('dialog tbody tr')).toHaveCount(2)
  await p.keyboard.press('Escape')
  const result = await save(p)
  expect(result.book.trades.map((t: { bank: string }) => t.bank)).toEqual(['UBS', 'DNB'])
  await p.setViewportSize({ width: 320, height: 780 })
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
test('slipp fil, prøv delsalg og årsskifte, lagre kun virkelig salg med valgt kjøp', async ({
  page: p,
}) => {
  const original = book([buy, { ...buy, id: 'b', price: 120 }])
  await p.locator('.choice.primary').evaluate((el, raw) => {
    const dt = new DataTransfer()
    dt.items.add(new File([raw], 'aksjer_2026-12-01_13-00-00.json', { type: 'application/json' }))
    el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }))
  }, JSON.stringify(original))
  await expect(p.locator('.heroStats')).toContainText('2 aksjer')
  await nav(p, 'simulate')
  const params = p.locator('.form-grid input')
  await params.nth(0).fill('1')
  await params.nth(1).fill('130')
  await params.nth(2).fill('10')
  await expect(p.locator('.calcbox .line strong')).toHaveText('300,00 kr')
  await p.locator('.split-pick input').first().fill('0')
  await p.locator('.split-pick input').last().fill('1')
  await expect(p.locator('.calcbox .line strong')).toHaveText('100,00 kr')
  await button(p, 'Før og etter årsskiftet').click()
  await expect(p.locator('.scenario')).toHaveCount(2)
  const unchanged = await save(p)
  expect(unchanged.book).toEqual(original)
  expect(unchanged.name).toBe('aksjer_2026-12-26_13-00-00.json')
  await nav(p, 'trades')
  await button(p, 'Registrer salg').click()
  await p.locator('dialog input[type=date]').fill('2025-03-03')
  await p.getByPlaceholder('Hele aksjer').fill('1')
  await p.getByPlaceholder('0,00').first().fill('130')
  await p.locator('dialog details summary').click()
  await p.getByPlaceholder('Bruk felles kurs').fill('10')
  await p.locator('.split-pick input').first().fill('0')
  await p.locator('.split-pick input').last().fill('1')
  await p.locator('dialog button.primary').click()
  await nav(p, 'report')
  await expect(
    p.locator('.reportrow').filter({ hasText: 'Skattepliktig gevinst' }).locator('strong'),
  ).toHaveText('100 kr')
  expect((await save(p)).book.trades[2].picks).toEqual([{ id: 'b', qty: 1 }])
})
test('V2A for én av to banker, kalenderfil, utløp og neste utbetaling', async ({ page: p }) => {
  await open(
    p,
    book([
      { ...buy, qty: 10 },
      { ...buy, qty: 10, bank: 'DNB', id: 'b' },
    ]),
  )
  await nav(p, 'tax')
  await button(p, 'Legg til V2A').click()
  await p.locator('dialog select').selectOption('UBS')
  await p.getByLabel('Aktiv fra').fill('2021-11-01')
  await button(p, 'Lagre V2A').click()
  await expect(p.locator('main')).toContainText('V2A utløper snart')
  const row = p.locator('.tax-grid tbody tr').first()
  await expect(row.locator('.v2a-row').first()).toContainText('Registrert')
  await expect(row.locator('.v2a-row').last()).toContainText('Bruk V2A')
  const download = p.waitForEvent('download')
  await button(p, 'Påminnelse om fornyelse').click()
  const content = await readFile(await (await download).path(), 'utf8')
  expect(content).toContain('BEGIN:VEVENT')
  expect(content).not.toMatch(/UBS|DNB|aksjer/)
  await nav(p, 'div')
  await expect(p.locator('.next-payment')).toContainText('12.02.2027')
  await expect(p.locator('.next-payment h2')).toHaveText('$1,71 per aksje')
  await expect(p.locator('.next-payment')).toContainText('$34,20')
  await expect(p.locator('.next-payment')).toContainText('$25,64')
})

test('skattemeldingen viser utbetalende bank selv etter flytting av alle aksjene', async ({ page: p }) => {
  await open(p, book([buy, { day: '2025-03-01', id: 'm', kind: 'move', bank: 'UBS', qty: 1, to: 'DNB' }]))
  await nav(p, 'report')
  const banks = p.locator('.account-fields dd').nth(1)
  await expect(banks).toContainText('DNB')
  await expect(banks).toContainText('UBS')
  await expect(p.getByText('Tallene gjelder alle banker samlet.', { exact: false })).toBeVisible()
})
test('skattemeldingen bruker lagret utbetalingsbank ved flytting før utbetaling', async ({ page: p }) => {
  await open(p, {
    ...book([buy, { day: '2025-02-01', id: 'm', kind: 'move', bank: 'UBS', qty: 1, to: 'DNB' }]),
    dividendBanks: { '2025-02-14': [{ bank: 'DNB', qty: 1 }] },
  })
  await nav(p, 'report')
  await expect(p.locator('.account-fields dd').nth(1)).toHaveText('DNB')
  await expect(p.getByText('Tallene gjelder alle banker samlet.', { exact: false })).toHaveCount(0)
})
test('flytting etter ex-dagen, delvis utbetaling, banktall og angre', async ({ page: p }) => {
  const original = {
    ...book([
      { ...buy, qty: 10 },
      { day: '2025-02-01', id: 'm', kind: 'move', bank: 'UBS', qty: 10, to: 'DNB' },
    ]),
    certificates: [{ from: '2025-01-01', bank: 'UBS' }],
  }
  await open(p, original)
  await expect(p.locator('.heroStats')).toContainText('1 bank · ACN')
  await nav(p, 'tax')
  const row = p.locator('.tax-grid tbody tr').filter({ hasText: '14.02.2025' })
  await expect(row.locator('td b').first()).toHaveText('0,00')
  await row.locator('summary').click()
  await row.locator('input').first().fill('6')
  await row.locator('input').last().fill('4')
  await button(p, 'Bruk fordeling').click()
  await expect(row.locator('td b').first()).not.toHaveText('0,00')
  await p.locator('.history button').first().click()
  await expect(row.locator('td b').first()).toHaveText('0,00')
})
test('mellomliggende underskudd vises også etter senere kjøp og tastefeil gir varsel', async ({
  page: p,
}) => {
  await open(
    p,
    book([
      { ...buy, qty: 10 },
      { ...buy, id: 's', day: '2025-02-03', bank: 'DNB', qty: 4, kind: 'sale' },
      { ...buy, id: 'b', day: '2025-02-04', bank: 'DNB', qty: 4 },
    ]),
  )
  await expect(p.locator('main')).toContainText('DNB · 03.02.2025 · Mangler 4')
  await nav(p, 'trades')
  await button(p, 'Registrer salg').click()
  await p.getByPlaceholder('Hele aksjer').fill('10')
  await p.getByPlaceholder('0,00').first().fill('2400')
  await expect(p.locator('dialog')).toContainText('Er dette totalbeløpet?')
})

test('gammel frakoblet kopi varsler om markedsverdi og viser ferdige år', async ({ page: p }) => {
  await p.clock.setFixedTime(new Date('2040-06-18T12:00:00Z'))
  await p.reload()
  await openDemo(p)
  await expect(p.locator('main')).toContainText('Markedsverdien bygger på eldre kurser')
  await expect(p.locator('main')).toContainText('År med fullstendig tallgrunnlag')
  await button(p, 'Se oppdateringer').click()
  await expect(p.locator('main')).toContainText('Fellesdata')
})

test('viser felthjelp ved ugyldig JSON og beholder forrige portefølje til en gyldig fil åpnes', async ({
  page: p,
}) => {
  await open(p, book([buy]))
  const invalid = { ...book([buy]), certificates: [{ from: '2024-02-01' }] }
  await p.locator('.json-input').setInputFiles({
    name: 'bank.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(invalid)),
  })
  await expect(p.locator('dialog [role=alert]')).toContainText('certificates[0].bank')
  const panels = p.locator('.file-panes pre')
  await expect(panels).toHaveCount(2)
  await expect(panels.last().locator('mark')).toContainText('"bank"')
  expect(JSON.parse(await panels.first().innerText())).toEqual(invalid)
  await p.locator('.field-reference summary').click()
  const guide = p.locator('dialog .field-reference')
  for (const field of [
    'format',
    'version',
    'trades',
    'certificates',
    'skipped',
    'dividendBanks',
    'qty',
    'picks',
    'from',
    'until',
  ]) {
    await expect(
      guide
        .locator('dt')
        .filter({ hasText: new RegExp('^' + field + '$') })
        .first(),
    ).toBeVisible()
  }
  await expect(guide).toContainText('UBS utbytte for 936 aksjer og DNB for 4')
  const simple = p.locator('dialog .sample-file').getByRole('button', { name: 'Enkel', exact: true })
  await expect(simple).toHaveAttribute('aria-pressed', 'true')
  await simple.click()
  expect(JSON.parse(await panels.last().innerText()).trades).toHaveLength(11)
  await expect(panels.last().locator('mark')).toContainText('"bank"')
  const next = p.waitForEvent('download')
  await button(p, 'Last ned eksempel').click()
  const sample = await readFile(await (await next).path())
  expect(JSON.parse(sample.toString())).toEqual(JSON.parse(await panels.last().innerText()))
  await p.keyboard.press('Escape')
  await expect(p.locator('.heroStats')).toContainText('1 aksje')
  await p.locator('.json-input').setInputFiles({
    name: 'ugyldig.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"x": "<img onerror=alert(1)>",}'),
  })
  await expect(p.locator('.file-panes img')).toHaveCount(0)
  await expect(panels.first()).toContainText('<img')
  const picker = p.waitForEvent('filechooser')
  await button(p, 'Velg fil på nytt').click()
  await (await picker).setFiles({ name: 'eksempel.json', mimeType: 'application/json', buffer: sample })
  await expect(p.locator('.heroStats')).toContainText('130 aksjer')
})
test('leser CSV, retter bank, skjuler avklarte ESPP-hull og beholder valgene i JSON', async ({
  page: p,
}) => {
  await button(p, 'Excel eller CSV').click()
  await p.locator('dialog input[type=file]').setInputFiles({
    name: 'liste.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('\uFEFFDato;Antall aksjer\r\n01.11.2025;4\r\n2026-11-01;10'),
  })
  await expect(p.locator('dialog tbody select')).toHaveCount(0)
  await button(p, 'Rediger type og bank').click()
  await p.getByLabel('Bank rad 2').fill('DNB')
  await button(p, 'Vis enkel oversikt').click()
  await expect(p.locator('dialog tbody')).toContainText('DNB')
  await button(p, 'Legg til 2 kjøp').click()
  await nav(p, 'trades')
  await p.locator('.rounds summary').click()
  await button(p, 'Deltok ikke').click()
  await expect(p.locator('.rounds')).toHaveCount(0)
  const result = await save(p)
  expect(result.book.trades.map((t: typeof buy) => t.bank)).toEqual(['DNB', 'UBS'])
  expect(result.book.skipped).toEqual(['2026-05-01'])
})
test('tilpasset V2A-periode styrer både utbetalinger og kalenderfil og kan redigeres', async ({
  page: p,
}) => {
  await open(p, book([buy]))
  await nav(p, 'tax')
  await expect(p.locator('main input[type=date]')).toHaveCount(0)
  await button(p, 'Legg til V2A').click()
  await p.getByLabel('Aktiv fra').fill('2025-01-06')
  const until = p.getByLabel('Gyldig til og med')
  await expect(until).toHaveValue('2030-12-31')
  await until.fill('2027-09-01')
  await button(p, 'Lagre V2A').click()
  await p.locator('.reminder-group select').selectOption('30')
  const next = p.waitForEvent('download')
  await button(p, 'Påminnelse om fornyelse').click()
  const file = await next
  expect(file.suggestedFilename()).toBe('V2A-2027-09-01.ics')
  const ics = await readFile(await file.path(), 'utf-8')
  expect(ics).toContain('DTSTART;VALUE=DATE:20270802')
  expect(ics).toContain('BEGIN:VALARM')
  await p.getByRole('button', { name: /Rediger V2A/ }).click()
  await until.fill('2025-02-14')
  await button(p, 'Lagre V2A').click()
  await expect(p.locator('.reminder-group')).toHaveCount(0)
  await expect(p.locator('.tax-grid .v2a-row .green')).toHaveCount(1)
  expect((await save(p)).book.certificates).toEqual([
    { bank: 'UBS', from: '2025-01-06', until: '2025-02-14' },
  ])
})
test('viser grunnlaget bak skjerming, salg, utbytte og kildeskatt med samme summer som kortene', async ({
  page: p,
}) => {
  await openDemo(p)
  await nav(p, 'report')
  const shield = p.locator('.report-sums .card').filter({ hasText: 'Skjermingsfradrag' })
  const amount = await shield
    .locator('.line')
    .filter({ hasText: 'Brukt på utbytte' })
    .locator('strong')
    .innerText()
  await p.locator('.report-main .trace-trigger').first().click()
  await p.locator('.trace select').selectOption('used')
  const total = p.locator('.trace-total strong')
  await expect(total).toHaveText(amount)
  await p.locator('.trace-row>button').nth(2).click()
  const detail = p.locator('.trace-parts')
  for (const text of ['Ex-dato', 'USD/NOK', 'Egen registrering', 'Fellesdata', 'Brukt på utbytte'])
    await expect(detail).toContainText(text)
  await p.locator('.trace select').selectOption('gain')
  await expect(p.locator('.trace-row')).toHaveCount(8)
  await p.keyboard.press('Escape')
  const roundedTotal = async () => {
    const text = await total.innerText()
    expect(text).toMatch(/,\d{2} kr$/)
    return Math.round(Number(text.replace(/\s|kr/g, '').replace(',', '.'))).toLocaleString('nb-NO') + ' kr'
  }
  await nav(p, 'shield')
  await p.locator('.sumdiv .trace-trigger').click()
  await expect(p.locator('.sumdiv strong')).toHaveText(await roundedTotal())
  await p.keyboard.press('Escape')
  const heights = await p
    .locator('.report-sums .card')
    .evaluateAll((cards) => cards.map((card) => card.clientHeight))
  expect(heights[0]).toBe(heights[1])
  await expect(p.locator('.report-sums .chart')).toHaveAttribute(
    'aria-label',
    /Til neste år: .*kr\s+Anvendt skjerming:/,
  )
  await nav(p, 'tax')
  for (const card of await p.locator('.taxcards .card').all()) {
    await card.locator('.trace-trigger').click()
    await expect(card.locator('strong')).toHaveText(await roundedTotal())
    await p.keyboard.press('Escape')
  }
  await nav(p, 'div')
  await p.locator('.sumdiv .trace-trigger').click()
  await expect(p.locator('.sumdiv strong')).toHaveText(await roundedTotal())
  await p.locator('.trace select').selectOption('usd')
  await expect(total).toContainText('$')
  await p.keyboard.press('Escape')
  await nav(p, 'home')
  await p.locator('.lang').click()
  await expect(p.locator('.trace-trigger')).toHaveCount(1)
  await expect(p.locator('.card').filter({ has: p.locator('.trace-trigger') })).toContainText('ESPP')
  await p.locator('.trace-trigger').click()
  await expect(p.locator('.trace')).toContainText('How this figure is calculated')
  await p.setViewportSize({ width: 320, height: 750 })
  await p.locator('.trace-row>button').first().click()
  expect(await p.locator('.trace').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
})

test('viser kontakt og ansvar uten å legge en e-postadresse i siden', async ({ page: p }) => {
  const contact = p.locator('.creator button')
  const address = ['simen', 'fondevik'].join('.') + '@' + ['accenture', 'com'].join('.')
  await expect(contact).toHaveText('Simen Keiland Fondevik')
  expect((await p.content()).toLowerCase()).not.toContain(address)
  await expect(p.locator('a[href^="mailto:"]')).toHaveCount(0)
  // Capture the intent locally. Never start an external application during a test.
  await p.evaluate(() => {
    HTMLAnchorElement.prototype.click = function () {
      document.documentElement.dataset.contact = this.href
    }
  })
  await contact.evaluate((b) => (b as HTMLButtonElement).click())
  await expect(p.locator('html')).not.toHaveAttribute('data-contact')
  await contact.click()
  await expect(p.locator('html')).toHaveAttribute('data-contact', 'mailto:' + address)
  await expect(p.locator('a[href^="mailto:"]')).toHaveCount(0)
  await p.locator('.entry-footer .disclaimer').click()
  await expect(p.locator('dialog')).toContainText('Jeg bruker selv appen')
  await p.keyboard.press('Escape')
  await openDemo(p)
  await expect(contact).toBeVisible()
  await button(p, 'Flere detaljer').click()
  await expect(p.locator('nav [href="#shield"]')).toHaveClass(/active/)
  await nav(p, 'help')
  const github = p.locator('a[href="https://github.com/simenkf/acn-skatt"]')
  const email = p.getByRole('button', { name: /^Send e-post Simen/ })
  const left = await github.boundingBox()
  const right = await email.boundingBox()
  if (!left || !right) throw new Error('Mangler GitHub-lenke eller e-postknapp')
  expect(right.y).toBe(left.y)
  expect(right.x).toBeGreaterThan(left.x)
  await p.evaluate(() => delete document.documentElement.dataset.contact)
  expect((await p.content()).toLowerCase()).not.toContain(address)
  await email.click()
  await expect(p.locator('html')).toHaveAttribute('data-contact', 'mailto:' + address)
  await p.evaluate(() => delete document.documentElement.dataset.contact)
  await p.getByRole('button', { name: /kalenderinvitasjon/ }).click()
  await expect(p.locator('html')).toHaveAttribute('data-contact', 'mailto:' + address)
  await nav(p, 'report')
  await p.locator('.lang').click()
  await p.locator('.report-intro summary').click()
  await p.locator('.report-intro .disclaimer').click()
  await expect(p.locator('dialog')).toContainText('my own tax return')
  await p.keyboard.press('Escape')
  await p.locator('footer .disclaimer').click()
  await expect(p.locator('dialog')).toContainText('Disclaimer')
})
test('egen bank i V2A kan gjenbrukes ved kjøp og lagres uten tomme felt', async ({ page: p }) => {
  await open(p, book([buy]))
  await nav(p, 'tax')
  const add = button(p, 'Legg til V2A'),
    store = button(p, 'Lagre V2A')
  const name = p.getByLabel('Navn på bank')
  await add.click()
  await p.locator('dialog select').selectOption('')
  await name.fill('   ')
  await expect(store).toBeDisabled()
  await name.fill('  Min bank  ')
  await p.getByLabel('Aktiv fra').fill('2025-01-01')
  await store.click()
  await expect(p.locator('.v2a-info b')).toHaveText('Min bank')
  await add.click()
  await p.locator('dialog select').selectOption('')
  await name.fill('MIN BANK')
  await p.getByLabel('Aktiv fra').fill('2025-01-01')
  await expect(store).toBeDisabled()
  await expect(p.locator('dialog [role=alert]')).toContainText('samme startdato')
  await p.keyboard.press('Escape')
  const result = await save(p)
  expect(result.book).toEqual({ ...book([buy]), certificates: [{ bank: 'Min bank', from: '2025-01-01' }] })
  await p.reload()
  await open(p, result.book)
  await nav(p, 'trades')
  await button(p, 'Legg til kjøp').click()
  await expect(p.locator('dialog select option').filter({ hasText: 'Min bank' })).toHaveCount(1)
})
test('bytter eksempel, velger snarveier og åpner den viste filen med korrekt bankfordeling', async ({
  page: p,
}) => {
  await p.locator('.json-input').setInputFiles({
    name: 'brutt.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{'),
  })
  const sample = p.locator('.sample-file')
  await expect(button(p, 'Enkel')).toHaveAttribute('aria-pressed', 'true')
  await button(p, 'Sammensatt').click()
  const mark = sample.locator('mark')
  await button(p, 'Vanlig salg').click()
  await expect(mark).toContainText('"s1"')
  await expect(mark).not.toContainText('"picks"')
  await button(p, 'Fordelt salg').click()
  await expect(mark).toContainText('"s2"')
  await expect(mark).toContainText('"picks"')
  await expect(mark).toContainText('"k3"')
  await button(p, 'Bankfordeling').click()
  await expect(mark).toContainText('"dividendBanks"')
  await expect(sample).toContainText('DNB for 4')
  const next = p.waitForEvent('download')
  await button(p, 'Last ned eksempel').click()
  const file = await next
  expect(file.suggestedFilename()).toContain('sammensatt')
  const data = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(JSON.parse(await sample.locator('pre').innerText())).toEqual(data)
  await p.keyboard.press('Escape')
  await open(p, data)
  expect((await save(p)).book).toEqual(data)
  await nav(p, 'tax')
  const row = p.locator('.tax-grid tbody tr').filter({ hasText: '14.02.2025' })
  await expect(row.locator('.v2a-row').first()).toContainText('UBS · 936')
  await expect(row.locator('.v2a-row').last()).toContainText('DNB · 4')
  await expect(row.locator('td b')).toHaveText('1,48')
  await row.locator('summary').click()
  await button(p, 'Tilbakestill til før ex-dato').click()
  await expect(row.locator('td b')).toHaveText('0,00')
  await expect(row.locator('summary')).toContainText('Hvilken bank betalte utbyttet?')
  expect((await save(p)).book).not.toHaveProperty('dividendBanks')
})
test('engelsk brukerveiledning inneholder begge eksemplene uten å måtte åpne en ugyldig fil', async ({
  page: p,
}) => {
  await openDemo(p)
  await p.locator('.lang').click()
  await nav(p, 'help')
  await p.locator('.example-guide summary').click()
  await button(p, 'Mixed').click()
  await button(p, 'Paying banks').click()
  await expect(p.locator('.sample-note')).toContainText('UBS paid dividends on 936 shares')
  await button(p, 'Simple').click()
  await expect(p.locator('.sample-file pre')).not.toContainText('dividendBanks')
  await p.setViewportSize({ width: 320, height: 780 })
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})
test('flytting finner registrert bank uavhengig av store bokstaver', async ({ page: p }) => {
  await open(p, { ...book([buy]), certificates: [{ bank: 'Nordnet', from: '2025-01-01' }] })
  await nav(p, 'tax')
  await expect(p.locator('.v2a-row button svg').first()).toBeVisible()
  await nav(p, 'trades')
  await button(p, 'Flytt aksjer').click()
  await p.locator('dialog input[type=date]').fill('2025-01-07')
  await p.getByLabel('Antall aksjer').fill('1')
  await p.getByLabel('Til bank').fill('nordnet')
  await p.locator('dialog button.primary').click()
  const { book: saved } = await save(p)
  expect(saved.trades[1].to).toBe('Nordnet')
})
test('rapporten merker midlertidig valutakurs fra 1. januar året etter', async ({ page: p }) => {
  await open(p, book([buy]))
  await nav(p, 'data')
  await button(p, 'Legg inn verdi').click()
  await p.locator('dialog select').selectOption('fx')
  await p.locator('dialog input[type=date]').fill('2026-01-01')
  await p.locator('dialog input[inputmode=decimal]').fill('20')
  await p.locator('dialog button.primary').click()
  await nav(p, 'report')
  await p.emulateMedia({ media: 'print' })
  await expect(p.locator('p.printonly')).toContainText('Midlertidige verdier')
  await expect(p.locator('.annual')).toContainText('01.01.2026')
})
test('utbytte over nyttår venter på betalingskurs uten å telle fremtidig kontantutbytte', async ({
  page: p,
}) => {
  const payouts = JSON.parse(readFileSync(resolve('data/utbytter.json'), 'utf8'))
  const y = Number(payouts.at(-1).pay.slice(0, 4)) + 1
  await p.clock.setFixedTime(new Date(`${y}-12-26T12:00:00Z`))
  await p.reload()
  await open(p, book([{ ...buy, day: `${y}-12-01` }]))
  await nav(p, 'data')
  await button(p, 'Legg inn verdi').click()
  const dialog = p.locator('dialog')
  await dialog.locator('select').selectOption('div')
  await dialog.getByLabel('Vedtaksdato').fill(`${y}-12-02`)
  await dialog.getByLabel('Ex-dato').fill(`${y}-12-15`)
  await dialog.getByLabel('Utbetalingsdato').fill(`${y + 1}-01-10`)
  await dialog.getByLabel('USD per aksje').fill('2')
  await dialog.locator('button.primary').click()
  await nav(p, 'div')
  await expect(p.locator('.divplots')).toContainText(
    `Vi venter på USD/NOK for utbetalingsdatoen 10.01.${y + 1}`,
  )
  await expect(p.locator('.sumdiv')).toContainText('0 utbetalinger')
  await nav(p, 'report')
  await button(p, `USD/NOK · 10.01.${y + 1}`).click()
  await dialog.getByLabel('NOK per USD').fill('10')
  await dialog.locator('button.primary').click()
  await expect(p.locator('.payouts')).toContainText('20,00 kr')
  await nav(p, 'div')
  await expect(p.locator('.sumdiv')).toContainText('0 utbetalinger')
})
test('tilbyr sletting av gammelt utkast ved kryptering og varsler om ny dato', async ({ page: p }) => {
  await p.evaluate((b) => localStorage.setItem('acn-skatt-v1-draft', b), JSON.stringify(book([buy])))
  await p.reload()
  await open(p, book([buy]))
  const draft = () => p.evaluate(() => localStorage.getItem('acn-skatt-v1-draft'))
  for (const accept of [false, true]) {
    await button(p, 'Lagre fil').click()
    if (!accept) {
      await p.getByLabel('Beskytt filen med passord').check()
      for (const field of await p.locator('dialog input[type=password]').all())
        await field.fill('syntetisk-passord')
    }
    p.once('dialog', (d) => (accept ? d.accept() : d.dismiss()))
    await button(p, 'Last ned fil').click()
    await expect(p.locator('dialog')).toHaveCount(0)
    expect(!!(await draft())).toBe(!accept)
  }
  const warning = p.getByText('Datoen er endret siden du åpnet appen.')
  await expect(warning).toHaveCount(0)
  await p.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'))
  await p.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(warning).toBeVisible()
})
