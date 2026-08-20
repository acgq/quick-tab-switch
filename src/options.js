import './options.css'
import {
  DEFAULT_SHORTCUTS,
  eventToShortcut,
  isSafePopupShortcut,
  mergeShortcutSettings,
  SHORTCUT_SETTINGS_KEY,
} from './shortcut-settings.js'
import { browserApi } from './webextension-api.js'

const labels = {
  next: ['选择下一项', '默认 Alt+N'],
  previous: ['选择上一项', '默认 Alt+P'],
  activate: ['切换到标签页', '默认 Enter'],
  close: ['关闭切换器', '默认 Escape'],
}

const message = document.querySelector('#message')
const list = document.querySelector('#popup-shortcuts')
const globalInput = document.querySelector('#global-shortcut')
const globalHelp = document.querySelector('#global-help')
let settings = { ...DEFAULT_SHORTCUTS }
let messageTimer

function showMessage(text, isError = false) {
  clearTimeout(messageTimer)
  message.textContent = text
  message.classList.toggle('error', isError)
  message.classList.add('visible')
  messageTimer = setTimeout(() => message.classList.remove('visible'), 2600)
}

async function saveSettings() {
  await browserApi.storage.local.set({ [SHORTCUT_SETTINGS_KEY]: settings })
  showMessage('快捷键已保存')
}

function makeRecorder(name) {
  const [title, description] = labels[name]
  const row = document.createElement('div')
  row.className = 'shortcut-row'
  const copy = document.createElement('div')
  const strong = document.createElement('strong')
  strong.textContent = title
  const small = document.createElement('small')
  small.textContent = description
  copy.append(strong, small)

  const input = document.createElement('input')
  input.className = 'recorder'
  input.readOnly = true
  input.value = settings[name]
  input.setAttribute('aria-label', `${title}快捷键`)
  input.addEventListener('focus', () => input.classList.add('recording'))
  input.addEventListener('blur', () => input.classList.remove('recording'))
  input.addEventListener('keydown', async (event) => {
    event.preventDefault()
    event.stopPropagation()
    const shortcut = eventToShortcut(event)
    if (!shortcut) return
    if (!isSafePopupShortcut(shortcut)) {
      showMessage('字母和数字必须搭配 Ctrl、Alt 或 Command', true)
      return
    }
    if (
      Object.entries(settings).some(
        ([otherName, value]) => otherName !== name && value === shortcut,
      )
    ) {
      showMessage('该快捷键已用于其他操作', true)
      return
    }
    settings[name] = shortcut
    input.value = shortcut
    input.blur()
    await saveSettings()
  })

  row.append(copy, input)
  return row
}

function renderPopupShortcuts() {
  list.replaceChildren(...Object.keys(labels).map(makeRecorder))
}

async function loadGlobalShortcut() {
  const commands = await browserApi.commands.getAll()
  const command = commands.find(({ name }) => name === '_execute_action')
  globalInput.value = command?.shortcut || '未设置'

  const canUpdateDirectly = typeof browserApi.commands.update === 'function'
  globalInput.disabled = !canUpdateDirectly
  globalHelp.textContent = canUpdateDirectly
    ? 'Firefox 支持直接录入；点击右侧也可使用浏览器原生页面。'
    : 'Chromium 要求在浏览器原生页面修改。'

  if (canUpdateDirectly) {
    globalInput.addEventListener('keydown', async (event) => {
      event.preventDefault()
      const shortcut = eventToShortcut(event)
      if (!shortcut) return
      try {
        await browserApi.commands.update({ name: '_execute_action', shortcut })
        globalInput.value = shortcut
        globalInput.blur()
        showMessage('浏览器快捷键已更新')
      } catch (error) {
        showMessage(error.message, true)
      }
    })
  }
}

document.querySelector('#native-shortcuts').addEventListener('click', async () => {
  if (typeof browserApi.commands.openShortcutSettings === 'function') {
    await browserApi.commands.openShortcutSettings()
  } else {
    await browserApi.tabs.create({ url: 'chrome://extensions/shortcuts' })
  }
})

document.querySelector('#reset-popup').addEventListener('click', async () => {
  settings = { ...DEFAULT_SHORTCUTS }
  renderPopupShortcuts()
  await saveSettings()
})

async function start() {
  const stored = await browserApi.storage.local.get(SHORTCUT_SETTINGS_KEY)
  settings = mergeShortcutSettings(stored[SHORTCUT_SETTINGS_KEY])
  renderPopupShortcuts()
  await loadGlobalShortcut()
}

start().catch((error) => showMessage(error.message, true))
