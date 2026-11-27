import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import type { GameWithArt } from '../types'

interface AddGameModalProps {
  open: boolean
  game?: GameWithArt | null
  onClose: () => void
  onSaved: (id: string) => void
}

export function AddGameModal({ open, game, onClose, onSaved }: AddGameModalProps) {
  const [exe, setExe] = useState(game?.exePath ?? '')
  const [name, setName] = useState(game?.name ?? '')
  const [appId, setAppId] = useState(game?.steamAppId?.toString() ?? '')
  const [posterPath, setPosterPath] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setExe(game?.exePath ?? '')
      setName(game?.name ?? '')
      setAppId(game?.steamAppId?.toString() ?? '')
      setPosterPath('')
      setError(null)
      setSaving(false)
    }
  }, [open, game])

  if (!open) return null

  const browse = async () => {
    const picked = await window.api.pickExe()
    if (picked) setExe(picked)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!exe) {
      setError('Choose the game .exe first.')
      return
    }
    if (!name.trim()) {
      setError('Give the game a name.')
      return
    }
    setSaving(true)
    const steamAppId = appId.trim() ? Number(appId.trim()) : undefined
    const res = game
      ? await window.api.updateGame({ id: game.id, name: name.trim(), exePath: exe, steamAppId })
      : await window.api.addGame({ name: name.trim(), exePath: exe, steamAppId, posterPath: posterPath || undefined })
    setSaving(false)
    if (!res.ok) {
      setError(res.error ?? (game ? 'Could not save the game.' : 'Could not add the game.'))
      return
    }
    onSaved(res.game?.id ?? game?.id ?? '')
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md"
    >
      <form className="w-[92vw] max-w-md rounded-2xl border border-white/10 bg-[#14161c] p-7" onSubmit={(e) => void submit(e)}>
        <h2 className="text-lg font-semibold tracking-wide">{game ? 'Edit game' : 'Add game'}</h2>
        <label className="mt-5 block text-xs font-semibold tracking-[0.16em] text-white/50 uppercase">
          Game exe
          <span className="mt-2 flex gap-2">
            <input
              readOnly
              value={exe}
              placeholder="Choose the game's .exe"
              className="w-full rounded-lg border border-white/12 bg-[#0c0e12] px-3 py-2.5 text-sm text-white outline-none"
            />
            <button
              type="button"
              className="rounded-full border border-white/20 px-4 py-2.5 text-sm text-white"
              onClick={() => void browse()}
            >
              Browse…
            </button>
          </span>
        </label>
        <label className="mt-4 block text-xs font-semibold tracking-[0.16em] text-white/50 uppercase">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Game name"
            className="mt-2 w-full rounded-lg border border-white/12 bg-[#0c0e12] px-3 py-2.5 text-sm text-white outline-none"
          />
        </label>
        <label className="mt-4 block text-xs font-semibold tracking-[0.16em] text-white/50 uppercase">
          Steam App ID
          <span className="mt-1 block font-normal tracking-normal normal-case text-white/35">optional — fetches cover art</span>
          <span className="mt-2 flex gap-2">
            <input
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              inputMode="numeric"
              maxLength={12}
              placeholder="e.g. 2668510"
              className="w-full rounded-lg border border-white/12 bg-[#0c0e12] px-3 py-2.5 text-sm text-white outline-none"
            />
            <button
              type="button"
              className="rounded-full border border-white/20 px-4 py-2.5 text-sm text-white"
              onClick={() => void window.api.findSteamId(name)}
            >
              Find ID
            </button>
          </span>
        </label>
        {!game && (
          <label className="mt-4 block text-xs font-semibold tracking-[0.16em] text-white/50 uppercase">
            Custom poster
            <span className="mt-1 block font-normal tracking-normal normal-case text-white/35">optional — used for the card and background</span>
            <span className="mt-2 flex gap-2">
              <input
                readOnly
                value={posterPath}
                placeholder="No custom poster — use default art"
                className="w-full rounded-lg border border-white/12 bg-[#0c0e12] px-3 py-2.5 text-sm text-white outline-none"
              />
              <button
                type="button"
                className="shrink-0 rounded-full border border-white/20 px-4 py-2.5 text-sm text-white"
                onClick={() => void window.api.pickPoster().then((picked) => picked && setPosterPath(picked))}
              >
                Browse…
              </button>
            </span>
          </label>
        )}
        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="rounded-full border border-white/20 px-5 py-2.5 text-sm text-white" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-60">
            Save
          </button>
        </div>
      </form>
    </motion.div>
  )
}
