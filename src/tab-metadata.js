export const TAB_METADATA_KEY = 'quickTabSwitchMetadataV1'

export function metadataForNewTab(tab, now = Date.now()) {
  return {
    createdAt: now,
    createdAtEstimated: false,
    lastOpenedAt: tab.lastAccessed || now,
  }
}

export function reconcileTabMetadata(current, tabs, now = Date.now()) {
  return Object.fromEntries(
    tabs
      .filter((tab) => Number.isInteger(tab.id))
      .map((tab) => {
        const existing = current[tab.id]
        return [
          tab.id,
          existing || {
            createdAt: now,
            createdAtEstimated: true,
            lastOpenedAt: tab.lastAccessed || now,
          },
        ]
      }),
  )
}

export function formatTabDate(timestamp) {
  if (!timestamp) return '未知'

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(timestamp)
}
