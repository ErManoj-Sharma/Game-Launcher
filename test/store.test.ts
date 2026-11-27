import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { loadGames, saveGames, slugify, makeId, addGame, removeGame, touchLastPlayed, updateGame, validateUpdateInput } from '../electron/store'
import type { Game } from '../src/types'
import {
  artUrls,
  fetchArt,
  missingArt,
  ART_KINDS,
  artFile,
  findCustomPoster,
  clearCustomPoster,
  isPosterPath,
  isValidGameId,
  replaceCustomPoster,
  clearArt,
} from '../electron/steam-art'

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

  it('updateGame changes only name, exe and steamAppId and preserves the id and history', () => {
    const file = tmpFile()
    const game = addGame(file, { name: 'Hades', exePath: 'C:\\old.exe', steamAppId: 1145360 })
    const id = game.id
    const withHistory: Game = { ...game, lastPlayed: 123, args: ['--x'], workingDir: 'C:\\g' }
    saveGames(file, [withHistory])
    const updated = updateGame(file, { id, name: 'Hades II', exePath: 'D:\\new.exe', steamAppId: 123 })
    expect(updated).toEqual({ id, name: 'Hades II', exePath: 'D:\\new.exe', steamAppId: 123, lastPlayed: 123, args: ['--x'], workingDir: 'C:\\g' })
    expect(loadGames(file)).toEqual([updated])
  })

  it('updateGame drops an invalid steamAppId and reports unknown ids', () => {
    const file = tmpFile()
    const game = addGame(file, { name: 'X', exePath: 'C:\\x.exe', steamAppId: 5 })
    expect(updateGame(file, { id: game.id, name: 'X', exePath: 'C:\\x.exe', steamAppId: undefined })).toEqual({ id: 'x', name: 'X', exePath: 'C:\\x.exe' })
    expect(updateGame(file, { id: 'nope', name: 'Y', exePath: 'C:\\y.exe' })).toBeNull()
  })

  it('validateUpdateInput accepts a real exe path', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-'))
    const exe = path.join(dir, 'game.exe')
    fs.writeFileSync(exe, 'x')
    expect(validateUpdateInput({ id: 'game', name: 'Game', exePath: exe })).toBeNull()
  })

  it('validateUpdateInput rejects a blank name and a missing exe', () => {
    expect(validateUpdateInput({ id: 'game', name: '  ', exePath: 'C:\\real.exe' })).toBe('Give the game a name.')
    expect(validateUpdateInput({ id: 'game', name: 'Game', exePath: '' })).toBe('That .exe could not be found.')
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

  it('clearArt removes cached art for one game and ignores missing files', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clear-art-'))
    for (const kind of ART_KINDS) fs.writeFileSync(path.join(dir, artFile('rdr', kind)), 'x')
    fs.writeFileSync(path.join(dir, artFile('other', 'poster')), 'keep')
    expect(clearArt(dir, 'rdr')).toBe(true)
    expect(missingArt(dir, 'rdr')).toEqual(ART_KINDS)
    expect(fs.existsSync(path.join(dir, artFile('other', 'poster')))).toBe(true)
    expect(clearArt(dir, 'rdr')).toBe(true)
  })

  it('findCustomPoster returns the custom file when present and null otherwise', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-'))
    expect(findCustomPoster(dir, 'red-dead-redemption')).toBeNull()
    const file = path.join(dir, 'red-dead-redemption-custom.png')
    fs.writeFileSync(file, 'x')
    expect(findCustomPoster(dir, 'red-dead-redemption')).toBe(file)
  })

  it('clearCustomPoster removes every extension variant and reports success', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-'))
    for (const ext of ['png', 'jpg']) fs.writeFileSync(path.join(dir, `rdr-custom.${ext}`), 'x')
    expect(clearCustomPoster(dir, 'rdr')).toBe(true)
    expect(findCustomPoster(dir, 'rdr')).toBeNull()
    expect(clearCustomPoster(dir, 'rdr')).toBe(true)
  })

  it('clearCustomPoster reports failure when a file is locked', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-'))
    vi.spyOn(fs, 'unlinkSync').mockImplementationOnce(() => {
      const err = new Error('locked') as NodeJS.ErrnoException
      err.code = 'EACCES'
      throw err
    })
    try {
      expect(clearCustomPoster(dir, 'rdr')).toBe(false)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('isPosterPath accepts uppercase image extensions and rejects others', () => {
    expect(isPosterPath('poster.PNG')).toBe(true)
    expect(isPosterPath('C:\\art\\poster.webp')).toBe(true)
    expect(isPosterPath('poster.exe')).toBe(false)
  })

  it('isValidGameId accepts slugs and rejects path-like ids', () => {
    expect(isValidGameId('red-dead-redemption')).toBe(true)
    expect(isValidGameId('..\\..\\Desktop\\victim')).toBe(false)
    expect(isValidGameId('a/b')).toBe(false)
  })

  it('replaceCustomPoster refuses to publish a new poster when the old one is locked', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-'))
    const source = path.join(dir, 'new.webp')
    fs.writeFileSync(source, 'new')
    fs.writeFileSync(path.join(dir, 'rdr-custom.png'), 'old')
    const unlink = fs.unlinkSync
    vi.spyOn(fs, 'unlinkSync').mockImplementation((p: Parameters<typeof fs.unlinkSync>[0]) => {
      if (String(p).endsWith('rdr-custom.png')) {
        const err = new Error('locked') as NodeJS.ErrnoException
        err.code = 'EACCES'
        throw err
      }
      return unlink(p)
    })
    try {
      const result = replaceCustomPoster(dir, 'rdr', source)
      expect(result.ok).toBe(false)
      expect(findCustomPoster(dir, 'rdr')).toBe(path.join(dir, 'rdr-custom.png'))
      expect(fs.existsSync(path.join(dir, 'rdr-custom.webp'))).toBe(false)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('replaceCustomPoster installs a new poster when no file is locked', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-'))
    const source = path.join(dir, 'new.webp')
    fs.writeFileSync(source, 'new')
    expect(replaceCustomPoster(dir, 'rdr', source)).toEqual({ ok: true })
    expect(findCustomPoster(dir, 'rdr')).toBe(path.join(dir, 'rdr-custom.webp'))
  })
})
