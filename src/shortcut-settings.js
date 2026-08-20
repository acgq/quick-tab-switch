export const SHORTCUT_SETTINGS_KEY = 'quickTabSwitchShortcutsV1'

export const DEFAULT_SHORTCUTS = Object.freeze({
  next: 'Alt+N',
  previous: 'Alt+P',
  activate: 'Enter',
  close: 'Escape',
})

const KEY_NAMES = {
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ' ': 'Space',
}

function eventKey(event) {
  if (event.code?.startsWith('Key')) return event.code.slice(3).toUpperCase()
  if (event.code?.startsWith('Digit')) return event.code.slice(5)
  return KEY_NAMES[event.key] || event.key
}

export function eventToShortcut(event) {
  const key = eventKey(event)
  if (!key || ['Alt', 'Control', 'Shift', 'Meta'].includes(key)) return null

  const parts = []
  if (event.ctrlKey) parts.push('Ctrl')
  if (event.altKey) parts.push('Alt')
  if (event.shiftKey) parts.push('Shift')
  if (event.metaKey) parts.push('Command')
  parts.push(key.length === 1 ? key.toUpperCase() : key)
  return parts.join('+')
}

export function matchesShortcut(event, shortcut) {
  return Boolean(shortcut) && eventToShortcut(event) === shortcut
}

export function mergeShortcutSettings(stored) {
  return { ...DEFAULT_SHORTCUTS, ...(stored || {}) }
}

export function isSafePopupShortcut(shortcut) {
  const parts = shortcut?.split('+') || []
  const key = parts.at(-1)
  const hasModifier = parts.some((part) =>
    ['Ctrl', 'Alt', 'Command'].includes(part),
  )
  return (
    hasModifier ||
    ['Enter', 'Escape', 'Tab', 'Up', 'Down', 'Left', 'Right'].includes(key)
  )
}
