import {
  metadataForNewTab,
  reconcileTabMetadata,
  TAB_METADATA_KEY,
} from './tab-metadata.js'
import { browserApi } from './webextension-api.js'

let mutationQueue = Promise.resolve()

function mutateMetadata(mutator) {
  mutationQueue = mutationQueue
    .then(async () => {
      const stored = await browserApi.storage.local.get(TAB_METADATA_KEY)
      const current = stored[TAB_METADATA_KEY] || {}
      const next = await mutator(current)
      await browserApi.storage.local.set({ [TAB_METADATA_KEY]: next })
    })
    .catch((error) => console.error('Quick Tab Switch metadata error:', error))

  return mutationQueue
}

async function reconcileOpenTabs() {
  const tabs = await browserApi.tabs.query({})
  await mutateMetadata((current) => reconcileTabMetadata(current, tabs))
}

browserApi.tabs.onCreated.addListener((tab) => {
  if (!Number.isInteger(tab.id)) return
  const createdAt = Date.now()
  mutateMetadata((current) => ({
    ...current,
    [tab.id]: metadataForNewTab(tab, createdAt),
  }))
})

browserApi.tabs.onActivated.addListener(({ tabId }) => {
  const openedAt = Date.now()
  mutateMetadata((current) => ({
    ...current,
    [tabId]: {
      ...(current[tabId] || {
        createdAt: openedAt,
        createdAtEstimated: true,
      }),
      lastOpenedAt: openedAt,
    },
  }))
})

browserApi.tabs.onRemoved.addListener((tabId) => {
  mutateMetadata((current) => {
    const next = { ...current }
    delete next[tabId]
    return next
  })
})

reconcileOpenTabs().catch((error) =>
  console.error('Quick Tab Switch startup error:', error),
)
