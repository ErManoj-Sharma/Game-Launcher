// @path: src/components/GameRow.tsx
import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import type { GameWithArt } from '../types'

interface TileProps {
  game: GameWithArt
  focused: boolean
  onHover: (game: GameWithArt) => void
  onSelect: (game: GameWithArt) => void
  onPlay: (game: GameWithArt) => void
}

interface GameRowProps {
  games: GameWithArt[]
  index: number
  onHover: (game: GameWithArt) => void
  onSelect: (game: GameWithArt) => void
  onPlay: (game: GameWithArt) => void
  onAdd: () => void
}

function Tile({ game, focused, onHover, onSelect, onPlay }: TileProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [focused])

  return (
    <div
      ref={ref}
      className="flex shrink-0 flex-col items-center gap-2.5"
      style={{ opacity: focused ? 1 : 0.55 }}
      onMouseEnter={() => onHover(game)}
      onDoubleClick={() => onPlay(game)}
    >
      <motion.div
        animate={{ scale: focused ? 1.15 : 1, opacity: focused ? 1 : 0.55 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="h-[96px] w-[96px] cursor-pointer overflow-hidden rounded-lg"
        style={{
          boxShadow: focused ? '0 0 0 3px #fff, 0 18px 40px rgba(0,0,0,0.6)' : 'none',
        }}
        onClick={() => onSelect(game)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onPlay(game)
        }}
        tabIndex={-1}
        role="button"
        aria-label={game.name}
        aria-pressed={focused}
      >
        {game.art.poster ? (
          <img src={game.art.poster} alt="" draggable={false} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#2b2f3a,#10131a)] text-3xl font-bold text-white/70">
            {game.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0] ?? '')
              .join('')
              .toUpperCase()}
          </div>
        )}
      </motion.div>
      <button
        type="button"
        onClick={() => onSelect(game)}
        className="max-w-[120px] truncate text-[11px] font-medium tracking-wider text-white/50 uppercase transition-colors hover:text-white/90"
      >
        {game.name}
      </button>
    </div>
  )
}

export function GameRow({ games, index, onHover, onSelect, onPlay, onAdd }: GameRowProps) {
  const addRef = useRef<HTMLDivElement>(null)
  const last = games.length

  useEffect(() => {
    if (index === last) addRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [index, last])

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-10 z-20 flex items-end justify-center px-8">
      <div className="no-scrollbar pointer-events-auto flex shrink-0 items-end gap-6 overflow-x-auto">
        {games.map((game, i) => (
          <Tile
            key={game.id}
            game={game}
            focused={i === index}
            onHover={onHover}
            onSelect={onSelect}
            onPlay={onPlay}
          />
        ))}
        <div ref={index === last ? addRef : undefined} className="flex shrink-0 flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add game"
            className="flex h-[96px] w-[96px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/25 bg-transparent/60 text-white/50 transition-colors hover:border-white/40 hover:text-white/80"
          >
            <span className="text-2xl leading-none">+</span>
            <span className="text-[10px] font-medium tracking-wider text-white/50 uppercase">Add</span>
          </button>
          <span className="max-w-[120px] truncate text-[11px] font-medium tracking-wider text-white/50 uppercase">
            Add game
          </span>
        </div>
      </div>
    </div>
  )
}
