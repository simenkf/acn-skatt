import { tr } from './i18n'
import { unzipSync, strFromU8 } from 'fflate'
import { isBuy, quantity, rounds, today, type Trade } from './model'

export type ImportRow = {
  row: number
  day: string
  qty: number
  note: string
  issue: string
  duplicate: boolean
  espp: boolean
  selected: boolean
}
function parse(b?: Uint8Array) {
  if (!b) throw Error(tr('Mangler en del av arbeidsboken. Velg en gyldig .xlsx-fil.'))
  const text = strFromU8(b)
  if (/<!DOCTYPE/i.test(text)) throw Error(tr('Ugyldig XML i regnearket.'))
  const xml = new DOMParser().parseFromString(text, 'application/xml')
  if (xml.getElementsByTagName('parsererror').length) throw Error(tr('Kunne ikke lese regnearket.'))
  return xml
}
function all(xml: Element | Document, name: string) {
  return Array.from(xml.getElementsByTagNameNS('*', name))
}
function excelDate(s: string, system1904: boolean) {
  if (/^\d{4}-\d\d-\d\d($|T)/.test(s)) return s.slice(0, 10)
  const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0')
  if (Number(s) > 1 && Number(s) < 300000)
    return new Date((Math.floor(Number(s)) - (system1904 ? 24107 : 25569)) * 86400000)
      .toISOString()
      .slice(0, 10)
  return ''
}
export async function readExcel(file: File, trades: Trade[], simple = false) {
  if (simple && /\.csv$/i.test(file.name)) {
    if (file.size > 5 * 1024 ** 2) throw Error(tr('CSV-filen er større enn 5 MB.'))
    const bytes = await file.arrayBuffer()
    const bom = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength))
    const encoding =
      bom[0] === 255 && bom[1] === 254
        ? 'utf-16le'
        : bom[0] === 254 && bom[1] === 255
          ? 'utf-16be'
          : 'utf-8'
    return csvRows(new TextDecoder(encoding).decode(bytes), trades)
  }
  if (!/\.xlsx$/i.test(file.name))
    throw Error(simple ? tr('Velg en .xlsx- eller .csv-fil.') : tr('Velg kalkulatoren i .xlsx-format.'))
  if (file.size > 20 * 1024 ** 2) throw Error(tr('Regnearket er større enn 20 MB.'))
  const bytes = new Uint8Array(await file.arrayBuffer())
  const files = (paths: string[]) => {
    let size = 0
    return unzipSync(bytes, {
      filter: (f) => {
        if (!paths.includes(f.name)) return false
        size += f.originalSize
        if (size > 40 * 1024 ** 2) throw Error(tr('Utpakket ark er for stort.'))
        return true
      },
    })
  }
  const wb = 'xl/workbook.xml',
    rel = 'xl/_rels/workbook.xml.rels',
    ss = 'xl/sharedStrings.xml'
  const meta = files([wb, rel, ss])
  const doc = parse(meta[wb])
  const sheet = simple
    ? all(doc, 'sheet')[0]
    : all(doc, 'sheet').find((s) => s.getAttribute('name')?.trim().toLowerCase() === 'transjer')
  if (!sheet)
    throw Error(
      simple
        ? tr('Fant ikke første ark.')
        : tr('Fant ikke arket «Transjer». Velg kalkulatoren i .xlsx-format.'),
    )
  const id = Array.from(sheet.attributes).find((a) => a.localName === 'id')?.value
  const target = all(parse(meta[rel]), 'Relationship')
    .find((x) => x.getAttribute('Id') === id)
    ?.getAttribute('Target')
  if (!target)
    throw Error(simple ? tr('Fant ikke første ark.') : tr('Mangler kobling til arket «Transjer».'))
  const path = target[0] === '/' ? target.slice(1) : 'xl/' + target
  const cells = parse(files([path])[path])
  const is1904 = ['true', '1'].includes(all(doc, 'workbookPr')[0]?.getAttribute('date1904') ?? '')
  const text = (e: Element) =>
    all(e, 't')
      .map((t) => t.textContent)
      .join('')
  const strings = meta[ss] ? all(parse(meta[ss]), 'si').map(text) : []
  let columns: string[] = []
  const rows = collector(trades, is1904)
  let index = 0
  for (const row of all(cells, 'row')) {
    const fields: Record<string, string> = {}
    for (const cell of all(row, 'c')) {
      const col = cell.getAttribute('r')?.replace(/[0-9]/g, '')
      const type = cell.getAttribute('t'),
        v = all(cell, 'v')[0]?.textContent ?? ''
      // Numeric cells may be stored as 12.0. Text cells are kept exactly as typed.
      const number = !type || type === 'n' ? Number(v) : NaN
      if (col)
        fields[col] = (
          type === 's'
            ? (strings[Number(v)] ?? '')
            : type === 'inlineStr'
              ? text(cell)
              : v.trim() && Number.isFinite(number)
                ? String(number)
                : v
        ).trim()
    }
    const number = Number(row.getAttribute('r')) || index + 1
    index++
    if (simple) {
      if (!Object.values(fields).some(Boolean)) continue
      const extra = Object.entries(fields).some(([col, value]) => col !== 'A' && col !== 'B' && value)
      rows.push(number, fields.A ?? '', fields.B ?? '', extra)
      continue
    }
    if (!columns.length) {
      const names = Object.entries(fields).map(([k, v]) => [k, v.toLowerCase().trim()])
      const cols = ['ticker', 'kjøpsdato', 'antall', 'notat'].map(
        (s) => names.find((n) => n[1] === s)?.[0] ?? '',
      )
      if (cols[1] && cols[2]) columns = cols
      continue
    }
    const [ticker, raw, n, note] = columns.map((c) => fields[c] ?? '')
    if (!raw && !n) continue
    rows.push(number, raw, n, false, ticker, note, false)
  }
  if (!simple && !columns.length)
    throw Error(tr('Fant ingen kjøp. Arket «Transjer» må ha kolonnene «Kjøpsdato» og «Antall».'))
  return rows.result
}

// All sources use the same checks and the same opt-in rule for duplicates and non-ESPP dates.
function collector(trades: Trade[], system1904 = false) {
  const result: ImportRow[] = []
  const seen = new Set(trades.filter(isBuy).map((t) => t.day + '/' + t.qty))
  function push(
    row: number,
    raw: string,
    n: string,
    extra = false,
    ticker = '',
    note = '',
    allowHeader = true,
  ) {
    if (
      !result.length &&
      allowHeader &&
      /^(kjøpsdato|dato|date|purchase date|trade date)$/i.test(raw.trim())
    )
      return
    if (result.length >= 50000) throw Error(tr('For mange rader. Del filen i mindre deler.'))
    const day = excelDate(raw.trim(), system1904),
      qty = quantity(n) ?? 0
    const valid =
      day && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day
    const issue = extra
      ? tr('Bruk to kolonner')
      : ticker && !/^(NYSE:)?ACN$/i.test(ticker)
        ? tr('Annet selskap')
        : !valid || day < '2002-01-01' || day > today
          ? tr('Ugyldig dato')
          : day < '2006-01-01'
            ? tr('Legg inn manuelt med overgangsverdi')
            : !Number.isInteger(qty) || qty <= 0 || qty > 1e8
              ? tr('Ugyldig antall')
              : ''
    const key = day + '/' + qty,
      duplicate = seen.has(key)
    if (!issue) seen.add(key)
    const espp = rounds.includes(day)
    result.push({
      row,
      day: valid ? day : '',
      qty,
      note: note.slice(0, 500),
      issue,
      duplicate,
      espp,
      selected: !issue && !duplicate && espp,
    })
  }
  return { result, push }
}

export function csvRows(source: string, trades: Trade[]) {
  const rows = collector(trades)
  const content = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const header = content.trimStart().split('\n', 1)[0]
  const sep = header.match(/^sep=([;\t,])$/i)?.[1]
  const delimiter = sep ?? (header.includes(';') ? ';' : header.includes('\t') ? '\t' : ',')
  let field = '',
    quoted = false,
    fields: string[] = [],
    row = 1
  for (let i = 0; i <= content.length; i++) {
    const c = content[i] ?? '\n'
    if (c === '"') {
      if (quoted && content[i + 1] === '"') {
        field += '"'
        i++
      } else if (quoted || !field.trim()) quoted = !quoted
      else field += c
    } else if (!quoted && (c === delimiter || c === '\n')) {
      fields.push(field.trim())
      field = ''
      if (c === '\n') {
        if (fields.some(Boolean) && !(sep && fields[0].toLowerCase() === 'sep=')) {
          rows.push(row, fields[0] ?? '', fields[1] ?? '', fields.slice(2).some(Boolean))
        }
        row++
        fields = []
      }
    } else field += c
  }
  if (quoted) throw Error(tr('Et anførselstegn i CSV-filen mangler avslutning.'))
  return rows.result
}

export function pastedRows(text: string, trades: Trade[]) {
  const rows = collector(trades)
  for (const [i, line] of text.trim().split(/\r?\n/).entries()) {
    if (!line.trim() || (!i && /^(kjøpsdato|dato|date|purchase date)\b/i.test(line.trim()))) continue
    const fields = line.trim().split(/[;\t]+|\s+/)
    const cols = fields.length === 1 ? line.trim().split(',') : fields
    rows.push(i + 1, cols[0], cols[1] ?? '', cols.length !== 2)
  }
  return rows.result
}
