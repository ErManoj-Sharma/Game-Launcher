// @path: src/components/Stage.tsx
import { PlayButton } from './PlayButton'
import type { GameWithArt } from '../types'

interface StageProps {
  game: GameWithArt | null
  launching: boolean
  onPlay: (game: GameWithArt) => void
}

export function Stage({ game, launching, onPlay }: StageProps) {
  if (!game) return null

  return (
    <main className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pb-48">
      <div className="flex w-full max-w-4xl flex-col items-center">
        {game.art.logo ? (
          <img
            src={game.art.logo}
            alt={game.name}
            draggable={false}
            className="max-h-[150px] max-w-[520px] cursor-pointer object-contain drop-shadow-2xl"
            onClick={() => onPlay(game)}
          />
        ) : (
          <h1 className="max-w-full text-center text-5xl font-semibold tracking-tight text-white drop-shadow-2xl">{game.name}</h1>
        )}
        <p className="mt-4 min-h-5 text-center text-xs font-semibold tracking-[0.35em] text-white/60 uppercase">
          {game.art.logo ? game.name : ''}
        </p>
        <PlayButton disabled={launching} launching={launching} onPlay={() => onPlay(game)} />
      </div>
    </main>
  )
}
