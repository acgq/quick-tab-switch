import { describe, expect, it } from 'vitest'
import { navigationDirection } from '../src/navigation.js'

function keyboardEvent(overrides) {
  return {
    key: '',
    code: '',
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...overrides,
  }
}

describe('navigationDirection', () => {
  it('uses Alt+N to select the next result', () => {
    expect(navigationDirection(keyboardEvent({ altKey: true, code: 'KeyN' }))).toBe(1)
  })

  it('uses Alt+P to select the previous result', () => {
    expect(navigationDirection(keyboardEvent({ altKey: true, code: 'KeyP' }))).toBe(-1)
  })

  it('does not hijack shortcuts containing other modifiers', () => {
    expect(
      navigationDirection(
        keyboardEvent({ altKey: true, ctrlKey: true, code: 'KeyN' }),
      ),
    ).toBe(0)
  })

  it('keeps arrow and Tab navigation', () => {
    expect(navigationDirection(keyboardEvent({ key: 'ArrowDown' }))).toBe(1)
    expect(navigationDirection(keyboardEvent({ key: 'ArrowUp' }))).toBe(-1)
    expect(navigationDirection(keyboardEvent({ key: 'Tab' }))).toBe(1)
    expect(navigationDirection(keyboardEvent({ key: 'Tab', shiftKey: true }))).toBe(-1)
  })

  it('uses personalized next and previous shortcuts', () => {
    const shortcuts = { next: 'Ctrl+J', previous: 'Ctrl+K' }
    expect(
      navigationDirection(
        keyboardEvent({ ctrlKey: true, code: 'KeyJ' }),
        shortcuts,
      ),
    ).toBe(1)
    expect(
      navigationDirection(
        keyboardEvent({ ctrlKey: true, code: 'KeyK' }),
        shortcuts,
      ),
    ).toBe(-1)
  })
})
