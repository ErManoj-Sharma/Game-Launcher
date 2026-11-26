import { useEffect } from 'react'

export interface KeyboardNavHandlers {
  enabled: boolean
  count: number
  index: number
  onMove: (next: number) => void
  onPlay: (index: number) => void
  onAdd: () => void
  onRemove: (index: number) => void
  onQuit: () => void
}

export function useKeyboardNav(handlers: KeyboardNavHandlers) {
  const { enabled, count } = handlers

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing = !!target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      if (typing) return

      if (!enabled) return
      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault()
          handlers.onMove(handlers.index + 1)
          break
        case 'ArrowLeft':
          e.preventDefault()
          handlers.onMove(handlers.index - 1)
          break
        case 'Enter':
        case ' ':
          e.preventDefault()
          handlers.onPlay(handlers.index)
          break
        case 'Escape':
          e.preventDefault()
          handlers.onQuit()
          break
        case 'Home':
          e.preventDefault()
          handlers.onMove(0)
          break
        case 'End':
          e.preventDefault()
          handlers.onMove(count - 1)
          break
        case 'a':
        case 'A':
          e.preventDefault()
          handlers.onAdd()
          break
        case 'Delete':
          if (e.shiftKey) {
            e.preventDefault()
            handlers.onRemove(handlers.index)
          }
          break
        default:
          return
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }

    const onWheel = (e: WheelEvent) => {
      if (!enabled) return
      if (e.deltaY > 40) handlers.onMove(handlers.index + 1)
      else if (e.deltaY < -40) handlers.onMove(handlers.index - 1)
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWheel)
    }
  }, [enabled, handlers])
}
