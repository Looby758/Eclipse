import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const pad = (n: number): string => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number): string => `${y}-${pad(m + 1)}-${pad(d)}`
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Sat 4 Jan 2025" for a YYYY-MM-DD day. */
export function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/**
 * Eclipse's own date picker, in place of the system calendar: a button with the day,
 * opening a month to pick from. Arrow keys move by a day or a week, Page Up/Down by a month.
 */
export default function DateField({
  value,
  onChange,
  onClear,
  min,
  max,
  placeholder = 'Pick a day',
  className,
  ...aria
}: {
  value: string | null
  onChange: (day: string) => void
  /** Offers "Clear" under the month, for a day that can be taken away. */
  onClear?: () => void
  min?: string
  max?: string
  placeholder?: string
  className?: string
  'aria-label'?: string
}): React.JSX.Element {
  const today = (() => {
    const n = new Date()
    return iso(n.getFullYear(), n.getMonth(), n.getDate())
  })()
  const start = value || (max && max < today ? max : min && min > today ? min : today)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(start)
  const [pos, setPos] = useState<React.CSSProperties>({})
  const button = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const ok = (d: string): boolean => (!min || d >= min) && (!max || d <= max)

  const show = (): void => {
    setAt(start)
    setOpen(true)
  }
  const pick = (d: string): void => {
    if (!ok(d)) return
    setOpen(false)
    button.current?.focus()
    if (d !== value) onChange(d)
  }

  useLayoutEffect(() => {
    if (!open || !button.current) return
    const r = button.current.getBoundingClientRect()
    const h = 300
    const top = window.innerHeight - r.bottom > h + 12 ? r.bottom + 6 : Math.max(12, r.top - 6 - h)
    setPos({ top, left: Math.max(12, Math.min(r.left, window.innerWidth - 284)) })
  }, [open])

  useEffect(() => {
    if (!open) return
    const away = (e: Event): void => {
      if (pop.current?.contains(e.target as Node) || button.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', away, true)
    window.addEventListener('resize', away)
    pop.current?.focus()
    return () => {
      document.removeEventListener('pointerdown', away, true)
      window.removeEventListener('resize', away)
    }
  }, [open])

  const [y, m] = at.split('-').map(Number)
  const shift = (days: number, months = 0): void => {
    const [ay, am, ad] = at.split('-').map(Number)
    const d = months ? new Date(ay, am - 1 + months, Math.min(ad, new Date(ay, am + months, 0).getDate())) : new Date(ay, am - 1, ad + days)
    setAt(iso(d.getFullYear(), d.getMonth(), d.getDate()))
  }
  const onKey = (e: React.KeyboardEvent): void => {
    const keys: Record<string, () => void> = {
      ArrowLeft: () => shift(-1),
      ArrowRight: () => shift(1),
      ArrowUp: () => shift(-7),
      ArrowDown: () => shift(7),
      PageUp: () => shift(0, -1),
      PageDown: () => shift(0, 1),
      Enter: () => pick(at),
      ' ': () => pick(at),
      Escape: () => (setOpen(false), button.current?.focus())
    }
    if (keys[e.key]) {
      e.preventDefault()
      e.stopPropagation()
      keys[e.key]()
    }
  }

  // Weeks start on Monday.
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const days = new Date(y, m, 0).getDate()
  const cells: (string | null)[] = [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => iso(y, m - 1, i + 1))]

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`select date-field${open ? ' open' : ''}${className ? ` ${className}` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={aria['aria-label']}
        onClick={() => (open ? setOpen(false) : show())}
      >
        <CalendarDays size={14} aria-hidden />
        <span className="select-label">{value ? dayLabel(value) : placeholder}</span>
      </button>
      {open &&
        createPortal(
          <div ref={pop} className="date-pop" role="dialog" aria-label={aria['aria-label'] ?? 'Pick a day'} style={pos} tabIndex={-1} onKeyDown={onKey}>
            <div className="date-head">
              <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => shift(0, -1)}>
                <ChevronLeft size={16} />
              </button>
              <span>
                {MONTHS[m - 1]} {y}
              </span>
              <button type="button" className="icon-btn" aria-label="Next month" onClick={() => shift(0, 1)}>
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="date-grid" role="grid">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i} className="date-dow">
                  {d}
                </span>
              ))}
              {cells.map((d, i) =>
                d ? (
                  <button
                    key={d}
                    type="button"
                    tabIndex={-1}
                    disabled={!ok(d)}
                    className={`date-day${d === value ? ' on' : ''}${d === at ? ' at' : ''}${d === today ? ' today' : ''}`}
                    onClick={() => pick(d)}
                  >
                    {Number(d.slice(8))}
                  </button>
                ) : (
                  <span key={`b${i}`} />
                )
              )}
            </div>
            <div className="date-foot">
              <button type="button" className="link-btn inline small" disabled={!ok(today)} onClick={() => pick(today)}>
                Today
              </button>
              {onClear && value && (
                <button type="button" className="link-btn inline small" onClick={() => (setOpen(false), onClear())}>
                  Clear
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
