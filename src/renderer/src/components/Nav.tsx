import { ArrowLeft, ChartNoAxesColumn, ChartNoAxesGantt, Hourglass, Library, LibraryBig, ListChecks, Moon, Search, Settings } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { currentView, useApp, type View } from '../store/app'
import { useOnTheGo } from '../lib/watching'
import Logo from './Logo'
import OrbitRing from './OrbitRing'
import type { SavedList } from '@core/types'

const mac = window.api.platform === 'mac'

export const NAV_ITEMS: { view: View['name']; label: string; icon: typeof Moon; keys: string }[] = [
  { view: 'home', label: 'Tonight', icon: Moon, keys: 'G T' },
  { view: 'library', label: 'Library', icon: Library, keys: 'G L' },
  { view: 'soon', label: 'Soon', icon: Hourglass, keys: 'G S' },
  { view: 'lists', label: 'Lists', icon: ListChecks, keys: 'G I' },
  { view: 'shelf', label: 'Shelf', icon: LibraryBig, keys: 'G H' },
  { view: 'timeline', label: 'Timeline', icon: ChartNoAxesGantt, keys: 'G M' },
  { view: 'stats', label: 'Stats', icon: ChartNoAxesColumn, keys: 'G A' },
  { view: 'settings', label: 'Settings', icon: Settings, keys: mac ? '⌘ ,' : 'Ctrl ,' }
]

/** Which nav item a page belongs under (a title page stays under wherever you opened it from). */
function navIndex(history: View[]): number {
  for (let i = history.length - 1; i >= 0; i--) {
    const name = history[i].name === 'list' ? 'lists' : history[i].name
    const at = NAV_ITEMS.findIndex((n) => n.view === name)
    if (at >= 0) return at
    if (history[i].name !== 'title') return -1
  }
  return 0
}

/**
 * Lit Room's and Orbit Rail's search box: typing goes to the search page, Escape clears it, and Ctrl+K (⌘K)
 * or "/" jumps to it from anywhere, like the dock's in the Legacy look.
 */
export function SearchField({ inputRef, className = 'nav-find', autoFocus }: { inputRef?: React.RefObject<HTMLInputElement | null>; className?: string; autoFocus?: boolean }): React.JSX.Element {
  const view = useApp(currentView)
  const query = useApp((s) => s.query)
  const { go, setQuery } = useApp.getState()
  return (
    <label className={className}>
      <Search size={15} />
      <input
        ref={inputRef}
        autoFocus={autoFocus}
        aria-label="Search films and shows"
        value={query}
        placeholder="Search anything"
        onChange={(e) => {
          setQuery(e.target.value)
          if (view.name !== 'search') go({ name: 'search' })
        }}
        onFocus={() => query && view.name !== 'search' && go({ name: 'search' })}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setQuery('')
            e.currentTarget.blur()
          }
        }}
      />
      <kbd>{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </label>
  )
}

/** Ctrl/Cmd+K, "/" and the "Find something" buttons all land in the search box. */
function useSearchKeys(focus: () => void): void {
  const f = useRef(focus)
  f.current = focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault()
        f.current()
      }
    }
    const onFocusSearch = (): void => f.current()
    window.addEventListener('keydown', onKey)
    window.addEventListener('eclipse:focus-search', onFocusSearch)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('eclipse:focus-search', onFocusSearch)
    }
  }, [])
}

/** G then a letter jumps to a page (G T for Tonight, G L for Library…), shown beside each item. */
function useGoKeys(): void {
  useEffect(() => {
    let armed = 0
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target as HTMLElement | null
      if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) return
      const k = e.key.toUpperCase()
      if (k === 'G') {
        armed = performance.now()
        return
      }
      if (armed && performance.now() - armed < 1200) {
        const item = NAV_ITEMS.find((n) => n.keys === `G ${k}`)
        armed = 0
        if (item) {
          e.preventDefault()
          useApp.getState().go({ name: item.view } as View)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

function BackButton(): React.JSX.Element | null {
  const canGoBack = useApp((s) => s.history.length > 1)
  const onHome = useApp((s) => currentView(s).name === 'home')
  if (onHome) return null
  return (
    <button className="nav-back" onClick={() => (canGoBack ? useApp.getState().back() : useApp.getState().go({ name: 'home' }))} title="Back (Esc)">
      <ArrowLeft size={15} /> Back
    </button>
  )
}

const NO_LISTS: SavedList[] = []

/** Lit Room: the sidebar. Where to go, search, the shows you're watching and your lists. */
export function Sidebar(): React.JSX.Element {
  const history = useApp((s) => s.history)
  const lists = useApp((s) => s.library.lists) ?? NO_LISTS
  const go = useApp((s) => s.go)
  const onTheGo = useOnTheGo(6)
  const input = useRef<HTMLInputElement>(null)
  const at = navIndex(history)
  const view = history[history.length - 1]
  useSearchKeys(() => {
    input.current?.focus({ preventScroll: true })
    input.current?.select()
  })
  useGoKeys()

  return (
    <aside className="sidebar" aria-label="Main">
      <div className="nav-brand">
        <Logo size={20} />
        <span>Eclipse</span>
        <BackButton />
      </div>
      <SearchField inputRef={input} />
      <nav className="nav-items">
        {at >= 0 && <i className="nav-hl" style={{ transform: `translateY(${at * 31}px)` }} aria-hidden />}
        {NAV_ITEMS.map(({ view: name, label, icon: Icon, keys }, i) => (
          <button key={name} className={`nav-item ${i === at ? 'on' : ''}`} onClick={() => go({ name } as View)} aria-current={i === at ? 'page' : undefined}>
            <Icon size={16} strokeWidth={1.9} />
            {label}
            <kbd>{keys}</kbd>
          </button>
        ))}
      </nav>
      {onTheGo.length > 0 && (
        <>
          <h6>In orbit</h6>
          <div className="nav-list">
            {onTheGo.map((o) => (
              <button key={o.entry.key} className={`nav-row ${view.name === 'title' && view.id === o.entry.id && view.type === o.entry.type ? 'on' : ''}`} onClick={() => go({ name: 'title', type: o.entry.type, id: o.entry.id })}>
                <OrbitRing entry={o.entry} share={o.share} size={22} />
                <span className="nav-row-name">{o.entry.title.name}</span>
                {o.total > 0 && (
                  <span className="nav-row-n">
                    {o.seen}/{o.total}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
      {lists.length > 0 && (
        <>
          <h6>Lists</h6>
          <div className="nav-list">
            {lists.slice(0, 5).map((l) => (
              <button key={l.id} className={`nav-row ${view.name === 'list' && view.id === l.id ? 'on' : ''}`} onClick={() => go({ name: 'list', id: l.id })}>
                <i className="nav-dot" aria-hidden />
                <span className="nav-row-name">{l.name}</span>
                {l.items && <span className="nav-row-n">{l.items.length}</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  )
}

/** Orbit Rail: icons, then the shows you're watching as rings, then search. */
export function Rail(): React.JSX.Element {
  const history = useApp((s) => s.history)
  const go = useApp((s) => s.go)
  const onTheGo = useOnTheGo(7)
  const input = useRef<HTMLInputElement>(null)
  const [finding, setFinding] = useState(false)
  const at = navIndex(history)
  const view = history[history.length - 1]
  const open = finding || view.name === 'search'
  const focus = (): void => {
    setFinding(true)
    requestAnimationFrame(() => {
      input.current?.focus({ preventScroll: true })
      input.current?.select()
    })
  }
  useSearchKeys(focus)
  useGoKeys()

  return (
    <aside className="rail" aria-label="Main">
      <div className="rail-logo">
        <Logo size={26} />
      </div>
      <BackButton />
      <nav className="rail-items">
        {at >= 0 && <i className="nav-hl" style={{ transform: `translateY(${at * 44}px)` }} aria-hidden />}
        {NAV_ITEMS.map(({ view: name, label, icon: Icon, keys }, i) => (
          <button key={name} className={`rail-item ${i === at ? 'on' : ''}`} onClick={() => go({ name } as View)} aria-label={label} data-tip={`${label} · ${keys}`} aria-current={i === at ? 'page' : undefined}>
            <Icon size={18} strokeWidth={1.9} />
          </button>
        ))}
      </nav>
      {onTheGo.length > 0 && <hr />}
      <div className="rail-orbit">
        {onTheGo.map((o) => (
          <button key={o.entry.key} className={`rail-planet ${view.name === 'title' && view.id === o.entry.id && view.type === o.entry.type ? 'on' : ''}`} onClick={() => go({ name: 'title', type: o.entry.type, id: o.entry.id })} data-tip={`${o.entry.title.name}${o.total ? ` · ${o.seen}/${o.total}` : ''}`} aria-label={o.entry.title.name}>
            <OrbitRing entry={o.entry} share={o.share} size={40} />
          </button>
        ))}
      </div>
      <button className={`rail-item rail-search ${open ? 'on' : ''}`} onClick={focus} aria-label="Search" data-tip={`Search · ${mac ? '⌘K' : 'Ctrl K'}`}>
        <Search size={18} />
      </button>
      {open && (
        <div className="rail-find" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFinding(false)}>
          <SearchField inputRef={input} />
        </div>
      )}
    </aside>
  )
}
