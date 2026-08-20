import { DEFAULT_SHORTCUTS, matchesShortcut } from './shortcut-settings.js'

export function navigationDirection(event, shortcuts = DEFAULT_SHORTCUTS) {
  if (matchesShortcut(event, shortcuts.next)) return 1
  if (matchesShortcut(event, shortcuts.previous)) return -1
  if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey)) {
    return 1
  }
  if (event.key === 'ArrowUp' || (event.key === 'Tab' && event.shiftKey)) {
    return -1
  }

  return 0
}
