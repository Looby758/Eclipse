import { create } from 'zustand'

/**
 * How the whole app looks (Phase 67):
 * - Lit Room (the default): a sidebar and one glass pane in a room lit by the show's artwork. Screens change
 *   as a moon crosses the pane.
 * - Orbit Rail: a slim rail with the shows you're watching as progress rings, over a slow starfield. Screens
 *   swing in along an orbit.
 * - Legacy: Eclipse as it was before, with its dock, poster wall and Spotlight or Classic Home.
 * Remembered on this computer.
 */
export type Look = 'lit' | 'orbit' | 'legacy'

export const LOOKS: { id: Look; label: string; note: string }[] = [
  { id: 'lit', label: 'Lit Room', note: 'A sidebar and one glass pane, lit by the artwork of what you’re looking at.' },
  { id: 'orbit', label: 'Orbit Rail', note: 'A slim rail with your shows in orbit as rings, over a slow starfield.' },
  { id: 'legacy', label: 'Legacy', note: 'Eclipse as it was before: the dock, the poster wall and Spotlight or Classic Home.' }
]

const KEY = 'eclipse.look'

export const isLook = (v: unknown): v is Look => v === 'lit' || v === 'orbit' || v === 'legacy'

export function savedLook(): Look {
  try {
    const v = localStorage.getItem(KEY)
    return isLook(v) ? v : 'lit'
  } catch {
    return 'lit'
  }
}

/** Puts the look on the page (CSS keys off :root[data-look]). */
export function applyLookAttr(look: Look): void {
  document.documentElement.dataset.look = look
}

export const useLook = create<{ look: Look; set(look: Look): void }>((set) => ({
  look: savedLook(),
  set: (look) => {
    try {
      localStorage.setItem(KEY, look)
    } catch {
      // Not remembered; still used for now.
    }
    applyLookAttr(look)
    set({ look })
  }
}))

/** True when screen changes should be instant: "Keep the poster wall still" or the computer's reduce-animations setting. */
export const calmMotion = (): boolean => document.documentElement.hasAttribute('data-still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
