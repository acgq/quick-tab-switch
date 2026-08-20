import { describe, expect, it } from 'vitest'
import {
  metadataForNewTab,
  reconcileTabMetadata,
} from '../src/tab-metadata.js'

describe('tab metadata', () => {
  it('records an exact creation time for newly created tabs', () => {
    expect(metadataForNewTab({ id: 1, lastAccessed: 900 }, 1000)).toEqual({
      createdAt: 1000,
      createdAtEstimated: false,
      lastOpenedAt: 900,
    })
  })

  it('marks pre-existing tabs with an estimated discovery time', () => {
    const result = reconcileTabMetadata({}, [{ id: 2, lastAccessed: 800 }], 1000)
    expect(result[2]).toEqual({
      createdAt: 1000,
      createdAtEstimated: true,
      lastOpenedAt: 800,
    })
  })

  it('preserves known metadata and removes closed tabs', () => {
    const existing = {
      1: { createdAt: 100, createdAtEstimated: false, lastOpenedAt: 200 },
      2: { createdAt: 300, createdAtEstimated: false, lastOpenedAt: 400 },
    }
    expect(reconcileTabMetadata(existing, [{ id: 2 }], 1000)).toEqual({
      2: existing[2],
    })
  })
})
