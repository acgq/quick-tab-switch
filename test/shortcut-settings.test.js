import { describe, expect, it } from 'vitest'
import {
  eventToShortcut,
  isSafePopupShortcut,
  matchesShortcut,
  mergeShortcutSettings,
} from '../src/shortcut-settings.js'

describe('shortcut settings', () => {
  it('serializes and matches a keyboard event', () => {
    const event = { code: 'KeyN', key: 'n', altKey: true, ctrlKey: false, shiftKey: false, metaKey: false }
    expect(eventToShortcut(event)).toBe('Alt+N')
    expect(matchesShortcut(event, 'Alt+N')).toBe(true)
  })

  it('accepts navigation keys but protects plain text input', () => {
    expect(isSafePopupShortcut('Enter')).toBe(true)
    expect(isSafePopupShortcut('Ctrl+J')).toBe(true)
    expect(isSafePopupShortcut('J')).toBe(false)
  })

  it('fills missing settings with defaults', () => {
    expect(mergeShortcutSettings({ next: 'Ctrl+J' })).toMatchObject({
      next: 'Ctrl+J',
      previous: 'Alt+P',
      activate: 'Enter',
      close: 'Escape',
    })
  })
})
