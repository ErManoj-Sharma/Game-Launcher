// @path: src/components/PlayButton.tsx
import { motion } from 'framer-motion'
import type { GameWithArt } from '../types'

interface PlayButtonProps {
  disabled: boolean
  launching: boolean
  onPlay: () => void
}

export function PlayButton({ disabled, launching, onPlay }: PlayButtonProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onPlay}
      disabled={disabled}
      className="mt-6 inline-flex cursor-pointer items-center gap-3 rounded-full border border-white/40 bg-white px-9 py-3 text-sm font-semibold tracking-[0.18em] text-black uppercase transition-colors hover:bg-white/90 disabled:cursor-default disabled:opacity-70"
    >
      <span className="text-base leading-none" aria-hidden="true">
        ▶
      </span>
      <span>{launching ? 'Launching…' : 'Play'}</span>
    </motion.button>
  )
}
