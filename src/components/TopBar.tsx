// @path: src/components/TopBar.tsx
import { useEffect, useRef, useState } from 'react'
import type { UpdateState } from '../update-state'

interface TopBarProps {
  onQuit: () => void
  menuOpen: boolean
  onMenuOpenChange: (open: boolean) => void
  update: UpdateState
  onCheckUpdate: () => void
  onInstallUpdate: () => void
}

const iconBtn =
  'pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#10224a]/70 text-white backdrop-blur-md transition-colors hover:bg-[#1b3470]/80'

const item =
  'block w-full cursor-pointer rounded-lg px-3.5 py-2.5 text-left text-sm text-white/90 transition-colors hover:bg-white/10'

export function TopBar({
  onQuit,
  menuOpen,
  onMenuOpenChange,
  update,
  onCheckUpdate,
  onInstallUpdate,
}: TopBarProps) {
  const [now, setNow] = useState(() => new Date())
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onMenuOpenChange(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Escape quits the launcher globally; while the menu is open, it closes only the menu.
      e.preventDefault()
      e.stopImmediatePropagation()
      onMenuOpenChange(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey, true)
      onMenuOpenChange(false)
    }
  }, [menuOpen, onMenuOpenChange])

  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const ready = update.status === 'ready'
  const installed = update.currentVersion
  const suffix = installed ? ` · ${installed}` : ''
  const updateLabel =
    update.status === 'checking'
      ? `Checking…${suffix}`
      : update.status === 'downloading'
        ? `Downloading ${update.version}${suffix}`
        : update.status === 'up-to-date'
          ? `Up to date${suffix}`
          : `Update app${suffix}`
  const readyLabel = `Update available — ${update.version}${installed ? ` (installed ${installed})` : ''}`
  const choose = (action: () => void) => () => {
    onMenuOpenChange(false)
    action()
  }

  return (
    <header className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex items-center justify-between px-[var(--pad)] pt-7">
      <div className="flex items-center gap-5">
        <svg width="54" height="36" viewBox="0 0 48 32" aria-hidden="true">
          <defs>
            <linearGradient id="gp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#38bdf8" />
              <stop offset="1" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <path
            d="M13 2h22c6 0 9 4 11 12l2 10c1 5-3 8-7 6l-9-5H16l-9 5c-4 2-8-1-7-6l2-10C4 6 7 2 13 2z"
            fill="url(#gp)"
          />
          <path d="M13 9h3v3h3v3h-3v3h-3v-3h-3v-3h3z" fill="#fff" />
          <circle cx="34" cy="9" r="1.9" fill="#fff" />
          <circle cx="38.5" cy="13.5" r="1.9" fill="#fff" />
          <circle cx="34" cy="18" r="1.9" fill="#fff" />
          <circle cx="29.5" cy="13.5" r="1.9" fill="#fff" />
        </svg>
        <span className="h-9 w-px bg-white/20" />
        <span className="text-[clamp(22px,2vw,32px)] font-semibold tracking-tight text-white">Game launcher</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            aria-label="Launcher menu"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title="Launcher menu"
            onClick={() => onMenuOpenChange(!menuOpen)}
            className={`${iconBtn} relative`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
            {ready && <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-sky-400" aria-hidden="true" />}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="pointer-events-auto absolute top-full right-0 z-30 mt-2 w-64 rounded-xl border border-white/15 bg-[#0d1a3a]/95 p-1.5 shadow-2xl backdrop-blur-md"
            >
              <button type="button" role="menuitem" className={item} onClick={choose(onQuit)}>
                Close launcher
              </button>
              <button
                type="button"
                role="menuitem"
                className={item}
                onClick={choose(ready ? onInstallUpdate : onCheckUpdate)}
              >
                {ready ? (
                  <span className="flex items-center gap-2">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      role="img"
                      aria-label="Update available"
                    >
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
                    </svg>
                    <span>{readyLabel}</span>
                  </span>
                ) : (
                  updateLabel
                )}
              </button>
            </div>
          )}
        </div>
        <span className="mx-2 h-9 w-px bg-white/20" />
        <span className="text-[clamp(16px,1.3vw,22px)] font-semibold text-white tabular-nums">{time}</span>
      </div>
    </header>
  )
}
