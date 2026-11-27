// @path: src/App.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { Background } from './components/Background'
import { AddGameModal } from './components/AddGameModal'
import { EmptyState } from './components/EmptyState'
import { GameRow } from './components/GameRow'
import { KeyHints } from './components/KeyHints'
import { RemoveGameModal } from './components/RemoveGameModal'
import { Stage } from './components/Stage'
import { TopBar } from './components/TopBar'
import { useGames } from './hooks/useGames'
import { useKeyboardNav } from './hooks/useKeyboardNav'
import type { GameWithArt } from './types'
import { initialUpdateState, updateToast } from './update-state'
import type { UpdateState } from './update-state'

export default function App() {
  const { games, reload } = useGames()
  const [index, setIndex] = useState(0)
  const [launching, setLaunching] = useState(false)
  const [modal, setModal] = useState<'add' | 'edit' | 'remove' | null>(null)
  const [editingGame, setEditingGame] = useState<GameWithArt | null>(null)
  const [removingGame, setRemovingGame] = useState<GameWithArt | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [update, setUpdate] = useState<UpdateState>(initialUpdateState)
  const [launcherMenuOpen, setLauncherMenuOpen] = useState(false)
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
    void window.api.getUpdateState().then(setUpdate)
    window.api.onUpdateState(setUpdate)
  }, [])

  const checkUpdate = async () => {
    const next = await window.api.checkForUpdates()
    setUpdate(next)
    const message = updateToast(next)
    if (message) setToast(message)
  }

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

  const askRemove = (g: GameWithArt) => {
    setRemovingGame(g)
    setModal('remove')
  }

  const askEdit = (g: GameWithArt) => {
    setEditingGame(g)
    setModal('edit')
  }

  const setPoster = async (g: GameWithArt) => {
    const picked = await window.api.pickPoster()
    if (!picked) return
    const res = await window.api.setPoster(g.id, picked)
    if (!res.ok) setToast(res.error ?? 'Could not set the poster.')
  }

  const clearPoster = async (g: GameWithArt) => {
    const ok = await window.api.clearPoster(g.id)
    if (!ok) setToast('Could not restore default art.')
  }

  const openLocation = async (g: GameWithArt) => {
    const res = await window.api.openGameLocation(g.id)
    if (!res.ok) setToast(res.error ?? 'Could not open the game location.')
  }

  useKeyboardNav({
    enabled: modal === null && !launcherMenuOpen,
    count: games.length,
    index,
    onMove: move,
    onPlay: (i) => {
      const g = games[i]
      if (g) void play(g)
    },
    onAdd: () => setModal('add'),
    onRemove: (i: number) => {
      const g = games[i]
      if (g) askRemove(g)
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

  const focusGame = (g: GameWithArt) => setIndex(games.findIndex((x) => x.id === g.id))

  return (
    <div className="relative h-full w-full overflow-hidden bg-black text-white select-none" onWheel={onWheel}>
      <Background game={game} />

      <TopBar
        onQuit={() => void window.api.quit()}
        menuOpen={launcherMenuOpen}
        onMenuOpenChange={setLauncherMenuOpen}
        update={update}
        onCheckUpdate={() => void checkUpdate()}
        onInstallUpdate={() => void window.api.installUpdate()}
      />

      <Stage
        game={game}
        launching={launching}
        onPlay={(g) => void play(g)}
        onOptions={askRemove}
        onEdit={askEdit}
        onSetPoster={(g) => void setPoster(g)}
        onClearPoster={(g) => void clearPoster(g)}
        onOpenLocation={(g) => void openLocation(g)}
      />

      {games.length === 0 ? (
        <EmptyState onAdd={() => setModal('add')} />
      ) : (
        <GameRow
          games={games}
          index={index}
          onHover={focusGame}
          onSelect={focusGame}
          onPlay={(g) => void play(g)}
          onAdd={() => setModal('add')}
        />
      )}

      {games.length > 0 && <KeyHints />}

      {toast && (
        <div className="pointer-events-none absolute top-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#0d1a3a]/95 px-6 py-3 text-sm text-white backdrop-blur-md">
          {toast}
        </div>
      )}

      <AddGameModal
        key={modal === 'edit' ? editingGame?.id ?? 'edit' : 'add'}
        open={modal === 'add' || modal === 'edit'}
        game={modal === 'edit' ? editingGame : undefined}
        onClose={() => setModal(null)}
        onSaved={async () => {
          await reload()
          setModal(null)
        }}
      />
      <RemoveGameModal
        open={modal === 'remove'}
        game={removingGame}
        onClose={() => setModal(null)}
        onRemoved={async () => {
          await reload()
        }}
      />
    </div>
  )
}