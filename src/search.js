import { pinyin } from 'pinyin-pro'

const SEPARATORS = new Set([' ', '-', '/', '.', '_', ':'])

export function normalizeText(value = '') {
  return value.normalize('NFKC').toLocaleLowerCase()
}

export function tokenize(query = '') {
  return normalizeText(query).trim().split(/\s+/u).filter(Boolean)
}

export function visibleUrl(rawUrl = '') {
  try {
    const url = new URL(rawUrl)
    return `${url.hostname}${url.pathname === '/' ? '' : url.pathname}`
  } catch {
    return rawUrl
  }
}

function appendMappedText(target, value, titleIndex) {
  for (const char of normalizeText(value)) {
    target.text += char
    target.titleMap.push(titleIndex)
  }
}

function mappedTitle(title) {
  const mapped = { text: '', titleMap: [] }

  Array.from(title).forEach((char, titleIndex) => {
    appendMappedText(mapped, char, titleIndex)
  })

  return mapped
}

function titlePinyin(title) {
  const full = { text: '', titleMap: [], syllableStarts: [] }
  const initials = { text: '', titleMap: [] }
  const details = pinyin(title, { toneType: 'none', type: 'all' })

  details.forEach((detail, titleIndex) => {
    if (detail.isZh) full.syllableStarts.push(full.text.length)
    appendMappedText(full, detail.result, titleIndex)
    appendMappedText(initials, detail.first, titleIndex)
  })

  return { full, initials }
}

export function createSearchDocument(tab) {
  const title = mappedTitle(tab.title || '')
  const url = normalizeText(visibleUrl(tab.url))
  const { full: pinyinFull, initials: pinyinInitials } = titlePinyin(tab.title || '')

  return {
    tab,
    fields: [
      { kind: 'title', ...title, weight: 1.25 },
      { kind: 'url', text: url, weight: 1 },
      { kind: 'pinyin', ...pinyinFull, weight: 1.15 },
      { kind: 'initials', ...pinyinInitials, weight: 1.1 },
    ],
  }
}

export function fuzzyMatch(pattern, text) {
  if (!pattern) return { score: 0, indices: [] }

  const exactAt = text.indexOf(pattern)
  if (exactAt !== -1) {
    const boundaryBonus = exactAt === 0 || SEPARATORS.has(text[exactAt - 1]) ? 30 : 0
    return {
      score: 160 + boundaryBonus - exactAt * 0.3 - (text.length - pattern.length) * 0.01,
      indices: Array.from({ length: pattern.length }, (_, index) => exactAt + index),
    }
  }

  let textIndex = 0
  let previousMatch = -2
  let score = 0
  const indices = []

  for (const char of pattern) {
    const matchAt = text.indexOf(char, textIndex)
    if (matchAt === -1) return null

    score += 10
    if (matchAt === previousMatch + 1) score += 14
    if (matchAt === 0 || SEPARATORS.has(text[matchAt - 1])) score += 18
    score -= (matchAt - textIndex) * 0.25
    previousMatch = matchAt
    textIndex = matchAt + 1
    indices.push(matchAt)
  }

  return {
    score: score - (text.length - pattern.length) * 0.01,
    indices,
  }
}

export function fuzzyScore(pattern, text) {
  return fuzzyMatch(pattern, text)?.score ?? null
}

function pinyinMatch(pattern, field) {
  let matchAt = field.text.indexOf(pattern)

  while (matchAt !== -1 && !field.syllableStarts.includes(matchAt)) {
    matchAt = field.text.indexOf(pattern, matchAt + 1)
  }

  if (matchAt === -1) return null

  return {
    score: 190 - matchAt * 0.3 - (field.text.length - pattern.length) * 0.01,
    indices: Array.from({ length: pattern.length }, (_, index) => matchAt + index),
  }
}

function initialsMatch(pattern, field) {
  const matchAt = field.text.indexOf(pattern)
  if (matchAt === -1) return null

  return {
    score: 180 - matchAt * 0.3 - (field.text.length - pattern.length) * 0.01,
    indices: Array.from({ length: pattern.length }, (_, index) => matchAt + index),
  }
}

function urlMatch(pattern, field) {
  const matchAt = field.text.indexOf(pattern)
  if (matchAt === -1) return null

  const boundaryBonus = matchAt === 0 || SEPARATORS.has(field.text[matchAt - 1])
    ? 30
    : 0

  return {
    score: 160 + boundaryBonus - matchAt * 0.3
      - (field.text.length - pattern.length) * 0.01,
    indices: Array.from({ length: pattern.length }, (_, index) => matchAt + index),
  }
}

function matchField(token, field) {
  if (field.kind === 'pinyin') return pinyinMatch(token, field)
  if (field.kind === 'initials') return initialsMatch(token, field)
  if (field.kind === 'url') return urlMatch(token, field)
  return fuzzyMatch(token, field.text)
}

function scoreToken(token, fields) {
  let best = null
  let kind = null
  let titleIndices = []

  for (const field of fields) {
    const match = matchField(token, field)
    if (match !== null && (best === null || match.score * field.weight > best)) {
      best = match.score * field.weight
      kind = field.kind
      titleIndices = field.titleMap
        ? match.indices.map((index) => field.titleMap[index]).filter(Number.isInteger)
        : []
    }
  }

  return best === null ? null : { score: best, kind, titleIndices }
}

export function searchTabs(documents, query) {
  const tokens = tokenize(query)

  if (tokens.length === 0) {
    return documents
      .map(({ tab }) => ({ tab, score: 0, matchedBy: [], matchedTitleIndices: [] }))
      .sort((a, b) => (b.tab.lastAccessed || 0) - (a.tab.lastAccessed || 0))
  }

  return documents
    .map(({ tab, fields }) => {
      const matches = tokens.map((token) => scoreToken(token, fields))
      if (matches.some((match) => match === null)) return null

      return {
        tab,
        score: matches.reduce((total, match) => total + match.score, 0),
        matchedBy: [...new Set(matches.map((match) => match.kind))],
        matchedTitleIndices: [
          ...new Set(matches.flatMap((match) => match.titleIndices)),
        ].sort((a, b) => a - b),
      }
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.tab.lastAccessed || 0) - (a.tab.lastAccessed || 0),
    )
}
