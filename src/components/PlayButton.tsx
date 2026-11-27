// @path: src/components/PlayButton.tsx
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

interface PlayButtonProps {
  disabled: boolean
  launching: boolean
  onPlay: () => void
  onOptions: () => void
  onEdit: () => void
  onPoster: () => void
  onClearPoster: () => void
  onOpenLocation: () => void
  customPoster: boolean
}

export function PlayButton({
  disabled,
  launching,
  onPlay,
  onOptions,
  onEdit,
  onPoster,
  onClearPoster,
  onOpenLocation,
  customPoster,
}: PlayButtonProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Escape quits the launcher globally; while the menu is open, it closes only the menu.
      e.preventDefault()
      e.stopImmediatePropagation()
      setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const choose = (action: () => void) => () => {
    setOpen(false)
    action()
  }

  const item = 'block w-full cursor-pointer rounded-lg px-3.5 py-2.5 text-left text-sm text-white/90 transition-colors hover:bg-white/10'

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

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          aria-label="Game actions"
          aria-haspopup="menu"
          aria-expanded={open}
          title="Game actions"
          onClick={() => setOpen((value) => !value)}
          className="flex h-[clamp(48px,6vh,60px)] w-[clamp(48px,6vh,60px)] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        </button>

        {open && (
          <div
            role="menu"
            className="absolute top-full left-0 z-30 mt-2 w-56 rounded-xl border border-white/15 bg-[#0d1a3a]/95 p-1.5 shadow-2xl backdrop-blur-md"
          >
            <button type="button" role="menuitem" className={item} onClick={choose(onPoster)}>
              {customPoster ? 'Replace poster' : 'Add poster'}
            </button>
            {customPoster && (
              <button type="button" role="menuitem" className={item} onClick={choose(onClearPoster)}>
                Use default art
              </button>
            )}
            <button type="button" role="menuitem" className={item} onClick={choose(onEdit)}>
              Edit game
            </button>
            <button type="button" role="menuitem" className={item} onClick={choose(onOptions)}>
              Delete
            </button>
            <button type="button" role="menuitem" className={item} onClick={choose(onOpenLocation)}>
              Open game location
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
