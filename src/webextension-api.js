export const browserApi = globalThis.browser ?? globalThis.chrome

if (!browserApi) {
  throw new Error('WebExtension API is unavailable')
}
