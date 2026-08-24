import { describe, expect, it } from 'vitest'
import { markCurrentWindowTabs } from '../src/tab-window.js'

describe('markCurrentWindowTabs', () => {
  it('marks only tabs returned by the current-window query', () => {
    const tabs = [
      { id: 1, windowId: 10 },
      { id: 2, windowId: 20, active: true },
      { id: 3, windowId: 20, active: false },
    ]

    expect(markCurrentWindowTabs(tabs, [tabs[1], tabs[2]])).toEqual([
      { id: 1, windowId: 10, currentWindow: false, activeCurrentTab: false },
      { id: 2, windowId: 20, active: true, currentWindow: true, activeCurrentTab: true },
      { id: 3, windowId: 20, active: false, currentWindow: true, activeCurrentTab: false },
    ])
  })

  it('does not mistake missing window IDs for the same window', () => {
    const tabs = [{ id: 1, active: true }, { id: 2, active: true }]

    expect(markCurrentWindowTabs(tabs, [tabs[0]])).toEqual([
      { id: 1, active: true, currentWindow: true, activeCurrentTab: true },
      { id: 2, active: true, currentWindow: false, activeCurrentTab: false },
    ])
  })
})
