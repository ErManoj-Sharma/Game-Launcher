import fs from 'node:fs'
import path from 'node:path'
import type { AddGameInput, Game, UpdateGameInput } from '../src/types'

function isGame(value: unknown): value is Game {
  const g = value as Partial<Game> | null
  return (
    !!g &&
    typeof g.id === 'string' &&
    typeof g.name === 'string' &&
    typeof g.exePath === 'string'
  )
}

export function loadGames(file: string): Game[] {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    const list = Array.isArray(data) ? data : data?.games
    return Array.isArray(list) ? list.filter(isGame) : []
  } catch {
    // Missing or corrupt: start empty and leave the file alone until the user saves.
    return []
  }
}

export function saveGames(file: string, games: Game[]): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, JSON.stringify({ games }, null, 2))
  fs.renameSync(tmp, file)
}

export function slugify(name: string): string {
  const slug = String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'game'
}

export function makeId(name: string, taken: string[]): string {
  const base = slugify(name)
  if (!taken.includes(base)) return base
  let n = 2
  while (taken.includes(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}

export function addGame(file: string, input: AddGameInput): Game {
  const games = loadGames(file)
  const game: Game = {
    id: makeId(input.name, games.map((g) => g.id)),
    name: String(input.name).trim(),
    exePath: input.exePath,
  }
  const appId = Number(input.steamAppId)
  if (Number.isInteger(appId) && appId > 0) game.steamAppId = appId
  games.push(game)
  saveGames(file, games)
  return game
}

export function validateUpdateInput(input: UpdateGameInput): string | null {
  if (typeof input?.name !== 'string' || !input.name.trim()) return 'Give the game a name.'
  if (typeof input?.exePath !== 'string' || !input.exePath || !fs.existsSync(input.exePath)) {
    return 'That .exe could not be found.'
  }
  return null
}

export function updateGame(file: string, input: UpdateGameInput): Game | null {
  const games = loadGames(file)
  const game = games.find((g) => g.id === input.id)
  if (!game) return null
  game.name = String(input.name).trim()
  game.exePath = input.exePath
  const appId = Number(input.steamAppId)
  if (Number.isInteger(appId) && appId > 0) game.steamAppId = appId
  else delete game.steamAppId
  saveGames(file, games)
  return { ...game }
}

export function removeGame(file: string, id: string): boolean {
  const games = loadGames(file)
  const next = games.filter((g) => g.id !== id)
  if (next.length === games.length) return false
  saveGames(file, next)
  return true
}

export function touchLastPlayed(file: string, id: string): void {
  const games = loadGames(file)
  const game = games.find((g) => g.id === id)
  if (!game) return
  game.lastPlayed = Date.now()
  saveGames(file, games)
}
