import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { loadGames, saveGames, slugify, makeId, addGame, removeGame, touchLastPlayed } from '../electron/store'
import { artUrls, fetchArt, missingArt, ART_KINDS, artFile } from '../electron/steam-art'

function tmpFile() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'store-')), 'data', 'games.json')
}

describe('store', () => {
  it('loads an empty library when the file is missing', () => {
    expect(loadGames(tmpFile())).toEqual([])
  })

  it('loads an empty library when the file is corrupt, without throwing', () => {
    const file = tmpFile()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, '{not json')
    expect(loadGames(file)).toEqual([])
  })

  it('save then load round-trips and leaves no temp file', () => {
    const file = tmpFile()
    const games = [{ id: 'a', name: 'A', exePath: 'C:\\a.exe' }]
    saveGames(file, games)
    expect(loadGames(file)).toEqual(games)
    expect(fs.existsSync(`${file}.tmp`)).toBe(false)
  })

  it('slugify strips accents and punctuation', () => {
    expect(slugify('God of War Ragnarök')).toBe('god-of-war-ragnarok')
    expect(slugify('  !!  ')).toBe('game')
  })

  it('makeId suffixes collisions', () => {
    expect(makeId('Hades', [])).toBe('hades')
    expect(makeId('Hades', ['hades'])).toBe('hades-2')
    expect(makeId('Hades', ['hades', 'hades-2'])).toBe('hades-3')
  })

  it('addGame appends and persists, keeping a valid steamAppId', () => {
    const file = tmpFile()
    const game = addGame(file, { name: 'Tekken 7', exePath: 'E:\\t.exe', steamAppId: 389730 })
    expect(game).toEqual({
      id: 'tekken-7',
      name: 'Tekken 7',
      exePath: 'E:\\t.exe',
      steamAppId: 389730,
    })
    expect(loadGames(file)).toHaveLength(1)
  })

  it('addGame drops a non-numeric steamAppId', () => {
    const file = tmpFile()
    const game = addGame(file, { name: 'X', exePath: 'C:\\x.exe', steamAppId: undefined })
    expect('steamAppId' in game).toBe(false)
  })

  it('removeGame deletes by id and reports unknown ids', () => {
    const file = tmpFile()
    addGame(file, { name: 'One', exePath: 'C:\\1.exe' })
    addGame(file, { name: 'Two', exePath: 'C:\\2.exe' })
    expect(removeGame(file, 'one')).toBe(true)
    expect(loadGames(file).map((g) => g.id)).toEqual(['two'])
    expect(removeGame(file, 'nope')).toBe(false)
  })

  it('touchLastPlayed updates only the targeted game', () => {
    const file = tmpFile()
    const a = addGame(file, { name: 'One', exePath: 'C:\\1.exe' })
    const b = addGame(file, { name: 'Two', exePath: 'C:\\2.exe' })
    const before = Date.now()
    touchLastPlayed(file, b.id)
    const games = loadGames(file)
    expect(games[0].lastPlayed).toBeUndefined()
    expect(games[1].lastPlayed).toBeGreaterThanOrEqual(before)
  })
})

describe('steam-art', () => {
  it('artUrls maps each kind to its Steam CDN file', () => {
    expect(artUrls(2668510).poster).toBe('https://cdn.cloudflare.steamstatic.com/steam/apps/2668510/library_600x900.jpg')
    expect(artUrls(2668510).logo).toBe('https://cdn.cloudflare.steamstatic.com/steam/apps/2668510/logo.png')
    expect(artUrls(2668510).hero).toBe('https://cdn.cloudflare.steamstatic.com/steam/apps/2668510/library_hero.jpg')
  })

  it('artFile is flat per game id', () => {
    expect(artFile('rdr', 'poster')).toBe('rdr-poster.jpg')
    expect(artFile('rdr', 'logo')).toBe('rdr-logo.png')
    expect(artFile('rdr', 'hero')).toBe('rdr-hero.jpg')
  })

  it('fetchArt writes all three files and skips them next time', async () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'art-')), 'assets')
    const calls: string[] = []
    const fetchImpl = async (url: string) => {
      calls.push(url)
      return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }
    }
    const first = await fetchArt(1, dir, 'rdr', { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(first.ok).toBe(true)
    expect(first.downloaded.sort()).toEqual(ART_KINDS.map((k) => artFile('rdr', k)).sort())
    expect(missingArt(dir, 'rdr')).toEqual([])

    const second = await fetchArt(1, dir, 'rdr', { fetchImpl: fetchImpl as unknown as typeof fetch })
    expect(second.downloaded).toEqual([])
    expect(calls.length).toBe(3)
  })

  it('fetchArt reports failures without throwing', async () => {
    const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'art-')), 'assets')
    const failing = async () => {
      throw new Error('offline')
    }
    const result = await fetchArt(1, dir, 'rdr', { fetchImpl: failing })
    expect(result.ok).toBe(false)
    expect(result.errors).toHaveLength(3)
    expect(missingArt(dir, 'rdr')).toEqual(ART_KINDS)
  })
})
