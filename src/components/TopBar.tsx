// @path: src/components/TopBar.tsx
import { useEffect, useState } from 'react'

export function TopBar() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-start justify-between px-8 pt-6">
      <span className="text-[11px] font-semibold tracking-[0.28em] text-white/60 uppercase">Game Launcher</span>
      <span className="text-[11px] font-medium tracking-[0.18em] text-white/40 tabular-nums">{time}</span>
    </header>
  )
}
