// @path: src/components/EmptyState.tsx
interface EmptyStateProps {
  onAdd: () => void
}

export function EmptyState({ onAdd }: EmptyStateProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-10 flex flex-col items-center justify-center gap-6">
      <p className="text-xl font-semibold text-white/80">No games yet</p>
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex h-14 cursor-pointer items-center rounded-full border border-sky-300/60 bg-gradient-to-b from-[#3fa0ff] to-[#1556e6] px-10 text-lg font-semibold text-white shadow-[0_0_34px_rgba(59,155,255,0.5)] transition hover:brightness-110"
      >
        Add your first game
      </button>
      <p className="px-8 text-center text-sm text-white/55">Pick the game's .exe — cover art is fetched from Steam by App ID.</p>
    </div>
  )
}