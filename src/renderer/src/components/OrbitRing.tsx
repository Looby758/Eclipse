import Poster from './Poster'
import type { LibraryEntry } from '@core/types'

/**
 * A round poster inside a progress ring (Lit Room and Orbit Rail). The ring is drawn in the corona gradient and
 * draws itself on when it first appears (see look.css).
 */
export default function OrbitRing({ entry, share, size = 30 }: { entry: LibraryEntry; share: number; size?: number }): React.JSX.Element {
  const r = size / 2 - 1.5
  const c = 2 * Math.PI * r
  const mid = size / 2
  return (
    <span className="orbit-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle className="orbit-ring-track" cx={mid} cy={mid} r={r} />
        {share > 0 && <circle className="orbit-ring-arc" cx={mid} cy={mid} r={r} transform={`rotate(-90 ${mid} ${mid})`} style={{ '--c': c, strokeDasharray: c, strokeDashoffset: c * (1 - Math.min(1, share)) } as React.CSSProperties} />}
      </svg>
      <span className="orbit-ring-pic">
        <Poster path={entry.title.posterPath} type={entry.type} id={entry.id} name={entry.title.name} size="w92" />
      </span>
    </span>
  )
}

/** The corona gradient every ring uses, put once on the page. */
export function CoronaDefs(): React.JSX.Element {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id="corona" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--corona-1)' }} />
          <stop offset="0.45" style={{ stopColor: 'var(--corona-2)' }} />
          <stop offset="0.75" style={{ stopColor: 'var(--corona-3)' }} />
          <stop offset="1" style={{ stopColor: 'var(--corona-4)' }} />
        </linearGradient>
      </defs>
    </svg>
  )
}
