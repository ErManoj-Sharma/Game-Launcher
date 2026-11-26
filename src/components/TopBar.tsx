// @path: src/components/TopBar.tsx
import { useEffect, useState } from 'react'

interface TopBarProps {
  onSearch: () => void
  onSettings: () => void
  onQuit: () => void
}

const iconBtn =
  'pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#10224a]/70 text-white backdrop-blur-md transition-colors hover:bg-[#1b3470]/80'

export function TopBar({ onSearch, onSettings, onQuit }: TopBarProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])

  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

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
        <span className="text-[clamp(22px,2vw,32px)] font-semibold tracking-tight text-white">Game Launcher</span>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" aria-label="Search" onClick={onSearch} className={iconBtn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
        <button type="button" aria-label="Settings" onClick={onSettings} className={iconBtn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
        <button type="button" aria-label="Quit launcher" onClick={onQuit} className={iconBtn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 3v9" />
            <path d="M6.3 6.8a8 8 0 1 0 11.4 0" />
          </svg>
        </button>
        <span className="mx-2 h-9 w-px bg-white/20" />
        <span className="text-[clamp(16px,1.3vw,22px)] font-semibold text-white tabular-nums">{time}</span>
      </div>
    </header>
  )
}