import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { zipSync, strToU8 } from 'fflate'
const url = pathToFileURL(resolve('artifacts/ACN-Skatt.html')).href
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'))
})
async function openDemo(page: Page, mode: 'simple' | 'full' = 'full') {
  await page.locator('button.choice.demo').click()
  await page.locator(`[data-demo="${mode}"]`).click()
}
async function launch(page: Page, direct = false) {
  if (!direct)
    await page.addInitScript(() => {
      Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true })
      Object.defineProperty(window, 'showOpenFilePicker', { value: undefined, configurable: true })
    })
  await page.goto(url)
  await expect(page.locator('.welcome')).toBeVisible()
  await page.evaluate(() => localStorage.setItem('acn-tour-seen', '1'))
}
test('Vipps-nummer vises bare etter et brukerklikk i bunnteksten', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 })
  await launch(page)
  const donate = button(page, 'Spander en kaffe')
  await expect(donate).toHaveCount(0)
  await button(page, 'Start tom portefølje').click()
  await donate.dispatchEvent('click')
  await expect(page.locator('dialog')).toHaveCount(0)
  const before = await page.content()
  await donate.click()
  const dialog = page.getByRole('dialog', { name: 'Spander en kaffe' })
  const formatted = await dialog.getByText(/^\d{2}( \d{2}){3}$/).innerText()
  const phone = formatted.replaceAll(' ', '')
  expect(before).not.toContain(phone)
  expect(before).not.toContain(formatted)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => sessionStorage.setItem('clipboard', text) },
    })
  })
  await button(page, 'Kopier nummer').click()
  await expect(button(page, 'Kopiert')).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.getItem('clipboard'))).toBe(phone)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(await page.content()).not.toContain(formatted)
})
for (const year of [2026, 2027])
  test(`tom portefølje viser hele omvisningen med eksempeltall på mobil i ${year}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${year}-${year === 2026 ? '12-26' : '01-01'}T12:00:00Z`))
    await page.setViewportSize({ width: 375, height: 720 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(url)
    await button(page, 'Start tom portefølje').click()
    for (const target of [
      '[data-tour="save"]',
      '.trade-actions',
      '.heroStats',
      '.callout',
      '#page-actions',
      'header .mobile',
      '.return-values',
      '.sumdiv',
      '.report-sums .card',
      '.taxcards',
      '[data-tour="simulate"]',
      '.guide-card',
      '[data-tour="restart"]',
    ]) {
      await expect(page.locator(target + '.driver-active-element')).toBeInViewport()
      await expect(page.locator('.acn-tour')).toBeInViewport({ ratio: 1 })
      if (target === '.heroStats') await expect(page.locator('.heroStats')).toContainText('773 aksjer')
      if (['.return-values', '.report-sums .card', '.guide-card'].includes(target)) {
        await expect
          .poll(async () => {
            const card = await page.locator('.driver-active-element').boundingBox()
            const bubble = await page.locator('.acn-tour').boundingBox()
            return card && bubble && card.y + card.height <= bubble.y
          })
          .toBe(true)
      }
      if (target === '.callout') {
        await expect(page.locator('.acn-tour')).toContainText('Se skattemelding')
        await expect(page.locator('.acn-tour')).toContainText(
          'tallene du skal føre for det valgte inntektsåret',
        )
        await expect(button(page, 'Se skattemelding')).toBeInViewport({ ratio: 1 })
      }
      if (target === '#page-actions') {
        const actions = page.locator(target)
        await expect(actions.getByLabel('Inntektsår')).toBeInViewport()
        await expect(actions.getByLabel('Inntektsår')).toHaveValue(String(year - 1))
        await expect(actions.getByRole('button', { name: 'Skriv ut / PDF' })).toBeInViewport()
        await expect(page.locator('.acn-tour')).toContainText('lagre rapporten som PDF')
      }
      if (target === 'header .mobile') {
        await expect(page.locator('.acn-tour')).toContainText('Innsikt og verktøy')
        await expect(page.locator('.acn-tour')).toContainText('Resten er valgfritt')
      }
      if (target === '[data-tour="simulate"]') {
        await expect(page.locator(target).getByLabel('Antall som selges')).toBeInViewport()
        await expect(page.locator(target).getByLabel('Kurtasje totalt · USD')).toBeInViewport()
      }
      if (target === '.guide-card')
        await expect(page.locator('.acn-tour')).toContainText('guide.acnskatt.app')
      if (target === '[data-tour="restart"]')
        await expect(page.locator('.acn-tour')).toContainText('Start omvisning på nytt')
      await button(page, target === '[data-tour="restart"]' ? 'Ferdig' : 'Neste').click()
    }
    await expect(page.locator('.empty-book')).toBeVisible()
    await expect(page.locator('.heroStats')).toHaveCount(0)
    await button(page, 'Flere ESPP-kjøp samtidig').click()
    await expect(page.locator('dialog')).toBeVisible()
    await page.reload()
    await openDemo(page)
    await expect(page.locator('.heroStats')).toBeVisible()
    await expect(page.locator('.acn-tour')).toHaveCount(0)
  })
test('omvisningen følger synlig navigasjon når skjermbredden endres', async ({ page }) => {
  await page.goto(url)
  await openDemo(page)
  for (let i = 1; i < 6; i++) await button(page, 'Neste').click()
  await expect(page.locator('nav.driver-active-element')).toBeInViewport()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('header .mobile.driver-active-element')).toBeInViewport()
  await button(page, 'Avslutt omvisning').click()
  await expect(page.locator('.acn-tour')).toHaveCount(0)
})
test('omvisning i liggende mobilvisning dekker ikke det fremhevede området', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(url)
  await openDemo(page)
  for (let i = 1; i <= 13; i++) {
    await expect(page.locator('.driver-popover-progress-text')).toHaveText(`${i} / 13`)
    await expect(page.locator('.acn-tour')).toBeInViewport({ ratio: 1 })
    await expect
      .poll(async () => {
        const target = await page.locator('.driver-active-element').boundingBox()
        const bubble = await page.locator('.acn-tour').boundingBox()
        return (
          target && bubble && (target.y + target.height <= bubble.y || target.x + target.width <= bubble.x)
        )
      })
      .toBe(true)
    if (i === 11) {
      const card = page.locator('[data-tour="simulate"]')
      expect(
        await card.evaluate((e) => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth),
      ).toBe(true)
    }
    await button(page, i === 13 ? 'Ferdig' : 'Neste').click()
  }
})
test('demo viser beregninger og skattemelding, Escape huskes', async ({ page }) => {
  await page.goto(url)
  await page.locator('.lang').click()
  await openDemo(page)
  await expect(page.locator('.acn-tour')).toContainText('sample data')
  await expect(button(page, 'Save file')).toBeDisabled()
  await button(page, 'Next').click()
  await expect(page.locator('.trade-actions')).toBeVisible()
  await button(page, 'Previous').click()
  await expect(page.locator('.acn-tour')).toContainText('sample data')
  for (const target of ['.trade-actions', '.heroStats', '.callout.driver-active-element']) {
    await button(page, 'Next').click()
    await expect(page.locator(target).first()).toBeVisible()
  }
  await expect(page.locator('.acn-tour')).toContainText('View tax return')
  await page.keyboard.press('Escape')
  await expect(page.locator('.heroStats')).toBeVisible()
  await expect(button(page, 'Save file')).toHaveCount(0)
  await page.reload()
  await openDemo(page)
  await expect(page.locator('.heroStats')).toBeVisible()
  await expect(page.locator('.acn-tour')).toHaveCount(0)
})
function sheet() {
  const doc = (text: string) => strToU8('<?xml version="1.0" encoding="UTF-8"?>' + text)
  const row = (n: number, ticker: string, qty: number) =>
    '<row r="' +
    n +
    '"><c r="B' +
    n +
    '"><v>' +
    ticker +
    '</v></c><c r="C' +
    n +
    '"><v>2022-11-01</v></c><c r="D' +
    n +
    '"><v>' +
    qty +
    '</v></c></row>'
  return Buffer.from(
    zipSync({
      'xl/workbook.xml': doc('<workbook xmlns:r="urn:r"><sheet name="Transjer" r:id="rId2"/></workbook>'),
      'xl/_rels/workbook.xml.rels': doc(
        '<Relationships><Relationship Id="rId2" Target="worksheets/sheet1.xml"/></Relationships>',
      ),
      'xl/worksheets/sheet1.xml': doc(
        '<worksheet><row r="5"><c r="B5"><v>Ticker</v></c><c r="C5"><v>Kjøpsdato</v></c><c r="D5"><v>Antall</v></c></row>' +
          row(6, 'ACN', 6) +
          row(7, 'ACN', 6) +
          row(8, 'OTHER', 3) +
          row(9, 'ACN', 1.2) +
          '</worksheet>',
      ),
    }),
  )
}
test('filimport med duplikat, annet selskap og ugyldig antall', async ({ page }) => {
  await launch(page)
  await page.evaluate(() => localStorage.removeItem('acn-tour-seen'))
  await button(page, 'Tidligere kalkulator').click()
  await page
    .locator('dialog input[type=file]')
    .setInputFiles({ name: 'eksempel.xlsx', mimeType: 'application/octet-stream', buffer: sheet() })
  await expect(page.locator('dialog')).toContainText('1 av 4 rader valgt')
  await expect(page.locator('dialog')).toContainText('Mulig duplikat')
  await expect(page.locator('dialog tbody select')).toHaveCount(0)
  await button(page, 'Rediger type og bank').click()
  await page.locator('dialog tbody tr').first().locator('select').selectOption('buy')
  await page.getByLabel('Bank rad 6').fill('DNB')
  await page.getByLabel('Pris rad 6').fill('150')
  await button(page, 'Legg til 1 kjøp').click()
  await expect(page.locator('.acn-tour')).toContainText('JSON-fil')
  await expect(page.locator('.heroStats')).toContainText('773 aksjer')
  await button(page, 'Avslutt omvisning').click()
  await expect(page.locator('.heroStats')).toContainText('6 aksjer')
})
test('åpner en lokal, reell arbeidsbok når ACN_EXCEL er satt', async ({ page }) => {
  test.skip(!process.env.ACN_EXCEL, 'Ingen lokal testfil valgt')
  await launch(page)
  await button(page, 'Tidligere kalkulator').click()
  await page.locator('dialog input[type=file]').setInputFiles(process.env.ACN_EXCEL!)
  await expect(page.locator('dialog tbody tr')).not.toHaveCount(0)
  const rows = await page.locator('dialog input:checked').count()
  console.log('Antall valgte rader fra lokal arbeidsbok', rows)
  expect(rows).toBeGreaterThan(0)
  await button(page, 'Legg til ' + rows + ' kjøp').click()
  await page.locator('nav [href="#report"]').click()
  await expect(page.locator('.reportrow')).not.toHaveCount(0)
  expect(await page.locator('.reportrow strong').allTextContents()).not.toContain('–')
})
test('passordbeskyttet lagring, feil passord, gjenåpning og ingen nettverk', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url())
  })
  await launch(page)
  await button(page, 'Start tom portefølje').click()
  await button(page, 'Legg til kjøp').click()
  await page.locator('dialog select').nth(1).selectOption('2021-11-01')
  await page.getByPlaceholder('Hele aksjer').fill('7')
  await page.locator('dialog button.primary').click()
  await expect(page.locator('.heroStats')).toContainText('7 aksjer')
  await button(page, 'Lagre fil').click()
  await page.getByText('Beskytt filen med passord').click()
  for (const i of await page.locator('dialog input[type=password]').all())
    await i.fill('et testpassord for lokal test')
  const download = page.waitForEvent('download')
  await button(page, 'Last ned fil').click()
  const encrypted = await download
  expect(encrypted.suggestedFilename()).toMatch(/\.json$/)
  const path = await encrypted.path()
  const content = await readFile(path, 'utf8')
  expect(content).not.toContain('UBS')
  expect(JSON.parse(content).format).toBe('acn-locked')
  await button(page, 'Lagre fil').click()
  await expect(page.locator('dialog input[type=password]')).toHaveCount(0)
  const again = page.waitForEvent('download')
  await button(page, 'Last ned fil').click()
  const second = await (await again).path()
  expect(JSON.parse(await readFile(second, 'utf8')).format).toBe('acn-locked')
  await page.reload()
  await page
    .locator('.json-input')
    .setInputFiles({ name: 'kryptert.json', mimeType: 'application/json', buffer: await readFile(second) })
  await page.locator('dialog input').fill('feil')
  await button(page, 'Lås opp').click()
  await expect(page.locator('dialog')).toContainText('Feil passord')
  await page.locator('dialog input').fill('et testpassord for lokal test')
  await button(page, 'Lås opp').click()
  await expect(page.locator('.heroStats')).toContainText('7 aksjer')
  expect(external).toEqual([])
})
test('alle sider fungerer på mobil og ved større skjermbredder', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await launch(page)
  await openDemo(page)
  for (const width of [1440, 390, 768]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['home', 'report', 'div', 'shield', 'tax', 'data', 'help', 'trades']) {
      await page.evaluate((k) => (location.hash = k), route)
      await expect(page.locator('nav [href="#' + route + '"]')).toHaveClass(/active/)
      await expect(page.locator('main h1')).toBeVisible()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        route + ' ved ' + width,
      ).toBeLessThanOrEqual(1)
    }
  }
  expect(errors).toEqual([])
})
test('midlertidig skjermingsrente og salg som overstiger beholdning', async ({ page }) => {
  const rates = JSON.parse(await readFile(resolve('data/renter.json'), 'utf8'))
  const year = Math.max(...Object.keys(rates).map(Number)) + 1
  await page.clock.setFixedTime(new Date(`${year}-12-26T12:00:00Z`))
  await launch(page)
  await openDemo(page)
  await expect(button(page, 'Vis verdier')).toHaveCount(0)
  await page.locator('nav [href="#report"]').click()
  const selector = page.getByLabel('Inntektsår', { exact: true })
  await selector.selectOption({ index: 0 })
  const selectedYear = await selector.inputValue()
  await button(page, 'Skjermingsrente · ' + selectedYear).click()
  await page.locator('dialog input[inputmode=decimal]').fill('3,1')
  await button(page, 'Bruk i denne økten').click()
  await expect(page.locator('main')).toContainText('3,10 %')
  await page.locator('nav [href="#trades"]').click()
  await button(page, 'Registrer salg').click()
  await page.getByPlaceholder('Hele aksjer').fill('9999')
  await page.locator('dialog input[inputmode=decimal]').first().fill('400')
  await page.locator('dialog button.primary').click()
  await expect(page.locator('dialog')).toContainText('overstiger beholdningen')
})
test('direkte filtilgang med simulert fil, automatisk lagring og skrivekonflikt', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as {
      result: string
      showSaveFilePicker: () => Promise<unknown>
      showOpenFilePicker: () => Promise<unknown>
    }
    w.result = ''
    const file = {
      name: 'test.json',
      async getFile() {
        return new File([w.result], this.name)
      },
      async createWritable() {
        return {
          async write(s: string) {
            w.result = s
          },
          async close() {},
        }
      },
    }
    w.showOpenFilePicker = async () => [file]
    w.showSaveFilePicker = async () => file
  })
  await launch(page, true)
  await button(page, 'Start tom portefølje').click()
  const toggle = page.getByRole('switch', { name: 'Automatisk lagring i denne økten' })
  const read = () => page.evaluate(() => JSON.parse((window as unknown as { result: string }).result))
  async function add() {
    await button(page, 'Legg til kjøp').click()
    await page.getByPlaceholder('Hele aksjer').fill('3')
    await page.locator('dialog button.primary').click()
  }
  await add()
  await button(page, 'Lagre fil').click()
  await expect(toggle).not.toBeChecked()
  await button(page, 'Velg fil og lagre').click()
  await expect(page.locator('dialog')).toHaveCount(0)
  await add()
  await expect(page.locator('.save-reminder')).toBeVisible()
  expect((await read()).trades).toHaveLength(1)
  await button(page, 'Lagre fil').click()
  await toggle.check()
  await button(page, 'Oppdater fil').click()
  await expect(button(page, 'Lagret')).toBeVisible()
  await add()
  await expect(button(page, 'Lagret')).toBeVisible()
  const out = await read()
  expect(out.trades).toHaveLength(3)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(async () => (await read()).trades.length).toBe(2)
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect.poll(async () => (await read()).trades.length).toBe(3)
  await button(page, 'Angre').click()
  await expect.poll(async () => (await read()).trades.length).toBe(2)
  await button(page, 'Gjør om').click()
  await expect.poll(async () => (await read()).trades.length).toBe(3)
  await button(page, 'Åpne fil').click()
  await button(page, 'Lagre fil').click()
  await expect(toggle).not.toBeChecked()
  await toggle.check()
  await button(page, 'Oppdater fil').click()
  await expect(button(page, 'Lagret')).toBeVisible()
  expect(Object.keys(out)).toEqual(['format', 'version', 'trades', 'certificates'])
  await page.evaluate(() => {
    ;(window as unknown as { result: string }).result = 'endret annet sted'
  })
  await add()
  await expect(page.getByRole('alert')).toContainText('Filen er endret')
})

test('hurtigtast lagrer i valgt fil, og angring i tekstfelt lar porteføljen være', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as {
      result: string
      showSaveFilePicker: unknown
      showOpenFilePicker: unknown
    }
    w.result = ''
    const file = {
      name: 'test.json',
      getFile: async () => new File([w.result], 'test.json'),
      createWritable: async () => ({
        write: async (s: string) => void (w.result = s),
        close: async () => {},
      }),
    }
    w.showOpenFilePicker = async () => [file]
    w.showSaveFilePicker = async () => file
  })
  await launch(page, true)
  await button(page, 'Start tom portefølje').click()
  const saved = () =>
    page.evaluate(() => JSON.parse((window as unknown as { result: string }).result).trades.length)
  async function add() {
    await button(page, 'Legg til kjøp').click()
    await page.getByPlaceholder('Hele aksjer').fill('3')
    await page.locator('dialog button.primary').click()
  }
  await add()
  await button(page, 'Lagre fil').hover()
  await expect(page.locator('.keytip.end')).toBeVisible()
  await page.keyboard.press('ControlOrMeta+s')
  await button(page, 'Velg fil og lagre').click()
  await expect(page.locator('dialog')).toHaveCount(0)
  await add()
  expect(await saved()).toBe(1)
  await page.keyboard.press('ControlOrMeta+s')
  await expect.poll(saved).toBe(2)
  await expect(page.locator('dialog')).toHaveCount(0)
  await add()
  await button(page, 'Lagre fil').click()
  await page.getByLabel('Lagringsmåte').selectOption('download')
  const copy = page.waitForEvent('download')
  await button(page, 'Last ned fil').click()
  await copy
  await expect(page.locator('dialog')).toHaveCount(0)
  expect(await saved()).toBe(2)
  await page.keyboard.press('ControlOrMeta+s')
  await expect.poll(saved).toBe(3)
  await page.locator('[href="#trades"]').click()
  await page.getByRole('searchbox').fill('UBS')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(button(page, 'Gjør om')).toBeDisabled()
})
test('detaljert graf, husket graftype og resultat per kjøp følger valgene', async ({ page }) => {
  await launch(page)
  await openDemo(page)
  const readout = page.locator('.readout')
  const total = await page.locator('.heroStats strong').nth(1).innerText()
  await expect(readout).toContainText(total)
  const chart = page.locator('.timeline .chart')
  const height = (await chart.boundingBox())!.height
  await page.locator('.callout').evaluate((card) => {
    card.style.minHeight = `${card.getBoundingClientRect().height + 80}px`
  })
  expect((await chart.boundingBox())!.height).toBeCloseTo(height + 80, 0)
  await page.locator('.callout').evaluate((card) => card.style.removeProperty('min-height'))
  await button(page, '1 år').click()
  await chart.focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(readout).not.toContainText(total)
  await button(page, 'Enkel').click()
  await expect(page.locator('.timeline')).toHaveCount(0)
  await page.locator('[href="#report"]').click()
  const values = page.locator('.reportrow strong')
  const [shares, wealth] = [await values.nth(0).innerText(), await values.nth(1).innerText()]
  await page.locator('nav [href="#home"]').click()
  await expect(button(page, 'Enkel')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.callout dd').nth(0)).toHaveText(shares)
  await expect(page.locator('.callout dd').nth(1)).toHaveText(wealth)
  await page.locator('[href="#simulate"]').click()
  const lots = page.locator('.sale-lots')
  await page.getByLabel('Antall som selges').fill('60')
  await expect(lots.locator('tr.selling')).toHaveCount(2)
  await page.getByLabel('Pris per aksje · USD').fill('1000')
  await expect(lots).toContainText('773 aksjer gir skatt')
  await button(page, 'Før og etter årsskiftet').click()
  await expect(lots).toHaveCount(0)
})
test('valgt punkt i detaljert graf blir stående etter berøring, men ikke når musen forlater grafen', async ({
  browser,
}) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  await launch(page)
  await openDemo(page)
  const chart = page.locator('.timeline .chart')
  const readout = page.locator('.readout')
  const latest = await readout.innerText()
  await chart.tap({ position: { x: 100, y: 60 } })
  await expect(page.locator('.timeline .guide')).toBeVisible()
  await expect(readout).not.toHaveText(latest, { useInnerText: true })
  await page.getByRole('heading', { name: 'Beholdning over tid' }).tap()
  await expect(readout).toHaveText(latest, { useInnerText: true })
  await chart.hover({ position: { x: 100, y: 60 } })
  await expect(readout).not.toHaveText(latest, { useInnerText: true })
  await page.mouse.move(0, 0)
  await expect(readout).toHaveText(latest, { useInnerText: true })
  await context.close()
})
test('viser en kontrollert sammenligning og gjenoppretter markedsverdi', async ({ page }) => {
  await launch(page)
  await openDemo(page)
  const price = page.locator('.callout dd').last()
  const original = await price.textContent()
  await page.locator('[href="#data"]').click()
  const close = page.getByRole('switch', { name: 'Bruk sluttkurs ved ESPP-kjøp' })
  const payment = page.getByRole('switch', { name: 'Bruk utbetalingsdato for skatt på utbytte' })
  await expect(close).not.toBeChecked()
  await expect(payment).not.toBeChecked()
  await expect(page.locator('#pay-impact')).toContainText('påvirker ikke beregningene')
  await close.click()
  await payment.click()
  await page.locator('nav [href="#home"]').click()
  await expect(page.locator('main')).toContainText('Sammenligning med sluttkurs')
  await expect(page.locator('main')).toContainText('Utbetalingsdato styrer')
  await expect(price).not.toHaveText(original!)
  await page.locator('[href="#data"]').click()
  await button(page, 'Tilbakestill til standard').click()
  await expect(close).not.toBeChecked()
  await expect(payment).not.toBeChecked()
  await page.locator('nav [href="#home"]').click()
  await expect(price).toHaveText(original!)
})
test('samme applikasjon på en GitHub Pages-lignende undermappe', async ({ page }) => {
  const { createServer } = await import('node:http')
  const server = createServer(async (req, res) => {
    const path =
      req.url === '/mitt-repo/'
        ? 'index.html'
        : req.url === '/mitt-repo/ACN-Skatt.html'
          ? 'ACN-Skatt.html'
          : req.url?.match(/^\/mitt-repo\/(assets\/[A-Za-z0-9_-]+\.(?:js|css))$/)?.[1]
    if (!path) return res.writeHead(404).end()
    const mime = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html'
    res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' }).end(await readFile('dist/' + path))
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  try {
    const browserErrors: string[] = []
    page.on('pageerror', (e) => browserErrors.push(e.message))
    const binding = server.address()
    if (!binding || typeof binding === 'string') throw Error('Lokal testserver er utilgjengelig')
    await page.goto('http://127.0.0.1:' + binding.port + '/mitt-repo/')
    await expect(page.locator('.entry-footer a[download]')).toHaveAttribute('href', './ACN-Skatt.html')
    await page.locator('.version').click()
    await expect(page.locator('dialog .release-list section')).toHaveCount(9)
    const downloaded = page.waitForEvent('download')
    await page.locator('dialog [download]').click()
    expect(
      (await readFile(await (await downloaded).path())).equals(await readFile('artifacts/ACN-Skatt.html')),
    ).toBe(true)
    await page.getByRole('dialog').getByRole('button').first().click()
    await openDemo(page)
    await button(page, 'Avslutt omvisning').click()
    await page.locator('[href="#report"]').click()
    await expect(page.locator('.reportrow')).toHaveCount(6)
    expect(browserErrors).toEqual([])
  } finally {
    server.close()
  }
})
test('flere kjøp, V2A og trekk, deretter redigering og sletting', async ({ page }) => {
  await launch(page)
  await button(page, 'Start tom portefølje').click()
  await page.locator('[href="#trades"]').click()
  await button(page, 'Flere ESPP-kjøp samtidig').click()
  await page.getByLabel('01.05.2023').fill('6')
  await page.getByLabel('01.11.2023').fill('4')
  await button(page, 'Legg til 2 kjøp').click()
  await page.locator('[href="#tax"]').click()
  const year = page.getByLabel('År for kildeskatt')
  await expect(year).toHaveValue('0')
  await year.selectOption('2025')
  await expect(page.locator('.tax-grid tbody tr')).toHaveCount(4)
  await button(page, 'Bruk V2A 14.02.2025').click()
  await expect(page.locator('.tax-grid s')).toHaveCount(1)
  await expect(page.locator('.tax-grid')).toContainText('Kun i økten')
  await button(page, 'Legg til V2A').click()
  await page.getByLabel('Aktiv fra').fill('2024-07-01')
  await button(page, 'Lagre V2A').click()
  await expect(page.locator('main')).toContainText('31.12.2029')
  await expect(page.locator('.tax-grid s')).toHaveCount(4)
  await expect(page.locator('.tax-grid')).not.toContainText('Kun i økten')
  await expect(page.locator('.taxcards strong').first()).toHaveText('0 kr')
  await page.locator('[href="#trades"]').click()
  await button(page, 'Rediger 01.05.2023').click()
  await page.getByPlaceholder('Hele aksjer').fill('8')
  await button(page, 'Lagre endring').click()
  await button(page, 'Rediger 01.11.2023').click()
  page.once('dialog', (d) => d.accept())
  await button(page, 'Slett').click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.locator('nav [href="#home"]').click()
  await expect(page.locator('.heroStats')).toContainText('8 aksjer')
})
test('fem startvalg, tilbake fra tom portefølje, demo og grafvalg uavhengig av år', async ({ page }) => {
  await launch(page)
  await expect(page.locator('aside,nav,header')).toHaveCount(0)
  for (const label of [
    'Fortsett der du slapp',
    'Start tom portefølje',
    'Tidligere kalkulator',
    'Excel eller CSV',
    'Utforsk demo',
  ])
    await expect(button(page, label)).toBeVisible()
  await button(page, 'Start tom portefølje').click()
  await button(page, 'Tilbake til start').click()
  await openDemo(page)
  await expect(page.locator('.heroStats')).toContainText('USD/NOK')
  await button(page, 'Enkel').click()
  await button(page, 'USD').click()
  await expect(page.locator('.chart')).toHaveAttribute('aria-label', /USD/)
  await expect(page.locator('.returns')).toContainText('Etter skatt ved salg nå')
  await page.locator('.return-details > summary').click()
  await expect(page.locator('.returns')).toContainText('15 %')
  await page.locator('.returns input[type=checkbox]').check()
  await page.locator('[href="#div"]').click()
  const charts = page.locator('.divplots .chart')
  const original = await charts.evaluateAll((es) => es.map((e) => e.getAttribute('aria-label')))
  expect(original[0]).toMatch(/^2005 /)
  expect(original[1]).toMatch(/^2012\s+Brutto utbytte:/)
  const sum = await page.locator('.sumdiv strong').innerText()
  await page.getByLabel('Utbetalingsår').selectOption('2023')
  await expect(page.locator('main')).toContainText('Utbetalinger i 2023')
  await expect(page.locator('.sumdiv strong')).toHaveText(sum)
  expect(await charts.evaluateAll((es) => es.map((e) => e.getAttribute('aria-label')))).toEqual(original)
  await expect(charts.last()).toHaveAttribute(
    'aria-label',
    /Skattepliktig utbytte: .*kr\s+Skjermet utbytte:/,
  )
  await charts.last().hover()
  await expect(charts.last().locator('.tip')).toContainText(
    /Brutto utbytte: .*kr\s+Skattepliktig utbytte: .*kr\s+Skjermet utbytte:/,
  )
  await button(page, 'Per utbetaling').click()
  await expect(charts.first()).toHaveAttribute('aria-label', /^\d\d\.\d\d\.2005 /)
  await button(page, 'Per år').click()
  await expect(charts.first()).toHaveAttribute('aria-label', original[0]!)
  for (const route of ['shield', 'report', 'tax', 'div']) {
    await page.locator('[href="#' + route + '"]').click()
    if (route !== 'div') {
      const picker = page.locator('.period-picker')
      const icon = await picker.locator('svg').boundingBox()
      const select = await picker.locator('select').boundingBox()
      expect(icon!.x + icon!.width).toBeLessThanOrEqual(select!.x)
    }
    if (route === 'shield') await expect(page.locator('main')).toContainText('Brutto utbytte')
  }
  await page.locator('.brand .logo').click()
  await expect(page.locator('.returns input[type=checkbox]')).toBeChecked()
  await button(page, 'Avslutt demo').click()
  await expect(page.locator('.welcome')).toBeVisible()
  await openDemo(page)
  await expect(page.locator('.returns input[type=checkbox]')).not.toBeChecked()
})
test('starter valgt enkel demo med forklaring og enkelt datasett', async ({ page }) => {
  await launch(page)
  const demo = page.locator('button.choice.demo')
  await demo.click()
  const dialog = page.getByRole('dialog', { name: 'Velg demo' })
  await expect(dialog).toContainText('ESPP-kjøp')
  await expect(dialog).toContainText('V2A fra 2024')
  await expect(dialog).toContainText('2012')
  await expect(dialog.locator('[data-demo="full"]')).toContainText(
    'VEIP-kjøp og mottatte RSU-aksjer fra 2020',
  )
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await demo.click()
  await page.locator('[data-demo="simple"]').click()
  await expect(page.locator('.heroStats')).toBeVisible()
  await expect(page.locator('.ribbon')).toContainText('eksempeltall')
  await page.locator('nav [href="#trades"]').click()
  await expect(page.locator('tbody tr')).toHaveCount(11)
})
test('åpner og lagrer vanlig JSON uten midlertidig V2A', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'))
  await launch(page)
  const portfolio = {
    format: 'acn-skatt',
    version: 1,
    trades: [{ id: 'test', day: '2022-05-01', kind: 'espp', qty: 10, bank: 'UBS' }],
    certificates: [],
  }
  await page.locator('.json-input').setInputFiles({
    name: 'aksjer.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(portfolio)),
  })
  const after = page.locator('.returns .net-result')
  const before = await after.innerText()
  await page.locator('[href="#tax"]').click()
  const gross = await page.locator('.taxcards strong').first().innerText()
  await button(page, 'Bruk V2A 14.02.2025').click()
  await expect(page.locator('.taxcards strong').first()).not.toHaveText(gross)
  await page.locator('.brand b').click()
  await expect(after).not.toHaveText(before)
  await button(page, 'Lagre fil').click()
  await expect(page.locator('dialog')).toContainText('Safari')
  await expect(page.locator('dialog input[type=checkbox]').last()).not.toBeChecked()
  const event = page.waitForEvent('download')
  await button(page, 'Last ned fil').click()
  const file = await event
  expect(file.suggestedFilename()).toBe('aksjer_2026-12-26_13-00-00.json')
  const restored = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(restored).toEqual(portfolio)
  await page.reload()
  await page.locator('.json-input').setInputFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/json',
    buffer: await readFile(await file.path()),
  })
  await expect(after).toHaveText(before)
})

test('avviser skadet fil og beholder en ulagret portefølje hvis brukeren avbryter', async ({ page }) => {
  await launch(page)
  const input = page.locator('.json-input')
  const invalid = { name: 'feil.json', mimeType: 'application/json', buffer: Buffer.from('{') }
  await input.setInputFiles(invalid)
  await expect(page.locator('dialog [role=alert]')).toContainText('Ugyldig fil')
  await expect(page.locator('.file-panes pre')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await button(page, 'Start tom portefølje').click()
  await button(page, 'Legg til kjøp').click()
  await page.getByPlaceholder('Hele aksjer').fill('5')
  await page.locator('dialog button.primary').click()
  await expect(page.locator('.save-reminder')).toBeVisible()
  page.once('dialog', (d) => d.dismiss())
  await input.setInputFiles(invalid)
  await expect(page.locator('.heroStats')).toContainText('5 aksjer')
  await expect(page.getByRole('alert')).toHaveCount(0)
})
test('Åpne fil har samme bakgrunn som skattemeldingskortet, også ved hover og i mørk modus', async ({
  page,
}) => {
  await launch(page)
  const open = button(page, 'Fortsett der du slapp')
  const surface = () =>
    open.evaluate((e) => {
      const s = getComputedStyle(e)
      return { image: s.backgroundImage, edge: s.borderTopColor, transition: s.transitionProperty }
    })
  const light = await surface()
  expect(light.image).toContain('linear-gradient')
  expect(light.transition).not.toContain('background-image')
  await open.hover()
  await expect.poll(async () => (await surface()).edge).not.toEqual(light.edge)
  expect((await surface()).image).toEqual(light.image)
  await openDemo(page)
  const card = page.locator('.callout')
  await expect(card).toHaveCSS('background-image', light.image)
  await button(page, 'Mørk modus').click()
  const dark = await card.evaluate((e) => getComputedStyle(e).backgroundImage)
  expect(dark).not.toEqual(light.image)
  await button(page, 'Avslutt demo').click()
  await expect(open).toHaveCSS('background-image', dark)
  await open.focus()
  await expect(open).toBeFocused()
  await open.hover()
  await expect(open).toHaveCSS('background-image', dark)
})
test('startvalgene forklarer Excel-importen og sjekker filtypen ved åpning', async ({ page }) => {
  await launch(page)
  await expect(page.locator('#excel-text')).toContainText('tidligere skjermingskalkulatoren')
  await expect(page.locator('.json-input')).toHaveAttribute('accept', '.json')
  const valid = { format: 'acn-skatt', version: 1, trades: [], certificates: [] }
  await page.locator('.json-input').setInputFiles({
    name: 'annen.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(JSON.stringify(valid)),
  })
  await expect(page.getByRole('alert')).toContainText('slutter på .json')
  await expect(page.locator('nav')).toHaveCount(0)
})
test('kontrollerer kurslinje, hjelpetekst, avkastning og luft under utbyttegrafene', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'))
  await launch(page)
  await openDemo(page)
  const tooltip = page.getByRole('tooltip')
  const dates = button(page, 'Datoer for aksjekurs og valutakurs')
  const row = page.locator('.quote-values')
  await expect(row).toContainText(/ACN \$.*USD\/NOK/)
  await expect(row).not.toContainText(/\d\d\.\d\d\.\d{4}/)
  await expect(tooltip).toBeHidden()
  await dates.hover()
  await expect(tooltip).toBeVisible()
  await expect(tooltip.locator('b')).toHaveCount(2)
  await expect(tooltip.locator('b').first()).toHaveText(/\d\d\.\d\d\.\d{4}/)
  await page.mouse.move(0, 0)
  await expect(tooltip).toBeHidden()
  await dates.focus()
  await expect(tooltip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()
  for (const width of [1320, 961, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 920 })
    const single = await row.evaluate(
      (e) =>
        e.scrollWidth <= e.clientWidth + 1 &&
        e.clientHeight <= parseFloat(getComputedStyle(e).lineHeight) + 1,
    )
    expect(single, 'Kurslinje ved ' + width).toBe(true)
    await dates.click()
    await expect(tooltip).toBeVisible()
    const pop = await tooltip.boundingBox()
    const line = await row.boundingBox()
    expect(pop!.x).toBeGreaterThanOrEqual(0)
    expect(pop!.x + pop!.width).toBeLessThanOrEqual(width)
    expect(pop!.y + pop!.height <= line!.y || pop!.y > line!.y + line!.height).toBe(true)
    await page.keyboard.press('Escape')
  }
  await expect(page.locator('.return-values>div')).toHaveCount(3)
  await expect(page.locator('.return-values')).toContainText('Uten ESPP-rabatt')
  await page.locator('.return-details > summary').click()
  for (const phrase of [
    'Gevinst før skjerming',
    'Skjerming brukt på gevinst',
    'Fradragsberettiget tap',
    'Faller bort ved salg',
    'Lavere skatt på grunn av tap',
    'Skatt på gevinst ved salg nå',
  ]) {
    await expect(page.locator('.return-details')).toContainText(phrase)
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.locator('[href="#div"]').click()
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.locator('.divplots .plot')).toHaveCount(2)
    const gaps = await page
      .locator('.divplots .plot')
      .evaluateAll((nodes) =>
        nodes.map(
          (chart) =>
            chart.nextElementSibling!.getBoundingClientRect().top -
            Math.max(
              ...Array.from(chart.querySelectorAll('.tick'), (t) => t.getBoundingClientRect().bottom),
            ),
        ),
      )
    expect(Math.min(...gaps)).toBeGreaterThan(12)
  }
})

test('avkastningsforklaringen er lukket ved start og kan åpnes uavhengig av regnestykket', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'))
  await launch(page)
  await openDemo(page)
  const why = page.locator('.explanation > summary')
  const explain = page.locator('.explanation p').first()
  const math = page.locator('.return-details > summary')
  const steps = page.locator('.return-details .steps').first()
  const result = page.locator('.net-result')
  await expect(why).toBeVisible()
  const before = await result.textContent()
  await expect(explain).toBeHidden()
  await expect(page.locator('.scope-note')).toBeHidden()
  await expect(steps).toBeHidden()
  await why.click()
  await expect(explain).toBeVisible()
  await expect(page.locator('.scope-note')).toBeVisible()
  await expect(steps).toBeHidden()
  await math.click()
  await expect(steps).toBeVisible()
  await why.focus()
  await page.keyboard.press('Enter')
  await expect(explain).toBeHidden()
  await expect(steps).toBeVisible()
  await expect(result).toHaveText(before!)
  await page.setViewportSize({ width: 360, height: 820 })
  await why.click()
  await expect(explain).toBeVisible()
  await why.click()
  await expect(explain).toBeHidden()
})

test('gir vei fra ukjent kalkulator til to kolonner i første Excel-ark', async ({ page }) => {
  await launch(page)
  const serial = Date.parse('2024-05-01') / 86400000 + 24107
  const payload = {
    name: 'to-ark.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(
      zipSync({
        'xl/workbook.xml': strToU8(
          '<workbook xmlns:r="urn:r"><workbookPr date1904="1"/><sheets><sheet name="Kjøp" r:id="rId2"/><sheet name="Annet" r:id="rId1"/></sheets></workbook>',
        ),
        'xl/_rels/workbook.xml.rels': strToU8(
          '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
        ),
        'xl/worksheets/sheet1.xml': strToU8(
          '<worksheet><row r="1"><c r="A1"><v>2024-11-01</v></c><c r="B1"><v>999</v></c></row></worksheet>',
        ),
        'xl/worksheets/sheet2.xml': strToU8(
          '<worksheet><row r="1"><c r="A1"><v>' +
            serial +
            '</v></c><c r="B1"><v>17.0</v></c></row></worksheet>',
        ),
      }),
    ),
  }
  await button(page, 'Tidligere kalkulator').click()
  await page.locator('dialog input[type=file]').setInputFiles(payload)
  await button(page, 'Bytt til enkel Excel eller CSV').click()
  await page.locator('dialog input[type=file]').setInputFiles(payload)
  await expect(page.locator('dialog tbody')).toContainText('01.05.2024')
  await expect(page.locator('dialog tbody tr')).toHaveCount(1)
  await button(page, 'Legg til 1 kjøp').click()
  await expect(page.locator('.heroStats')).toContainText('17 aksjer')
})
