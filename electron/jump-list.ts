import type { JumpListCategory, JumpListItem } from 'electron'
import type { Game } from '../src/types'
import { isValidGameId } from './steam-art'

const PLAY_PREFIX = '--play='
const MAX_ITEMS = 10
const MAX_DESCRIPTION = 260

export function playIdFromArgs(argv: string[]): string | null {
  const arg = argv.find((value) => value.startsWith(PLAY_PREFIX))
  if (!arg) return null
  const id = arg.slice(PLAY_PREFIX.length)
  return isValidGameId(id) ? id : null
}

export function recentGamesCategory(
  games: Game[],
  exists: (path: string) => boolean,
  removedIds: string[] = [],
): JumpListCategory | null {
  const removed = new Set(removedIds)
  const items: JumpListItem[] = games
    .filter(
      (game) =>
        isValidGameId(game.id) &&
        !removed.has(game.id) &&
        typeof game.lastPlayed === 'number' &&
        exists(game.exePath),
    )
    .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
    .slice(0, MAX_ITEMS)
    .map((game) => ({
      type: 'task',
      title: game.name,
      program: process.execPath,
      args: `${PLAY_PREFIX}${game.id}`,
      iconPath: game.exePath,
      iconIndex: 0,
      description: `Play ${game.name}`.slice(0, MAX_DESCRIPTION),
    }))

  return items.length ? { type: 'custom', name: 'Recent games', items } : null
}
