import './styles.css'
import { createSearchDocument, searchTabs } from './search.js'
import { formatTabDate, TAB_METADATA_KEY } from './tab-metadata.js'
import { browserApi } from './webextension-api.js'
import { navigationDirection } from './navigation.js'
import {
  DEFAULT_SHORTCUTS,
  matchesShortcut,
  mergeShortcutSettings,
  SHORTCUT_SETTINGS_KEY,
} from './shortcut-settings.js'

const queryInput = document.querySelector('#query')
const resultsElement = document.querySelector('#results')
const statusElement = document.querySelector('#status')
const settingsButton = document.querySelector('#open-settings')

let documents = []
let results = []
let selectedIndex = 0
let shortcuts = { ...DEFAULT_SHORTCUTS }

function displayUrl(rawUrl = '') {
  try {
    const url = new URL(rawUrl)
    return `${url.hostname}${url.pathname === '/' ? '' : url.pathname}`
  } catch {
    return rawUrl
  }
}

function faviconUrl(tab) {
  return tab.favIconUrl || ''
}

function appendHighlightedTitle(element, text, highlightedIndices) {
  const highlighted = new Set(highlightedIndices)
  let mark = null

  Array.from(text).forEach((char, index) => {
    if (highlighted.has(index)) {
      if (!mark) {
        mark = document.createElement('mark')
        element.append(mark)
      }
      mark.append(char)
    } else {
      mark = null
      element.append(char)
    }
  })
}

function createTabItem(result, index) {
  const { tab, matchedBy, matchedTitleIndices } = result
  const item = document.createElement('li')
  item.className = `result${index === selectedIndex ? ' selected' : ''}`
  item.setAttribute('role', 'option')
  item.setAttribute('aria-selected', String(index === selectedIndex))
  item.dataset.index = String(index)

  const icon = document.createElement('div')
  icon.className = 'favicon-wrap'
  if (faviconUrl(tab)) {
    const image = document.createElement('img')
    image.className = 'favicon'
    image.src = faviconUrl(tab)
    image.alt = ''
    image.addEventListener('error', () => image.remove())
    icon.append(image)
  }

  const copy = document.createElement('div')
  copy.className = 'copy'
  const title = document.createElement('div')
  title.className = 'title'
  appendHighlightedTitle(title, tab.title || '无标题', matchedTitleIndices)
  const meta = document.createElement('div')
  meta.className = 'meta'
  const url = document.createElement('span')
  url.textContent = displayUrl(tab.url)
  meta.append(url)

  if (matchedBy.includes('pinyin') || matchedBy.includes('initials')) {
    const badge = document.createElement('span')
    badge.className = 'badge'
    badge.textContent = matchedBy.includes('initials') ? '拼音首字母' : '拼音'
    meta.append(badge)
  }

  copy.append(title, meta)

  const dates = document.createElement('div')
  dates.className = 'dates'
  const createdLabel = tab.createdAtEstimated ? '发现' : '创建'
  const created = document.createElement('time')
  created.dateTime = new Date(tab.createdAt).toISOString()
  created.textContent = `${createdLabel} ${formatTabDate(tab.createdAt)}`
  created.title = tab.createdAtEstimated
    ? '该标签页早于扩展开始记录的时间，因此显示首次发现时间'
    : '标签页创建时间'
  const lastOpened = document.createElement('time')
  lastOpened.dateTime = new Date(tab.lastOpenedAt).toISOString()
  lastOpened.textContent = `最近 ${formatTabDate(tab.lastOpenedAt)}`
  lastOpened.title = '标签页最近一次成为活动标签的时间'
  dates.append(created, lastOpened)

  const windowBadge = document.createElement('span')
  windowBadge.className = 'window-badge'
  windowBadge.textContent = tab.currentWindow ? '当前窗口' : '其他窗口'

  copy.append(dates)
  item.append(icon, copy, windowBadge)
  item.addEventListener('mouseenter', () => select(index))
  item.addEventListener('click', () => activate(index))
  return item
}

function render() {
  resultsElement.replaceChildren(
    ...results.slice(0, 60).map((result, index) => createTabItem(result, index)),
  )

  if (results.length === 0) {
    statusElement.textContent = '没有匹配的标签页'
    statusElement.classList.add('empty')
  } else {
    statusElement.textContent = `${results.length} 个匹配结果`
    statusElement.classList.remove('empty')
  }
}

function filter() {
  results = searchTabs(documents, queryInput.value)
  selectedIndex = 0
  render()
}

function select(nextIndex) {
  if (!results.length) return
  selectedIndex = (nextIndex + results.length) % results.length

  const items = resultsElement.querySelectorAll('.result')
  items.forEach((item, index) => {
    const selected = index === selectedIndex
    item.classList.toggle('selected', selected)
    item.setAttribute('aria-selected', String(selected))
  })
  items[selectedIndex]?.scrollIntoView({ block: 'nearest' })
}

async function activate(index) {
  const tab = results[index]?.tab
  if (!tab?.id) return

  if (!tab.currentWindow) {
    await browserApi.windows.update(tab.windowId, { focused: true })
  }
  await browserApi.tabs.update(tab.id, { active: true })
  window.close()
}

queryInput.addEventListener('input', filter)
queryInput.addEventListener('keydown', (event) => {
  const direction = navigationDirection(event, shortcuts)
  if (direction !== 0) {
    event.preventDefault()
    select(selectedIndex + direction)
  } else if (matchesShortcut(event, shortcuts.activate)) {
    event.preventDefault()
    activate(selectedIndex)
  } else if (matchesShortcut(event, shortcuts.close)) {
    event.preventDefault()
    window.close()
  }
})

settingsButton.addEventListener('click', () => browserApi.runtime.openOptionsPage())

async function start() {
  try {
    const [tabs, currentWindow, stored] = await Promise.all([
      browserApi.tabs.query({}),
      browserApi.windows.getCurrent(),
      browserApi.storage.local.get([TAB_METADATA_KEY, SHORTCUT_SETTINGS_KEY]),
    ])
    const metadata = stored[TAB_METADATA_KEY] || {}
    shortcuts = mergeShortcutSettings(stored[SHORTCUT_SETTINGS_KEY])
    document.querySelector('#previous-shortcut-hint').textContent = shortcuts.previous
    document.querySelector('#next-shortcut-hint').textContent = shortcuts.next
    document.querySelector('#activate-shortcut-hint').textContent = shortcuts.activate
    const observedAt = Date.now()
    documents = tabs.map((tab) =>
      createSearchDocument({
        ...tab,
        currentWindow: tab.windowId === currentWindow.id,
        createdAt: metadata[tab.id]?.createdAt || observedAt,
        createdAtEstimated: metadata[tab.id]?.createdAtEstimated ?? true,
        lastOpenedAt:
          tab.lastAccessed || metadata[tab.id]?.lastOpenedAt || observedAt,
      }),
    )
    filter()
    queryInput.focus()
  } catch (error) {
    statusElement.textContent = `无法读取标签页：${error.message}`
    statusElement.classList.add('empty')
  }
}

start()
