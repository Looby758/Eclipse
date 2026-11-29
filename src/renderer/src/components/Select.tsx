import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export type Option<V extends string | number> = { value: V; label: string }

/**
 * Eclipse's own dropdown, in place of the system one: a button that opens a list
 * under it. Arrow keys, Home/End, Enter, Escape and typing a letter all work.
 */
export default function Select<V extends string | number>({
  value,
  options,
  onChange,
  className,
  placeholder,
  ...aria
}: {
  value: V
  options: Option<V>[]
  onChange: (value: V) => void
  className?: string
  placeholder?: string
  'aria-label'?: string
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const [pos, setPos] = useState<React.CSSProperties>({})
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const chosen = options.findIndex((o) => o.value === value)
  const label = chosen >= 0 ? options[chosen].label : (placeholder ?? '')

  const show = (): void => {
    setAt(Math.max(0, chosen))
    setOpen(true)
  }
  const pick = (i: number): void => {
    setOpen(false)
    button.current?.focus()
    if (options[i] && options[i].value !== value) onChange(options[i].value)
  }

  // Sits under the button, or above it when there isn't room below.
  useLayoutEffect(() => {
    if (!open || !button.current) return
    const r = button.current.getBoundingClientRect()
    const height = Math.min(320, options.length * 32 + 10)
    const below = window.innerHeight - r.bottom - 12
    const top = below >= height || below >= r.top ? r.bottom + 6 : Math.max(12, r.top - 6 - height)
    const width = Math.max(r.width, 160)
    setPos({ top, left: Math.min(r.left, window.innerWidth - width - 12), minWidth: width, maxHeight: Math.min(320, Math.max(below, r.top - 18)) })
  }, [open, options.length])

  useEffect(() => {
    if (!open) return
    const away = (e: Event): void => {
      if (list.current?.contains(e.target as Node) || button.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    const scrolled = (e: Event): void => {
      if (!list.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', away, true)
    window.addEventListener('scroll', scrolled, true)
    window.addEventListener('resize', away)
    return () => {
      document.removeEventListener('pointerdown', away, true)
      window.removeEventListener('scroll', scrolled, true)
      window.removeEventListener('resize', away)
    }
  }, [open])

  useEffect(() => {
    if (open) list.current?.children[at]?.scrollIntoView({ block: 'nearest' })
  }, [open, at])

  const onKey = (e: React.KeyboardEvent): void => {
    const last = options.length - 1
    const move = (i: number): void => {
      e.preventDefault()
      e.stopPropagation()
      if (!open) show()
      setAt(Math.min(last, Math.max(0, i)))
    }
    switch (e.key) {
      case 'ArrowDown':
        return move(open ? at + 1 : Math.max(0, chosen))
      case 'ArrowUp':
        return move(open ? at - 1 : Math.max(0, chosen))
      case 'Home':
        return move(0)
      case 'End':
        return move(last)
      case 'Enter':
      case ' ':
        e.preventDefault()
        e.stopPropagation()
        return open ? pick(at) : show()
      case 'Escape':
        if (open) {
          e.preventDefault()
          e.stopPropagation()
          setOpen(false)
        }
        return
      case 'Tab':
        return setOpen(false)
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now()
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + e.key.toLowerCase(), at: now }
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text))
      if (i >= 0) move(i)
    }
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`select${open ? ' open' : ''}${className ? ` ${className}` : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={aria['aria-label']}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        <span className="select-label">{label}</span>
        <ChevronDown size={14} className="select-chevron" aria-hidden />
      </button>
      {open &&
        createPortal(
          <div ref={list} className="select-list" role="listbox" aria-label={aria['aria-label']} style={pos} onKeyDown={onKey}>
            {options.map((o, i) => (
              <div
                key={String(o.value)}
                role="option"
                aria-selected={i === chosen}
                className={`select-option${i === at ? ' at' : ''}${i === chosen ? ' on' : ''}`}
                onPointerEnter={() => setAt(i)}
                onClick={() => pick(i)}
              >
                <span>{o.label}</span>
                {i === chosen && <Check size={14} aria-hidden />}
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  )
}
