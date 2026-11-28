import { describe, expect, it } from 'vitest'
import { playIdFromArgs, recentGamesCategory } from '../electron/jump-list'
import type { Game } from '../src/types'

function game(id: string, lastPlayed?: number, exePath = `C:\\Games\\${id}.exe`): Game {
  return { id, name: id, exePath, ...(lastPlayed === undefined ? {} : { lastPlayed }) }
}

describe('playIdFromArgs', () => {
  it('reads a game id from a cold-start argument list', () => {
    expect(playIdFromArgs(['C:\\Game launcher.exe', '--play=hades-ii'])).toBe('hades-ii')
  })

  it('reads a game id alongside unrelated Chromium arguments', () => {
    expect(playIdFromArgs(['--play=hades-ii', '--original-process-start-time=123'])).toBe('hades-ii')
  })

  it('rejects an id that is not a safe game id', () => {
    expect(playIdFromArgs(['--play=../evil'])).toBeNull()
  })

  it('returns null when no play argument is present', () => {
    expect(playIdFromArgs(['--new-project'])).toBeNull()
    expect(playIdFromArgs([])).toBeNull()
  })
})

describe('recentGamesCategory', () => {
  it('orders played games with an existing exe and builds task items', () => {
    const games = [
      game('old', 100),
      game('new', 300),
      game('never'),
      game('gone', 200, 'D:\\gone.exe'),
    ]
    const exists = (p: string) => p !== 'D:\\gone.exe'
    const category = recentGamesCategory(games, exists)

    expect(category).toMatchObject({ type: 'custom', name: 'Recent games' })
    expect(category?.items?.map((item) => item.title)).toEqual(['new', 'old'])
    expect(category?.items?.[0]).toMatchObject({
      type: 'task',
      args: '--play=new',
      program: process.execPath,
      iconPath: 'C:\\Games\\new.exe',
      iconIndex: 0,
      description: 'Play new',
    })
  })

  it('caps the category at ten items', () => {
    expect(
      recentGamesCategory(
        Array.from({ length: 12 }, (_, i) => game(`g${i}`, i)),
        () => true,
      )?.items,
    ).toHaveLength(10)
  })

  it('returns null when no game qualifies', () => {
    expect(recentGamesCategory([game('never')], () => true)).toBeNull()
  })

  it('skips ids that cannot be safely placed in a task argument', () => {
    expect(recentGamesCategory([game('bad id', 1)], () => true)).toBeNull()
  })

  it('omits items Windows reports as removed by the user', () => {
    const category = recentGamesCategory([game('new', 2), game('old', 1)], () => true, ['new'])
    expect(category?.items?.map((item) => item.title)).toEqual(['old'])
  })

  it('truncates descriptions to Windows’ 260 character limit', () => {
    const long = { ...game('x', 1), name: 'A'.repeat(400) }
    expect(recentGamesCategory([long], () => true)?.items?.[0].description).toHaveLength(260)
  })
})
