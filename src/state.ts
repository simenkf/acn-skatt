import { tr, translatedLabels } from './lib/i18n'
import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import {
  blank,
  banks,
  nowYear,
  base,
  market,
  year,
  patched,
  validate,
  today,
  type Trade,
  type Book,
  type Patch,
  type Kind,
  date,
  sorted,
  rounds,
  osloDay,
} from './lib/model'
import { bankHistory, bankNames } from './lib/inventory'
import { diagnose } from './lib/diagnostics'
import { examples, type ExampleMode } from './lib/examples'
import { calculate, uniqueGaps } from './lib/engine'
import { deduction, shareRate } from './lib/estimates'
import {
  deserialize,
  InvalidContents,
  download,
  locked,
  pickOpen,
  requireJson,
  pickSave,
  serialize,
  write,
  type FileRef,
} from './lib/files'
export const pages = translatedLabels({
  home: 'Oversikt',
  trades: 'Transaksjoner',
  report: 'Skattemelding',
  shield: 'Skjerming',
  div: 'Utbytte',
  tax: 'Kildeskatt',
  data: 'Kurser og satser',
  help: 'Brukerveiledning',
  simulate: 'Simuler salg',
})
export type Page = keyof typeof pages
export const entered = ref(false)
export const tourRequested = ref(false)
export const touring = ref(false)
const portfolio = shallowRef<Book>(blank())
const tourExample = shallowRef<Book>(examples.full.portfolio)
const patches = shallowRef<Patch[]>([])
const overrides = ref(new Set<string>())
const useClose = ref(false)
const usePayment = ref(false)
export const hasTemporary = computed(
  () => patches.value.length > 0 || overrides.value.size > 0 || useClose.value || usePayment.value,
)

// Only the view uses sample data. File operations and history always use the real portfolio.
export const book = computed(() => (touring.value ? tourExample.value : portfolio.value))
function tourSetting<T>(source: Ref<T>, example: () => T) {
  return computed({
    get: () => (touring.value ? example() : source.value),
    set: (value: T) => {
      if (!touring.value) source.value = value
    },
  })
}
export const changes = tourSetting(patches, () => [])
export const closeMode = tourSetting(useClose, () => false)
export const paymentMode = tourSetting(usePayment, () => false)
export function resetMethods() {
  closeMode.value = false
  paymentMode.value = false
}
export const temporaryV2A = tourSetting(overrides, () => new Set<string>())
export const includePriorSales = tourSetting(ref(false), () => false)
export const page = ref<Page>('home'),
  menu = ref(false)
export const modal = ref<
  | ''
  | 'edit'
  | 'demo'
  | 'excel'
  | 'table'
  | 'invalid'
  | 'save'
  | 'unlock'
  | 'batch'
  | 'patch'
  | 'file'
  | 'paste'
  | 'release'
  | 'lot'
>('')
export const ordered = computed(() => sorted(book.value.trades))
export const inventory = computed(() => bankHistory(ordered.value))
export const bankList = computed(() => bankNames(book.value))
// Suggestions include certificate-only banks without treating them as holdings.
export const bankOptions = computed(() => [
  ...new Set([...banks, ...bankList.value, ...book.value.certificates.map((c) => c.bank)]),
])
export function customBankName(value: string) {
  const name = value.trim()
  return (
    bankOptions.value.find((b) => b === name) ??
    bankOptions.value.find((b) => b.toLowerCase() === name.toLowerCase()) ??
    name
  )
}
export const lotId = ref('')
export function viewLot(id: string) {
  lotId.value = id
  modal.value = 'lot'
}
export const missingRounds = computed(() => {
  const seen = new Set(ordered.value.filter((t) => t.kind === 'espp').map((t) => t.day))
  const since = [...seen][0]
  const latest = rounds[0]
  const last = [...seen].at(-1)
  return rounds.filter(
    (d) =>
      since &&
      d >= since &&
      (d <= last! || d === latest) &&
      !seen.has(d) &&
      !book.value.skipped?.includes(d),
  )
})
const closePurchases = computed(() => {
  const manual = new Set(changes.value.filter((c) => c.kind === 'espp').map((c) => c.key))
  return ordered.value.filter((t) => {
    const quote = base.espp[t.day]
    return (
      t.kind === 'espp' && !t.basis && !manual.has(t.day) && quote?.close && market(quote) !== quote.close
    )
  })
})
export const closeCount = computed(() => closePurchases.value.length)
export const effectiveChanges = computed<Patch[]>(() => {
  if (!closeMode.value) return changes.value
  const days = new Set(closePurchases.value.map((t) => t.day))
  return [
    ...changes.value,
    ...Array.from(days, (key): Patch => ({ kind: 'espp', key, value: base.espp[key].close })),
  ]
})
export const data = computed(() => {
  const values = patched(effectiveChanges.value)
  return paymentMode.value ? { ...values, dividendDate: 'pay' as const } : values
})
export const reports = computed(() => calculate(book.value, data.value))
export const gaps = computed(() => uniqueGaps(reports.value))
export const missing = computed(() => gaps.value.filter((g) => g.kind !== 'rates' || +g.key < nowYear))
export const missingTaxInputs = computed(() => missing.value.filter((g) => g.kind !== 'end'))
export const dividendCount = computed(
  () =>
    reports.value
      .flatMap((r) => r.entitlements)
      .filter((p) => year(p.ex) !== year(p.pay) || shareRate(p.ex) !== shareRate(p.pay)).length,
)
export const deductions = computed(() =>
  reports.value.flatMap((r) => r.received.map((p) => deduction(p, book.value, temporaryV2A.value))),
)
export const selected = tourSetting(ref(nowYear - 1), () => nowYear - 1)
export const current = computed(() => reports.value.at(-1))
export const report = computed(() => reports.value.find((r) => r.y === selected.value) ?? current.value)
export const has = computed(() => !!book.value.trades.length)
export const isDemo = ref(false),
  dirty = ref(false),
  fileName = ref(''),
  activeSave = ref(false),
  protectedFile = ref(false),
  busy = ref(false)
export const message = ref(''),
  error = ref('')
let timer: ReturnType<typeof setTimeout>
export function toast(text: string) {
  message.value = text
  clearTimeout(timer)
  timer = setTimeout(() => (message.value = ''), 4000)
}
export function issue(e: unknown) {
  if (e instanceof DOMException && e.name === 'AbortError') return
  error.value =
    e instanceof SyntaxError
      ? tr('Ugyldig fil. Velg en JSON-fil lagret fra ACN Skatt.')
      : e instanceof Error
        ? e.message
        : tr('Handlingen mislyktes.')
}
export const invalidFile = shallowRef<ReturnType<typeof diagnose>>()
function explainFile(raw: string, name: string, reason: unknown) {
  invalidFile.value = diagnose(raw, name, reason)
  staged = undefined
  error.value = ''
  modal.value = 'invalid'
}
export function close() {
  invalidFile.value = undefined
  staged = undefined
  modal.value = ''
  error.value = ''
}
export function go(p: Page) {
  menu.value = false
  page.value = p
  if (location.hash !== '#' + p) location.hash = p
  window.scrollTo({ top: 0 })
}
function hash() {
  const p = location.hash.slice(1)
  if (Object.hasOwn(pages, p)) page.value = p as Page
  else page.value = 'home'
  menu.value = false
  window.scrollTo({ top: 0 })
}
hash()
window.addEventListener('hashchange', hash)
export const editing = ref<Trade>(),
  kind = ref<Kind>('espp')
export const daySuggestion = ref('')
export function edit(k: Kind = 'espp', t?: Trade) {
  daySuggestion.value = ''
  editing.value = t
  kind.value = k
  modal.value = 'edit'
}
export const patchTarget = ref<{ kind: Patch['kind']; key: string }>()
export function patch(k: Patch['kind'] = 'rates', id = '') {
  patchTarget.value = { kind: k, key: id }
  modal.value = 'patch'
}
let handle: FileRef | undefined,
  pass = '',
  lastRaw = ''
let staged: { ref?: FileRef; raw: string; name: string } | undefined
export const draftEnabled = ref(false)
const draftKey = 'acn-skatt-v1-draft'
function getDraft() {
  try {
    return localStorage.getItem(draftKey)
  } catch {
    return null
  }
}
export const draft = ref(!!getDraft())
export function clearDraft() {
  try {
    localStorage.removeItem(draftKey)
    draft.value = false
    draftEnabled.value = false
  } catch {
    issue(Error(tr('Nettleseren tillater ikke lokal lagring.')))
  }
}
function writeDraft() {
  if (draftEnabled.value && !isDemo.value && !protectedFile.value) {
    try {
      localStorage.setItem(draftKey, JSON.stringify(portfolio.value))
      draft.value = true
    } catch {
      draftEnabled.value = false
      issue(Error(tr('Kunne ikke lagre utkastet i denne nettleseren. Lagre filen manuelt.')))
    }
  }
}
export function toggleDraft() {
  if (draftEnabled.value) {
    clearDraft()
    return
  }
  if (draft.value && !confirm(tr('Erstatt det lokale utkastet i denne nettleseren?'))) return
  draftEnabled.value = true
  writeDraft()
}
function canReplace() {
  if (busy.value) {
    toast(tr('Vent til lagringen er ferdig.'))
    return false
  }
  if (
    !isDemo.value &&
    (dirty.value || hasTemporary.value) &&
    !confirm(tr('Ulagrede endringer og midlertidige valg forsvinner fra denne økten. Fortsette?'))
  )
    return false
  return true
}
function load(b: Book, filename = '', ref?: FileRef, raw = '', password = '') {
  undoStack.value = []
  redoStack.value = []
  handle = ref
  canWriteCurrent.value = !!ref && /\.json$/i.test(filename)
  pass = password
  lastRaw = raw
  entered.value = true
  temporaryV2A.value = new Set()
  includePriorSales.value = false
  activeSave.value = false
  fileName.value = filename
  protectedFile.value = !!pass
  isDemo.value = false
  dirty.value = false
  draftEnabled.value = false
  changes.value = []
  resetMethods()
  portfolio.value = b
  selected.value = Math.max(nowYear - 1, reports.value[0]?.y ?? 0)
  staged = undefined
  close()
  go('home')
}
export function reset(example?: ExampleMode) {
  if (!canReplace()) return
  const sample = example ? examples[example].portfolio : blank()
  tourExample.value = example ? sample : examples.full.portfolio
  load(sample)
  isDemo.value = !!example
  tourRequested.value = true
}
export function exitPortfolio() {
  if (!canReplace()) return
  load(blank())
  menu.value = false
  entered.value = false
  message.value = ''
}
export function restore() {
  if (!canReplace()) return
  try {
    load(validate(JSON.parse(getDraft()!)))
    dirty.value = true
    draftEnabled.value = true
  } catch (e) {
    issue(e)
  }
}
export async function openFile(file?: File) {
  if (!canReplace()) return
  try {
    const ref = file ? undefined : await pickOpen()
    const f = file ?? (await ref!.getFile())
    requireJson(f.name)
    if (f.size > 24 * 1024 ** 2) throw Error(tr('Filen er for stor.'))
    const raw = await f.text()
    staged = { ref, raw, name: f.name }
    let protectedJson = false
    try {
      protectedJson = locked(raw)
    } catch (e) {
      explainFile(raw, f.name, e)
      return
    }
    if (protectedJson) {
      modal.value = 'unlock'
      return
    }
    await unlock('', false)
  } catch (e) {
    issue(e)
  }
}
export async function unlock(password: string, protectedJson = true) {
  if (!staged) return
  busy.value = true
  try {
    const { ref, raw, name } = staged
    const attempt = staged
    let next: Book
    try {
      next = await deserialize(raw, password)
    } catch (e) {
      if (attempt !== staged) return
      if (e instanceof InvalidContents) explainFile(e.raw, name, e.reason)
      else if (!protectedJson) explainFile(raw, name, e)
      else issue(e)
      return
    }
    if (attempt !== staged) return
    load(next, name, ref, raw, password)
    const latest = ordered.value.at(-1)
    toast(
      (!ref ? tr('Åpnet som kopi. ') : '') +
        (latest ? tr('Siste handel · ') + date(latest.day) : tr('Porteføljen er åpnet.')),
    )
  } catch (e) {
    issue(e)
  } finally {
    busy.value = false
  }
}
async function autoSave() {
  if (!activeSave.value || !handle || busy.value || !dirty.value) return
  busy.value = true
  try {
    while (dirty.value && activeSave.value && handle) {
      const snapshot = portfolio.value
      const raw = await serialize(snapshot, pass)
      await write(handle, raw, lastRaw)
      lastRaw = raw
      if (portfolio.value === snapshot) dirty.value = false
    }
  } catch (e) {
    handle = undefined
    canWriteCurrent.value = false
    activeSave.value = false
    issue(e)
    error.value = tr('Automatisk lagring stoppet. ') + error.value + tr(' Lagre en kopi.')
  } finally {
    busy.value = false
  }
}
export const undoStack = shallowRef<Book[]>([])
export const redoStack = shallowRef<Book[]>([])
export function stepHistory(undo: boolean) {
  if (modal.value || touring.value) return
  const from = undo ? undoStack : redoStack,
    to = undo ? redoStack : undoStack
  const prev = from.value.at(-1)
  if (!prev) return
  to.value = [...to.value, portfolio.value]
  from.value = from.value.slice(0, -1)
  commit(prev, undo ? tr('Endringen er angret.') : tr('Endringen er gjort om.'), true)
}
export function commit(next: Book, text = '', replay = false) {
  const b = validate(next)
  if (!replay) {
    undoStack.value = [...undoStack.value.slice(-29), portfolio.value]
    redoStack.value = []
  }
  if (!entered.value) {
    entered.value = true
    tourRequested.value = true
    go('home')
  }
  portfolio.value = b
  if (!reports.value.some((r) => r.y === selected.value)) selected.value = current.value?.y ?? nowYear - 1
  close()
  if (text) toast(text)
  if (isDemo.value) return
  dirty.value = true
  writeDraft()
  void autoSave()
}
export function setTrades(trades: Trade[], message: string) {
  const skipped = portfolio.value.skipped?.filter(
    (d) => !trades.some((t) => t.day === d && t.kind === 'espp'),
  )
  commit({ ...portfolio.value, trades, skipped }, message)
}
export const canWriteCurrent = ref(false)
export function stopAuto() {
  activeSave.value = false
  toast(tr('Automatisk lagring er slått av.'))
}
export async function save(
  password: string | undefined,
  mode: 'choose' | 'current' | 'download',
  auto: boolean,
) {
  if (busy.value || isDemo.value || touring.value) return
  busy.value = true
  const snapshot = portfolio.value
  try {
    const name = fileName.value.replace(/\.json$/i, '') || 'ACN-' + today
    const target =
      mode === 'current' ? handle : mode === 'choose' ? await pickSave(name + '.json') : undefined
    if (mode !== 'download' && !target) throw Error(tr('Velg filen du vil lagre i.'))
    if (target) requireJson(target.name)
    const secret = password ?? pass
    const raw = await serialize(snapshot, secret)
    if (target) {
      const same =
        target === handle || !!(handle && target.isSameEntry && (await target.isSameEntry(handle)))
      await write(target, raw, same ? lastRaw : undefined)
      handle = target
      lastRaw = raw
      pass = secret
      activeSave.value = auto
      canWriteCurrent.value = /\.json$/i.test(target.name)
      fileName.value = target.name
      protectedFile.value = !!secret
      toast(
        auto
          ? tr('Lagret. Nye endringer skrives til denne filen.')
          : tr('Filen er lagret. Automatisk lagring er av.'),
      )
    } else {
      const time = new Date()
      const stamp =
        osloDay(time) +
        '_' +
        new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/Oslo',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hourCycle: 'h23',
        })
          .format(time)
          .replaceAll(':', '-')
      const prefix =
        fileName.value
          .replace(/\.json$/i, '')
          .replace(/_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}(?: ?\(\d+\))?$/, '') || 'ACN'
      const filename = prefix + '_' + stamp + '.json'
      download(raw, filename)
      if (!handle) {
        pass = secret
        fileName.value = filename
        protectedFile.value = !!secret
      }
      toast(tr('Nedlasting startet. Ta vare på den nyeste JSON-filen.'))
    }
    if (
      secret &&
      draft.value &&
      (draftEnabled.value ||
        confirm(tr('Det ligger et eldre, ukryptert utkast i denne nettleseren. Vil du slette det?')))
    )
      clearDraft()
    if (snapshot === portfolio.value) dirty.value = false
    close()
  } catch (e) {
    issue(e)
  } finally {
    busy.value = false
    if (snapshot !== portfolio.value && dirty.value && handle && activeSave.value) void autoSave()
  }
}
export function quickSave() {
  if (busy.value || modal.value || touring.value) return
  if (isDemo.value) toast(tr('Du ser eksempeltall. Endringer lagres ikke.'))
  else if (!canWriteCurrent.value) modal.value = 'save'
  // A downloaded copy clears dirty without updating the selected file, so always write.
  else void save(undefined, 'current', activeSave.value)
}
// Dates are fixed when the page loads, so every calculation uses the same day.
export const newDay = ref(false)
const checkDay = () => (newDay.value = osloDay() !== today)
window.addEventListener('focus', checkDay)
document.addEventListener('visibilitychange', checkDay)
setInterval(checkDay, 60000)
watch(modal, () => (error.value = ''), { flush: 'sync' })
window.addEventListener('beforeunload', (event) => {
  if (!isDemo.value && (dirty.value || hasTemporary.value || busy.value)) {
    event.preventDefault()
    event.returnValue = true
  }
})
