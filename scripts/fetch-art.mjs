// Usage: node scripts/fetch-art.mjs <steamAppId> <gameId>
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { fetchArt, artFile } = require('../electron/steam-art.ts')

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const [appid, id] = process.argv.slice(2)

if (!appid || !id) {
  console.error('usage: node scripts/fetch-art.mjs <steamAppId> <gameId>')
  process.exit(1)
}

const dir = path.join(root, 'data', 'assets')
const result = await fetchArt(Number(appid), dir, id)
console.log(result.ok ? `ok: ${dir}/${artFile(id, 'poster')}` : `partial: ${result.errors.join(', ')}`)
process.exit(result.ok ? 0 : 1)
