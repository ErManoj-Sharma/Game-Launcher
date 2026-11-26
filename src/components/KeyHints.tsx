// @path: src/components/KeyHints
const cap =
  'inline-flex items-center rounded-full border border-white/10 bg-[#10224a]/75 px-3.5 py-1 text-[clamp(12px,0.95vw,16px)] font-semibold text-white backdrop-blur-md'

export function KeyHints() {
  const item = 'flex items-center gap-3 text-[clamp(12px,0.95vw,16px)] text-white/85'
  return (
    <footer className="pointer-events-none absolute bottom-7 left-[var(--pad)] z-20 flex items-center gap-8">
      <span className={item}>
        <span className={cap}>← →</span>Navigate
      </span>
      <span className={item}>
        <span className={cap}>Enter</span>Play
      </span>
      <span className={item}>
        <span className={cap}>Esc</span>Exit
      </span>
      <span className={item}>
        <span className={cap}>A</span>Add
      </span>
      <span className={item}>
        <span className={cap}>Shift+Del</span>Remove
      </span>
    </footer>
  )
}