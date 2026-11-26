import { PlayButton } from './PlayButton'
import type { GameWithArt } from '../types'

interface EmptyStateProps {
  onAdd: () => void
}

export function EmptyState({ onAdd }: EmptyStateProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-10 flex flex-col items-center justify-center gap-6">
      <p className="text-sm font-medium tracking-[0.28em] text-white/50 uppercase">No games yet</p>
      <button
        type="button"
        onClick={onAdd}
        className="rounded-full border border-white/25 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white/50"
      >
        Add your first game
      </button>
      <p className="px-8 text-center text-xs text-white/35">Pick the game's .exe — cover art is fetched from Steam by App ID.</p>
    </div>
  )
}
