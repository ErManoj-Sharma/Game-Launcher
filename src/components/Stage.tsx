// @path: src/components/Stage.tsx
import { motion } from 'framer-motion'
import { PlayButton } from './PlayButton'
import type { GameWithArt } from '../types'

interface StageProps {
  game: GameWithArt | null
  launching: boolean
  onPlay: (game: GameWithArt) => void
  onOptions: (game: GameWithArt) => void
  onEdit: (game: GameWithArt) => void
  onSetPoster: (game: GameWithArt) => void
  onClearPoster: (game: GameWithArt) => void
  onOpenLocation: (game: GameWithArt) => void
}

function lastPlayedLabel(ts?: number): string {
  if (!ts) return 'Not Played Yet'
  const day = 86_400_000
  const startOf = (d: number) => new Date(d).setHours(0, 0, 0, 0)
  const days = Math.round((startOf(Date.now()) - startOf(ts)) / day)
  if (days <= 0) return 'Last Played Today'
  if (days === 1) return 'Last Played Yesterday'
  return `Last Played ${days} Days Ago`
}

export function Stage({ game, launching, onPlay, onOptions, onEdit, onSetPoster, onClearPoster, onOpenLocation }: StageProps) {
  if (!game) return null

  return (
    <main className="pointer-events-none absolute top-[17vh] left-[var(--pad)] z-10 max-w-[44vw]">
      <motion.div
        key={game.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#10224a]/60 px-4 py-1.5 text-[clamp(13px,1vw,16px)] font-medium text-white/90 backdrop-blur-md">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5M12 7v5l3 2" />
          </svg>
          {lastPlayedLabel(game.lastPlayed)}
        </div>

        <h1 className="mt-[2vh] max-w-[38vw] text-[clamp(40px,4.9vw,96px)] leading-[1.02] font-extrabold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
          {game.name}
        </h1>

        {/* <p className="mt-[1.6vh] flex items-center gap-2.5 text-[clamp(13px,1.05vw,17px)] text-white/80">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="rgba(255,255,255,0.55)" aria-hidden="true">
            <path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          <span className="truncate">{game.exePath}</span>
        </p> */}

        <PlayButton
          disabled={launching}
          launching={launching}
          onPlay={() => onPlay(game)}
          onOptions={() => onOptions(game)}
          onEdit={() => onEdit(game)}
          onPoster={() => onSetPoster(game)}
          onClearPoster={() => onClearPoster(game)}
          onOpenLocation={() => onOpenLocation(game)}
          customPoster={!!game.customPoster}
        />
      </motion.div>
    </main>
  )
}