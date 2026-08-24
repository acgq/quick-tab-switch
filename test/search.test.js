import { describe, expect, it } from 'vitest'
import { createSearchDocument, searchTabs, tokenize } from '../src/search.js'

const tabs = [
  { id: 1, title: '微信网页版', url: 'https://wx.qq.com/', lastAccessed: 10 },
  { id: 2, title: '百度地图 - 上海', url: 'https://map.baidu.com/', lastAccessed: 20 },
  { id: 3, title: 'GitHub Pull Requests', url: 'https://github.com/pulls', lastAccessed: 30 },
].map(createSearchDocument)

describe('tokenize', () => {
  it('splits repeated whitespace into AND terms', () => {
    expect(tokenize('  baidu   shanghai ')).toEqual(['baidu', 'shanghai'])
  })
})

describe('searchTabs', () => {
  it('matches a Chinese title with full Pinyin', () => {
    const result = searchTabs(tabs, 'weixin')[0]
    expect(result.tab.id).toBe(1)
    expect(result.matchedTitleIndices).toEqual([0, 1])
  })

  it('matches a Chinese title with Pinyin initials', () => {
    const result = searchTabs(tabs, 'bd dt')[0]
    expect(result.tab.id).toBe(2)
    expect(result.matchedTitleIndices).toEqual([0, 1, 2, 3])
  })

  it('maps a later full-Pinyin match back to its Chinese characters', () => {
    const result = searchTabs(tabs, 'shanghai')[0]
    expect(result.tab.id).toBe(2)
    expect(result.matchedTitleIndices).toEqual([7, 8])
  })

  it('only starts a full-Pinyin match at the beginning of a syllable', () => {
    const webpage = [
      createSearchDocument({ id: 4, title: '网页', url: '', lastAccessed: 0 }),
    ]

    expect(searchTabs(webpage, 'wang')[0].tab.id).toBe(4)
    expect(searchTabs(webpage, 'wa')[0].tab.id).toBe(4)
    expect(searchTabs(webpage, 'ang')).toEqual([])
    expect(searchTabs(webpage, 'g')).toEqual([])
  })

  it('requires every space-separated term to match', () => {
    expect(searchTabs(tabs, 'baidu shanghai').map((item) => item.tab.id)).toEqual([2])
    expect(searchTabs(tabs, 'baidu beijing')).toEqual([])
  })

  it('still supports fuzzy matching for Latin text', () => {
    expect(searchTabs(tabs, 'gh pr')[0].tab.id).toBe(3)
  })
})
