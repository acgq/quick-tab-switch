export function markCurrentWindowTabs(tabs, currentWindowTabs) {
  const currentTabIds = new Set(
    currentWindowTabs.map(({ id }) => id).filter(Number.isInteger),
  )
  const activeCurrentTabIds = new Set(
    currentWindowTabs
      .filter(({ active }) => active)
      .map(({ id }) => id)
      .filter(Number.isInteger),
  )

  return tabs.map((tab) => ({
    ...tab,
    currentWindow: currentTabIds.has(tab.id),
    activeCurrentTab: activeCurrentTabIds.has(tab.id),
  }))
}
