import { bookSchema } from './model'
import { examples, type ExampleMode } from './examples'
import { tr } from './i18n'

function advice(key: string) {
  switch (key) {
    case 'bank':
      return tr('Oppgi et banknavn for hver handel og hvert V2A-fritak.')
    case 'certificates':
      return tr('Hvert V2A-fritak må ha både bank og startdato. Bruk [] uten fritak.')
    case 'kind':
      return tr('Se listen over gyldige verdier for «kind» i feltforklaringen under eksemplet.')
    case 'dividendBanks':
      return tr('Bruk utbetalingsdatoen som nøkkel. Oppgi hver bank én gang med bank og qty.')
    case 'picks':
      return tr('Angi kjøpets id og antall aksjer (qty) for hver del av salget som trenger fordeling.')
    case 'qty':
      return tr('Antall aksjer må være et positivt heltall uten anførselstegn.')
    case 'day':
    case 'from':
    case 'skipped':
      return tr('Bruk en gyldig dato fra 2002 til i dag på formen ÅÅÅÅ-MM-DD.')
    case 'until':
      return tr('Sluttdatoen kan ikke være før startdatoen.')
    case 'id':
      return tr('Bruk en unik tekst-ID for hver handel.')
    case 'trades':
      return tr('Handlene må ligge i en liste. Bruk [] for en tom liste.')
    case 'price':
    case 'fee':
    case 'fx':
    case 'basis':
      return tr('Bruk et positivt tall med punktum som desimaltegn. Gebyr kan også være null.')
    case 'format':
    case 'version':
      return tr(
        'Sjekk om dette er en portefølje for ACN Skatt. En nyere filversjon kan kreve en nyere app.',
      )
    default:
      return tr('Sammenlign med eksemplet og se feltforklaringene nedenfor.')
  }
}
// Resolve a validation path against indented JSON without marking an unrelated
// purchase that happens to have the same field name or amount.
function locate(text: string, parts: PropertyKey[]) {
  let opening = 0,
    depth = 0
  for (const step of parts) {
    const pad = '\n' + '  '.repeat(++depth)
    let pos = opening
    let index = 0
    for (;;) {
      pos = text.indexOf('\n', pos + 1)
      if (pos < 0 || !text.startsWith(pad, pos)) return opening
      const content = pos + pad.length
      // Pretty-printed array elements can span several lines. A closing brace
      // has the same indentation as the next element, but is not a new item.
      if (text[content] === ' ' || text[content] === '}' || text[content] === ']') continue
      if (
        typeof step === 'number' ? index++ === step : text.startsWith(JSON.stringify(step) + ': ', content)
      ) {
        opening = content
        break
      }
    }
  }
  return opening
}
// A user may have different trade indices and payment dates. Follow the structure,
// preferring a trade of the same kind, and never highlight an unrelated property.
export function examplePosition(mode: ExampleMode, target: readonly PropertyKey[], tradeKind?: unknown) {
  if (!target.length) return
  const sample = examples[mode]
  let value: unknown = sample.portfolio
  const mapped: PropertyKey[] = []
  for (const [depth, step] of target.entries()) {
    if (value === null || typeof value !== 'object') return
    let key = step
    if (Array.isArray(value)) {
      const field = target[depth + 1]
      const hasField = (row: unknown) =>
        field === undefined || (row != null && typeof row === 'object' && Object.hasOwn(row, field))
      const sameIndex = typeof step === 'number' && step < value.length && hasField(value[step]) ? step : -1
      const matchTrade = depth === 1 && target[0] === 'trades' && tradeKind
      const sameKind = matchTrade ? value.findIndex((row) => row.kind === tradeKind && hasField(row)) : -1
      if (matchTrade && mode === 'simple' && sameKind < 0) return
      const index =
        sameKind >= 0 && value[sameIndex]?.kind !== tradeKind
          ? sameKind
          : sameIndex >= 0
            ? sameIndex
            : value.findIndex(hasField)
      if (index < 0) return
      key = index
    } else if (depth === 1 && target[0] === 'dividendBanks') {
      key = Object.keys(value)[0]
    }
    if (!Object.hasOwn(value, key)) return
    mapped.push(key)
    value = Reflect.get(value, key)
  }
  return locate(sample.text, mapped) || undefined
}
// Keep previews short even for very large or unrelated files. No data goes to a log.
export function diagnose(raw: string, name: string, reason: unknown) {
  let body = raw,
    at = 0,
    path = '',
    hint = '',
    mark = false
  let target: PropertyKey[] = []
  let tradeKind: string | undefined
  try {
    const item = JSON.parse(raw)
    const parsed = bookSchema.safeParse(item)
    if (raw.length < 150000) body = JSON.stringify(item, null, 2)
    if (!parsed.success) {
      const i = parsed.error.issues[0]
      const parts = i.path
      target = i.code === 'unrecognized_keys' ? [...parts, i.keys[0]] : parts
      if (raw.length < 150000) {
        at = locate(body, target)
        mark = at > 0
      }
      if (target[0] === 'trades' && typeof target[1] === 'number') {
        const kind = item?.trades?.[target[1]]?.kind
        if (typeof kind === 'string') tradeKind = kind
      }
      const last = parts.filter((p) => typeof p === 'string').at(-1)
      path = parts
        .map((p) => (typeof p === 'number' ? '[' + p + ']' : '.' + String(p)))
        .join('')
        .replace(/^\./, '')
      if (i.code === 'unrecognized_keys') {
        path += (path ? '.' : '') + i.keys[0].slice(0, 100)
        hint = tr('Dette feltet er ikke en del av filformatet.')
      } else if (parts[0] === 'dividendBanks' && parts.length <= 2) hint = advice('dividendBanks')
      else if (parts[2] === 'picks' && last === 'id') hint = advice('picks')
      else hint = advice(String(last))
    } else hint = reason instanceof Error ? reason.message : advice('')
  } catch (e) {
    const message = e instanceof SyntaxError ? e.message : ''
    const pos = message.match(/position (\d+)/)
    if (pos || /end of JSON/i.test(message)) {
      at = pos ? Number(pos[1]) : raw.length
      mark = true
      const start = raw.slice(0, at)
      path =
        tr('Linje') +
        ' ' +
        start.split('\n').length +
        ' · ' +
        tr('kolonne') +
        ' ' +
        (at - start.lastIndexOf('\n'))
    }
    hint = tr(
      'Ugyldig JSON. Kontroller anførselstegn, komma og avsluttende klammer. JSON tillater ikke kommentarer.',
    )
  }
  const start = Math.max(0, at - 12000)
  const bodyText = (start ? '…\n' : '') + body.slice(start, start + 50000)
  return {
    name,
    body: bodyText,
    position: mark ? at - start + (start ? 2 : 0) : undefined,
    positions: {
      simple: examplePosition('simple', target, tradeKind),
      full: examplePosition('full', target, tradeKind),
    },
    path,
    hint,
    partial: start > 0 || body.length > 50000,
  }
}
