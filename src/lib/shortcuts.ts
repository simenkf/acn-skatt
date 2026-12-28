import { entered, quickSave, redoStack, stepHistory, undoStack } from '../state'

const mac = /Mac|iPhone|iPad/.test(navigator.platform)
export const keys = mac
  ? { save: '⌘S', undo: '⌘Z', redo: '⇧⌘Z' }
  : { save: 'Ctrl+S', undo: 'Ctrl+Z', redo: 'Ctrl+Y' }

const textField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest('textarea, [contenteditable], input:not([type="checkbox"], [type="radio"])')

export function shortcut(e: KeyboardEvent) {
  if (!entered.value || e.isComposing || e.altKey || !(mac ? e.metaKey : e.ctrlKey)) return
  const key = e.key.toLowerCase()
  if (key === 's' && !e.shiftKey) {
    e.preventDefault()
    if (!e.repeat) quickSave()
    return
  }
  const redo = (key === 'z' && e.shiftKey) || (key === 'y' && !mac)
  // Text fields keep the browser's own undo history.
  if ((key !== 'z' && !redo) || textField(e.target)) return
  if (!(redo ? redoStack : undoStack).value.length) return
  e.preventDefault()
  stepHistory(!redo)
}
