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

export type GameWithArt = Game & { art: Partial<Record<ArtKind, string>> }

export interface AddGameInput {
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
  removeGame(id: string): Promise<boolean>
  playGame(id: string): Promise<PlayResult>
  pickExe(): Promise<string | null>
  findSteamId(name: string): Promise<void>
  getIcon(exePath: string): Promise<string | null>
  toggleFullscreen(): Promise<void>
  quit(): Promise<void>
  onGamesChanged(cb: () => void): void
  onLaunchError(cb: (message: string) => void): void
}
