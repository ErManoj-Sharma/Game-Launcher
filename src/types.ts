import type { UpdateState } from './update-state'

export type ArtKind = 'poster' | 'logo' | 'hero'

export interface Game {
  id: string
  name: string
  exePath: string
  args?: string[]
  workingDir?: string
  steamAppId?: number
  lastPlayed?: number
}

export type GameWithArt = Game & { art: Partial<Record<ArtKind, string>>; customPoster?: boolean }

export interface AddGameInput {
  name: string
  exePath: string
  steamAppId?: number
  posterPath?: string
}

export interface UpdateGameInput {
  id: string
  name: string
  exePath: string
  steamAppId?: number
}

export interface PlayResult {
  ok: boolean
  error?: string
}

export interface AddResult {
  ok: boolean
  game?: GameWithArt
  error?: string
}

export interface Api {
  getGames(): Promise<GameWithArt[]>
  addGame(input: AddGameInput): Promise<AddResult>
  updateGame(input: UpdateGameInput): Promise<AddResult>
  removeGame(id: string): Promise<boolean>
  playGame(id: string): Promise<PlayResult>
  pickExe(): Promise<string | null>
  pickPoster(): Promise<string | null>
  setPoster(id: string, path: string): Promise<{ ok: boolean; error?: string }>
  clearPoster(id: string): Promise<boolean>
  openGameLocation(id: string): Promise<PlayResult>
  findSteamId(name: string): Promise<void>
  getIcon(exePath: string): Promise<string | null>
  toggleFullscreen(): Promise<void>
  quit(): Promise<void>
  getUpdateState(): Promise<UpdateState>
  checkForUpdates(): Promise<UpdateState>
  installUpdate(): Promise<void>
  onUpdateState(cb: (state: UpdateState) => void): void
  onGamesChanged(cb: () => void): void
  onLaunchError(cb: (message: string) => void): void
}
