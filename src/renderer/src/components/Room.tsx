import { useEffect, useState } from 'react'
import { entriesWith } from '@core/library'
import { imageUrl } from '@core/tmdb'
import type { View } from '../store/app'
import { useApp } from '../store/app'
import { useDetailsMany } from '../lib/availability'
import type { Look } from '../lib/look'

/** Which title lights the room for a page: the title itself, or something that belongs to the page. */
function useRoomKey(view: View): string | null {
  const library = useApp((s) => s.library)
  if (view.name === 'title') return `${view.type}:${view.id}`
  const latest = (status: 'watching' | 'want'): string | null =>
    entriesWith(library, status)
      .slice()
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))[0]?.key ?? null
  if (view.name === 'library' || view.name === 'search') return latest('want') ?? latest('watching')
  if (view.name === 'soon') return library.watchSoon?.[0]?.key ?? latest('want') ?? latest('watching')
  return latest('watching') ?? latest('want')
}

/**
 * Lit Room's room: the artwork of what you're looking at, blurred until it's only colour, behind the
 * glass. It crossfades as you move between pages. Orbit Rail has a slow starfield and an eclipse
 * glowing in the corner instead.
 */
export default function Room({ look, view }: { look: Look; view: View }): React.JSX.Element {
  const key = useRoomKey(view)
  const chosen = useApp((s) => (key ? s.library.backdrops?.[key] : undefined))
  const { map } = useDetailsMany(key ? [key] : [], look === 'lit' && !!key)
  const path = chosen ?? (key ? map[key]?.backdropPath : null) ?? null
  const url = imageUrl(path, 'w780')
  // Each picture stays until the next one has faded in over it.
  const [layers, setLayers] = useState<{ url: string; n: number }[]>([])
  useEffect(() => {
    if (!url) return
    setLayers((ls) => (ls[ls.length - 1]?.url === url ? ls : [...ls.slice(-1), { url, n: (ls[ls.length - 1]?.n ?? 0) + 1 }]))
  }, [url])

  if (look === 'orbit') {
    return (
      <div className="room orbit-sky" aria-hidden>
        <div className="stars" />
        <div className="stars far" />
        <div className="sky-glow">
          <i className="corona" />
          <i className="sky-moon" />
        </div>
      </div>
    )
  }
  return (
    <div className="room" aria-hidden>
      {layers.map((l) => (
        <img key={l.n} src={l.url} alt="" draggable={false} />
      ))}
    </div>
  )
}
