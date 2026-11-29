import { useEffect, useRef, useState } from 'react'
import { currentView, useApp, type View } from '../store/app'
import { calmMotion, type Look } from './look'

export type Passing = 'idle' | 'cover' | 'reveal'

/** How long the moon (or the orbit swing) takes to cover the pane, and to clear it again. */
export const PASS_MS: Record<Exclude<Look, 'legacy'>, { cover: number; reveal: number }> = {
  lit: { cover: 420, reveal: 560 },
  orbit: { cover: 300, reveal: 620 }
}

const same = (a: View, b: View): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * Lit Room and Orbit Rail change pages in two halves: the old page is covered (the moon slides over it, or it
 * swings away), the new page goes in underneath, then it's revealed. So the page drawn lags the one you asked
 * for by the first half. Legacy, "Keep the poster wall still" and reduce-animations change straight away.
 */
export function useShownView(look: Look): { view: View; passing: Passing; n: number } {
  const target = useApp(currentView)
  const [shown, setShown] = useState(target)
  const [passing, setPassing] = useState<Passing>('idle')
  const [n, setN] = useState(0)
  const timers = useRef<number[]>([])
  const wanted = useRef(target)
  wanted.current = target

  useEffect(() => {
    if (same(target, shown) && passing === 'idle') return
    if (look === 'legacy' || calmMotion()) {
      timers.current.forEach(clearTimeout)
      timers.current = []
      setShown(target)
      setPassing('idle')
      return
    }
    // Already covering: the newest page goes in when it's covered.
    if (passing === 'cover') return
    const ms = PASS_MS[look]
    timers.current.forEach(clearTimeout)
    setN((x) => x + 1)
    setPassing('cover')
    timers.current = [
      window.setTimeout(() => {
        setShown(wanted.current)
        setPassing('reveal')
      }, ms.cover),
      window.setTimeout(() => setPassing('idle'), ms.cover + ms.reveal)
    ]
  }, [JSON.stringify(target), look])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return { view: look === 'legacy' ? target : shown, passing: look === 'legacy' ? 'idle' : passing, n }
}
