import { ref } from 'vue'
import english from '../locales/en.json'

export const language = ref<'nb' | 'en'>('nb')
export function setLanguage(locale: 'nb' | 'en') {
  language.value = locale
  if (typeof document !== 'undefined') document.documentElement.lang = locale
  try {
    localStorage.setItem('acn-language', locale)
  } catch {}
}
try {
  if (localStorage.getItem('acn-language') === 'en') setLanguage('en')
} catch {}

// Norwegian source strings act as message IDs. Never translate user input or file values.
const messages: Record<string, string> = english
export function tr(key: string): string {
  return language.value === 'en' && Object.hasOwn(messages, key) ? messages[key] : key
}
export function translatedLabels<T extends Record<string, string>>(labels: T): T {
  return Object.defineProperties(
    {},
    Object.fromEntries(
      Object.entries(labels).map(([key, value]) => [key, { enumerable: true, get: () => tr(value) }]),
    ),
  ) as T
}
