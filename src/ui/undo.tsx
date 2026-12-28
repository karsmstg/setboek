import { useEffect, useSyncExternalStore } from 'react'

interface Undo { text: string; run: () => void }
let current: Undo | null = null
const listeners = new Set<() => void>()
const put = (u: Undo | null) => { current = u; for (const l of listeners) l() }

/** Meldt wat er weg is en biedt aan het terug te zetten. */
export const offerUndo = (text: string, run: () => void) => put({ text, run })

const SHOW_MS = 8000
export function UndoBar() {
  const undo = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => current)
  useEffect(() => {
    if (!undo) return
    const t = setTimeout(() => put(null), SHOW_MS)
    return () => clearTimeout(t)
  }, [undo])
  return (
    <div className="undo" role="status">
      {undo && <p><span>{undo.text}</span><button type="button" onClick={() => { undo.run(); put(null) }}>Ongedaan maken</button></p>}
    </div>
  )
}
