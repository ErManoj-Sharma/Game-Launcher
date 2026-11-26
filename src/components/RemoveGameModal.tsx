import { motion } from 'framer-motion'
import type { GameWithArt } from '../types'

interface RemoveGameModalProps {
  open: boolean
  game: GameWithArt | null
  onClose: () => void
  onRemoved: (id: string) => void
}

export function RemoveGameModal({ open, game, onClose, onRemoved }: RemoveGameModalProps) {
  if (!open || !game) return null

  const confirm = async () => {
    onClose()
    const ok = await window.api.removeGame(game.id)
    if (ok) onRemoved(game.id)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md"
    >
      <div className="w-[92vw] max-w-md rounded-2xl border border-white/10 bg-[#14161c] p-7">
        <h2 className="text-lg font-semibold tracking-wide">Remove game?</h2>
        <p className="mt-4 text-sm text-white/60">“{game.name}” will be removed from the launcher. The game files stay on disk.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="rounded-full border border-white/20 px-5 py-2.5 text-sm text-white" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="rounded-full bg-red-500 px-5 py-2.5 text-sm font-semibold text-white" onClick={() => void confirm()}>
            Remove
          </button>
        </div>
      </div>
    </motion.div>
  )
}
