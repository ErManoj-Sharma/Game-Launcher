// @path: src/components/Background.tsx
import { motion, AnimatePresence } from 'framer-motion'
import type { GameWithArt } from '../types'

export function Background({ game }: { game: GameWithArt | null }) {
  const bg = game ? game.art.hero ?? game.art.poster ?? null : null
  const posterOnly = !!game && !game.art.hero && !!game.art.poster

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#050b1c]" aria-hidden>
      <AnimatePresence initial={false}>
        {bg && game && (
          <motion.div
            key={game.id}
            className="absolute inset-0 bg-cover"
            style={{
              backgroundImage: `url("${bg}")`,
              backgroundPosition: posterOnly ? 'center' : '65% center',
              ...(posterOnly ? { filter: 'blur(22px) saturate(1.2)', scale: 1.2 } : { scale: 1.03 }),
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      {/* left-to-right shade keeps the title readable on any artwork */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#040a1c]/90 via-[#040a1c]/45 to-transparent" />
      {/* bottom shade for the tile row + key hints */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
    </div>
  )
}