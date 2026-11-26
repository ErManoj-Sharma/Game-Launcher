// @path: src/components/GameRow.tsx
import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import type { GameWithArt } from '../types'

/** One fixed size for every tile (including "Add game") */
const TILE = 'w-[clamp(200px,19vw,340px)] aspect-video'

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

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

function Tile({ game, focused, onHover, onSelect, onPlay }: TileProps) {
  const ref = useRef<HTMLDivElement>(null)
  const art = game.art.hero ?? game.art.poster ?? null

  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [focused])

  return (
    <div
      ref={ref}
      className={`flex shrink-0 flex-col items-center gap-3.5 ${TILE.split(' ')[0]}`}
      onMouseEnter={() => onHover(game)}
      onDoubleClick={() => onPlay(game)}
    >
      <motion.div
        animate={{
          scale: focused ? 1.12 : 1,
          opacity: focused ? 1 : 0.7,
          boxShadow: focused
            ? '0 0 0 3px #9fd0ff, 0 0 38px rgba(59,155,255,0.75), 0 18px 40px rgba(0,0,0,0.55)'
            : '0 0 0 0px rgba(0,0,0,0), 0 0 0 rgba(0,0,0,0), 0 10px 24px rgba(0,0,0,0.4)',
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className={`relative ${TILE} cursor-pointer overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1c2a4d,#0b1226)]`}
        onClick={() => onSelect(game)}
        role="button"
        tabIndex={-1}
        aria-label={game.name}
        aria-pressed={focused}
      >
        {art && <img src={art} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />}
        {game.art.logo ? (
          <img
            src={game.art.logo}
            alt=""
            draggable={false}
            className="absolute inset-0 m-auto max-h-[55%] max-w-[78%] object-contain drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]"
          />
        ) : (
          !art && (
            <div className="flex h-full w-full items-center justify-center text-4xl font-bold text-white/70">
              {initials(game.name)}
            </div>
          )
        )}
      </motion.div>

      <button
        type="button"
        onClick={() => onSelect(game)}
        className={`max-w-full truncate text-[clamp(13px,1vw,17px)] transition-colors ${focused ? 'mt-1.5 font-bold text-white' : 'font-medium text-white/75 hover:text-white'
          }`}
      >
        {game.name}
      </button>
    </div>
  )
}

export function GameRow({ games, index, onHover, onSelect, onPlay, onAdd }: GameRowProps) {
  return (
    <div className="pointer-events-none absolute right-0 bottom-[11vh] left-[calc(var(--pad)-14px)] z-20">
      <div className="no-scrollbar pointer-events-auto flex items-start gap-[clamp(20px,2vw,36px)] overflow-x-auto px-3.5 pt-6 pb-3">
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

        <button
          type="button"
          onClick={onAdd}
          aria-label="Add game"
          className={`flex ${TILE} shrink-0 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/40 bg-[#0d1a3a]/50 text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-[#13244d]/60`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1b3470]/70 text-3xl leading-none">+</span>
          <span className="text-[clamp(13px,1vw,17px)] font-semibold">Add Game</span>
        </button>
      </div>
    </div>
  )
}