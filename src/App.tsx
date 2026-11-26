// @path: src/App.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Background } from './components/Background'
import { AddGameModal } from './components/AddGameModal'
import { EmptyState } from './components/EmptyState'
import { GameRow } from './components/GameRow'
import { RemoveGameModal } from './components/RemoveGameModal'
import { Stage } from './components/Stage'
import { TopBar } from './components/TopBar'
import { useGames } from './hooks/useGames'
import { useKeyboardNav } from './hooks/useKeyboardNav'
import type { AddGameInput, GameWithArt } from './types'

export default function App() {
  const { games, reload } = useGames()
  const [index, setIndex] = useState(0)
  const [launching, setLaunching] = useState(false)
  const [modal, setModal] = useState<'add' | 'remove' | null>(null)
  const [removingGame, setRemovingGame] = useState<GameWithArt | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [hintVisible, setHintVisible] = useState(true)
  const wheelAt = useRef(0)

  const game = games.length > 0 ? games[Math.min(index, games.length - 1)] ?? null : null

  useEffect(() => {
    const onFocus = () => setLaunching(false)
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!hintVisible) return
    const t = window.setTimeout(() => setHintVisible(false), 9000)
    return () => window.clearTimeout(t)
  }, [hintVisible])

  const play = useCallback(
    async (target?: GameWithArt) => {
      const g = target ?? game
      if (!g || launching) return
      setLaunching(true)
      const res = await window.api.playGame(g.id)
      if (!res.ok) {
        setLaunching(false)
        setToast(res.error ?? 'Could not start the game.')
      }
    },
    [game, launching]
  )

  const move = useCallback(
    (next: number) => {
      const last = games.length - 1
      if (last < 0) return
      setIndex(Math.max(0, Math.min(next, last)))
    },
    [games.length]
  )

  useKeyboardNav({
    enabled: modal === null,
    count: games.length,
    index,
    onMove: move,
    onPlay: (i) => {
      const g = games[i]
      if (g) void play(g)
    },
    onAdd: () => setModal('add'),
    onRemove: (index: number) => {
      const g = games[index]
      if (g) {
        setRemovingGame(g)
        setModal('remove')
      }
    },
    onQuit: () => void window.api.quit(),
  })

  const onWheel = (e: React.WheelEvent) => {
    const now = Date.now()
    if (now - wheelAt.current < 150) return
    wheelAt.current = now
    if (e.deltaY > 40) move(index + 1)
    else if (e.deltaY < -40) move(index - 1)
  }

  const onHover = (g: GameWithArt) => setIndex(games.findIndex((x) => x.id === g.id))

  const onSelect = (g: GameWithArt) => setIndex(games.findIndex((x) => x.id === g.id))

  const addSaved = async (_id: string) => {
    await reload()
    setModal(null)
  }

  const removeRemoved = async (id: string) => {
    await reload()
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-black text-white select-none"
      onWheel={onWheel}
    >
      <Background game={game} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
      <TopBar />

      <Stage game={game} launching={launching} onPlay={(g) => void play(g)} />

      {games.length === 0 ? (
        <EmptyState onAdd={() => setModal('add')} />
      ) : (
        <GameRow
          games={games}
          index={index}
          onHover={onHover}
          onSelect={(g) => onSelect(g)}
          onPlay={(g) => void play(g)}
          onAdd={() => setModal('add')}
        />
      )}

      {hintVisible && games.length > 0 && (
        <p className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2 text-[10px] font-medium tracking-[0.22em] text-white/40 uppercase">
          ← → select · Enter play · A add · Esc quit
        </p>
      )}

      {toast && (
        <div className="pointer-events-none absolute bottom-40 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#14161c]/95 px-6 py-3 text-sm text-white backdrop-blur-md">
          {toast}
        </div>
      )}

      <AddGameModal open={modal === 'add'} onClose={() => setModal(null)} onSaved={addSaved} />
      <RemoveGameModal open={modal === 'remove'} game={removingGame} onClose={() => setModal(null)} onRemoved={removeRemoved} />

      <button
        type="button"
        onClick={() => void window.api.quit()}
        className="absolute top-4 right-4 z-30 rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-[10px] tracking-[0.2em] text-white/50 uppercase"
      >
        Quit
      </button>
    </div>
  )
}
