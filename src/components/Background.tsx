// @path: src/components/Background.tsx
import { motion, AnimatePresence } from 'framer-motion'
import type { GameWithArt } from '../types'

export function Background({ game }: { game: GameWithArt | null }) {
  const bg = game ? game.art.hero ?? game.art.poster ?? null : null
  const posterOnly = !!game && !game.art.hero && !!game.art.poster

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <AnimatePresence initial={false}>
        {bg && game && (
          <motion.div
            key={game.id}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url("${bg}")`,
              ...(posterOnly ? { filter: 'blur(22px) saturate(1.2)', scale: 1.2 } : { scale: 1.05 }),
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0)_40%,rgba(0,0,0,0.7)_100%)]" />
    </div>
  )
}
