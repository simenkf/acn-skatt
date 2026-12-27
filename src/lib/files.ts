import { tr } from './i18n'
import { type Book, validate } from './model'
const encoder = new TextEncoder()
const encode = (bytes: Uint8Array) => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s)
}
const decode = (s: string) => Uint8Array.from(atob(s), (v) => v.charCodeAt(0))
const iterations = 600000
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (!globalThis.crypto?.subtle)
    throw Error(tr('Nettleseren krever HTTPS eller en lokal fil for passordbeskyttelse.'))
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function serialize(book: Book, password = '') {
  const plain = JSON.stringify(validate(book), null, 2)
  if (!password) return plain
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await derive(password, salt)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(plain))
  return JSON.stringify({
    format: 'acn-locked',
    version: 1,
    iterations,
    salt: encode(salt),
    iv: encode(iv),
    data: encode(new Uint8Array(ciphertext)),
  })
}
export function locked(raw: string) {
  return JSON.parse(raw)?.format === 'acn-locked'
}
// Only surface malformed portfolio data after a successful unlock.
export class InvalidContents extends Error {
  constructor(
    readonly raw: string,
    readonly reason: unknown,
  ) {
    super(reason instanceof Error ? reason.message : tr('Ugyldig fil'))
  }
}
export async function deserialize(raw: string, password = '') {
  if (raw.length > 24 * 1024 ** 2) throw Error(tr('Filen er for stor.'))
  const item = JSON.parse(raw)
  if (item?.format !== 'acn-locked') return validate(item)
  if (item.version !== 1 || item.iterations !== iterations)
    throw Error(tr('Ukjent versjon av passordbeskyttelsen.'))
  let plain
  try {
    const k = await derive(password, decode(item.salt))
    const bytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: decode(item.iv) },
      k,
      decode(item.data),
    )
    plain = new TextDecoder().decode(bytes)
  } catch {
    throw Error(tr('Feil passord eller skadet fil. Prøv på nytt.'))
  }
  try {
    return validate(JSON.parse(plain))
  } catch (e) {
    throw new InvalidContents(plain, e)
  }
}
export type FileRef = {
  getFile: () => Promise<File>
  createWritable: () => Promise<FileSystemWritableFileStream>
  name: string
  isSameEntry?: (other: FileRef) => Promise<boolean>
}
type Pickers = Window & {
  showSaveFilePicker?: (options: object) => Promise<FileRef>
  showOpenFilePicker?: (options: object) => Promise<FileRef[]>
}
const pickers = window as Pickers
const json = {
  get description() {
    return tr('Portefølje i JSON-format')
  },
  accept: { 'application/json': ['.json'] },
}
export function requireJson(name: string) {
  if (!/\.json$/i.test(name))
    throw Error(
      tr(
        'Velg en porteføljefil som slutter på .json. For kjøpslister velger du «Tidligere kalkulator» eller «Excel eller CSV».',
      ),
    )
}
export const direct = !!pickers.showSaveFilePicker && !!pickers.showOpenFilePicker
export const pickOpen = async () =>
  (await pickers.showOpenFilePicker!({ types: [json], excludeAcceptAllOption: true }))[0]
export const pickSave = async (name: string) =>
  pickers.showSaveFilePicker!({ types: [json], excludeAcceptAllOption: true, suggestedName: name })
export async function write(ref: FileRef, data: string, previous?: string) {
  const current = await ref.getFile()
  if (previous !== undefined && (await current.text()) !== previous)
    throw Error(
      tr(
        'Filen er endret i et annet vindu eller på en annen maskin. Lagre en ny kopi og sammenlign filene.',
      ),
    )
  const writer = await ref.createWritable()
  try {
    await writer.write(data)
    await writer.close()
  } catch (e) {
    await writer.abort().catch(() => {})
    throw e
  }
}
export function download(raw: string, filename: string) {
  const link = document.createElement('a')
  link.download = filename
  link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json;charset=utf-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
