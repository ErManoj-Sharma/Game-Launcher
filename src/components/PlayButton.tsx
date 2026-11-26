// @path: src/components/PlayButton.tsx
import { motion } from 'framer-motion'

interface PlayButtonProps {
  disabled: boolean
  launching: boolean
  onPlay: () => void
  onOptions: () => void
}

export function PlayButton({ disabled, launching, onPlay, onOptions }: PlayButtonProps) {
  return (
    <div className="pointer-events-auto mt-[clamp(20px,3vh,36px)] flex items-center gap-4">
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={onPlay}
        disabled={disabled}
        className="inline-flex h-[clamp(48px,6vh,60px)] min-w-[clamp(170px,16vw,260px)] cursor-pointer items-center justify-center gap-3 rounded-full border border-sky-300/60 bg-gradient-to-b from-[#3fa0ff] to-[#1556e6] px-10 text-[clamp(17px,1.4vw,24px)] font-semibold text-white shadow-[0_0_34px_rgba(59,155,255,0.55)] transition hover:brightness-110 disabled:cursor-default disabled:opacity-75"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <path d="M6 3.5v17l14-8.5z" />
        </svg>
        <span>{launching ? 'Launching…' : 'Play'}</span>
      </motion.button>

      <button
        type="button"
        aria-label="Game options"
        onClick={onOptions}
        className="flex h-[clamp(48px,6vh,60px)] w-[clamp(48px,6vh,60px)] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
    </div>
  )
}