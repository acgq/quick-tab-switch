import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const target = process.argv[2]
if (!['chrome', 'firefox'].includes(target)) {
  throw new Error('Target must be chrome or firefox')
}

const manifestPath = resolve(`dist/${target}/manifest.json`)
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))

if (target === 'chrome') {
  delete manifest.background.scripts
  delete manifest.browser_specific_settings
} else {
  delete manifest.background.service_worker
}

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
