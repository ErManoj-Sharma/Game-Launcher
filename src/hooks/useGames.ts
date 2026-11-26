import { useCallback, useEffect, useState } from 'react'
import type { GameWithArt } from '../types'

export interface UseGamesResult {
  games: GameWithArt[]
  loading: boolean
  reload: () => Promise<void>
}

export function useGames(): UseGamesResult {
  const [games, setGames] = useState<GameWithArt[]>([])
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    const list = await window.api.getGames()
    setGames(list)
    setLoading(false)
  }, [])

  useEffect(() => {
    void reload()
    window.api.onGamesChanged(reload)
    return () => window.api.onGamesChanged(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload])

  return { games, loading, reload }
}
