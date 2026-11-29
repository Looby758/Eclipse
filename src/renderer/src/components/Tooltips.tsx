import { useEffect, useState } from 'react'

/**
 * Eclipse's own tooltips, in place of the system ones: anything with a `title`
 * shows it in a small Eclipse-styled label after a moment's hover.
 */
export default function Tooltips(): React.JSX.Element | null {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; below: boolean } | null>(null)

  useEffect(() => {
    let timer = 0
    let over: Element | null = null
    const hide = (): void => {
      window.clearTimeout(timer)
      over = null
      setTip(null)
    }
    const onOver = (e: PointerEvent): void => {
      const el = (e.target as Element | null)?.closest?.('[title], [data-title]')
      if (el === over) return
      hide()
      if (!el) return
      // Keep the system tooltip from showing as well.
      const title = el.getAttribute('title')
      if (title !== null) {
        el.setAttribute('data-title', title)
        el.removeAttribute('title')
      }
      const text = el.getAttribute('data-title')
      if (!text) return
      over = el
      timer = window.setTimeout(() => {
        if (!el.isConnected) return
        const r = el.getBoundingClientRect()
        const below = r.top < 60
        setTip({ text, x: Math.min(window.innerWidth - 16, Math.max(16, r.left + r.width / 2)), y: below ? r.bottom + 8 : r.top - 8, below })
      }, 450)
    }
    document.addEventListener('pointerover', onOver)
    document.addEventListener('pointerdown', hide, true)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('blur', hide)
    return () => {
      hide()
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerdown', hide, true)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('blur', hide)
    }
  }, [])

  if (!tip) return null
  return (
    <div className={`tooltip${tip.below ? ' below' : ''}`} role="tooltip" style={{ left: tip.x, top: tip.y }}>
      {tip.text}
    </div>
  )
}
