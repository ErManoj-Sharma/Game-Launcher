import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import type { ArtKind } from '../src/types'

const BASE = 'https://cdn.cloudflare.steamstatic.com/steam/apps'

const REMOTE: Record<ArtKind, string> = {
  poster: 'library_600x900.jpg',
  logo: 'logo.png',
  hero: 'library_hero.jpg',
}

export const ART_KINDS: ArtKind[] = ['poster', 'logo', 'hero']

export function artFile(id: string, kind: ArtKind): string {
  return `${id}-${kind}.${kind === 'logo' ? 'png' : 'jpg'}`
}

export const CUSTOM_POSTER_EXTS = ['png', 'jpg', 'jpeg', 'webp']

export function customPosterFile(id: string, ext: string): string {
  return `${id}-custom.${ext.toLowerCase()}`
}

export function isValidGameId(id: string): boolean {
  return typeof id === 'string' && /^[a-z0-9-]+$/.test(id)
}

export function isPosterPath(file: string): boolean {
  return CUSTOM_POSTER_EXTS.includes(path.extname(file).slice(1).toLowerCase())
}

export function replaceCustomPoster(
  dir: string,
  id: string,
  sourcePath: string
): { ok: boolean; error?: string } {
  const ext = path.extname(sourcePath).slice(1).toLowerCase()
  const final = path.join(dir, customPosterFile(id, ext))
  const temp = `${final}.tmp-${randomUUID()}`
  fs.copyFileSync(sourcePath, temp)
  if (!clearCustomPoster(dir, id) || findCustomPoster(dir, id)) {
    fs.unlinkSync(temp)
    return { ok: false, error: 'Could not replace the poster — the old file is in use.' }
  }
  fs.renameSync(temp, final)
  return { ok: true }
}

export function findCustomPoster(dir: string, id: string): string | null {
  for (const ext of CUSTOM_POSTER_EXTS) {
    const file = path.join(dir, customPosterFile(id, ext))
    if (fs.existsSync(file)) return file
  }
  return null
}

export function clearCustomPoster(dir: string, id: string): boolean {
  let ok = true
  for (const ext of CUSTOM_POSTER_EXTS) {
    try {
      fs.unlinkSync(path.join(dir, customPosterFile(id, ext)))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') ok = false
    }
  }
  return ok
}

export function clearArt(dir: string, id: string): boolean {
  let ok = true
  for (const kind of ART_KINDS) {
    try {
      fs.unlinkSync(path.join(dir, artFile(id, kind)))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') ok = false
    }
  }
  return ok
}

export function artUrls(appid: number): Record<ArtKind, string> {
  return {
    poster: `${BASE}/${appid}/${REMOTE.poster}`,
    logo: `${BASE}/${appid}/${REMOTE.logo}`,
    hero: `${BASE}/${appid}/${REMOTE.hero}`,
  }
}

export function missingArt(dir: string, id: string): ArtKind[] {
  return ART_KINDS.filter((kind) => !fs.existsSync(path.join(dir, artFile(id, kind))))
}

export interface FetchArtResult {
  ok: boolean
  downloaded: string[]
  errors: string[]
}

export async function fetchArt(
  appid: number,
  dir: string,
  id: string,
  { fetchImpl = fetch, timeoutMs = 20000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {}
): Promise<FetchArtResult> {
  const urls = artUrls(appid)
  const downloaded: string[] = []
  const errors: string[] = []
  await fs.promises.mkdir(dir, { recursive: true })

  for (const kind of ART_KINDS) {
    const file = artFile(id, kind)
    const dest = path.join(dir, file)
    if (fs.existsSync(dest)) continue
    try {
      const res = await fetchImpl(urls[kind], { signal: AbortSignal.timeout(timeoutMs) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      if (!buf.length) throw new Error('empty response')
      await fs.promises.writeFile(dest, buf)
      downloaded.push(file)
    } catch (err) {
      errors.push(`${file}: ${(err as Error).message}`)
    }
  }

  return { ok: errors.length === 0, downloaded, errors }
}
