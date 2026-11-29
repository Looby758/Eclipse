import { Check, Search, Shuffle } from 'lucide-react'
import { useRef } from 'react'
import { activeEntry, localDate, nextEpisodeFor } from '@core/library'
import { formatHours } from '@core/time'
import { lastWatched } from '@core/find'
import { daysBetween } from '@core/finale'
import { sinceLabel } from '@core/format'
import { imageUrl } from '@core/tmdb'
import { showCount } from '@core/universe'
import { useApp } from '../store/app'
import { useTonightPick } from '../lib/tonightPick'
import { useOnTheGo } from '../lib/watching'
import { seasonId } from '../lib/premiere'
import { calmMotion } from '../lib/look'
import { focusSearch } from './Dock'
import OrbitRing from './OrbitRing'
import JustTonight from './JustTonight'
import PremiereNight from './PremiereNight'
import Countdowns from './Countdowns'
import HomeNotes from './HomeNotes'
import OnThisDay from './OnThisDay'
import { HomeCredit } from './Credits'

const dayLine = (now: Date): string => now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/** A ring of points, one per episode, lit up to where you are (Totality's tick ring). */
function EpisodeRing({ seen, total, minutesLeft, size = 96 }: { seen: number; total: number; minutesLeft: number; size?: number }): React.JSX.Element {
  const r = size / 2 - 8
  const c = 2 * Math.PI * r
  const mid = size / 2
  const dots = total > 0 && total <= 60 ? total : 0
  return (
    <div className="ep-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle className="orbit-ring-track" cx={mid} cy={mid} r={r} strokeWidth={3} />
        {total > 0 && <circle className="orbit-ring-arc" cx={mid} cy={mid} r={r} strokeWidth={3} transform={`rotate(-90 ${mid} ${mid})`} style={{ '--c': c, strokeDasharray: c, strokeDashoffset: c * (1 - seen / total) } as React.CSSProperties} />}
      </svg>
      {Array.from({ length: dots }, (_, i) => {
        const a = ((-90 + (360 * i) / dots) * Math.PI) / 180
        return <i key={i} className={`ep-pt ${i < seen ? 'on' : i === seen ? 'nx' : ''}`} style={{ left: mid + Math.cos(a) * (mid - 1.5), top: mid + Math.sin(a) * (mid - 1.5), animationDelay: `${300 + i * 25}ms` }} />
      })}
      <b>
        {seen}
        <small>/{total}</small>
      </b>
      {minutesLeft > 0 && <span className="ep-ring-left">{formatHours(minutesLeft)} left</span>}
    </div>
  )
}

/** Sends a ring of corona light out from a button (Totality's shockwave). */
export function shockwave(from: HTMLElement | null): void {
  if (!from || calmMotion()) return
  const r = from.getBoundingClientRect()
  const w = document.createElement('i')
  w.className = 'shockwave'
  w.style.left = `${r.left + r.width / 2}px`
  w.style.top = `${r.top + r.height / 2}px`
  document.body.append(w)
  w.addEventListener('animationend', () => w.remove())
}

/** Lit Room's and Orbit Rail's Home: tonight in one card, then your shows as a table, with the Home cards beside them. */
export default function LitHome(): React.JSX.Element {
  const t = useTonightPick()
  const { pick, details, isShow, next, picks, all, now } = t
  const go = useApp((s) => s.go)
  const onTheGo = useOnTheGo()
  const tickBtn = useRef<HTMLButtonElement>(null)
  const today = localDate(now)
  const count = pick && details && isShow ? showCount(details, activeEntry(pick), today) : null
  const still = imageUrl(useApp((s) => (pick ? s.library.backdrops?.[pick.key] : undefined)) ?? details?.backdropPath, 'w780')

  return (
    <div className="lit-home pane-scroll">
      <div className="lit-head">
        <h1>Tonight</h1>
        <span className="lit-crumb">{dayLine(now)}</span>
      </div>

      {t.premiere ? (
        <div className="lit-premiere">
          <PremiereNight
            key={seasonId(t.premiere)}
            premiere={t.premiere}
            info={t.premieres.info[t.premiere.item.key]}
            others={t.shownPremieres.filter((p) => p !== t.premiere)}
            onSwitch={(p) => t.setPremiereKey(seasonId(p))}
            onHide={() => t.premieres.hide(t.premiere!)}
            onSetTime={(time) => t.premieres.setTime(t.premiere!, time)}
          />
        </div>
      ) : pick ? (
        <section className="tonight-card">
          <button className="tonight-still" onClick={t.open} aria-label={`Open ${pick.title.name}`}>
            {still ? <img src={still} alt="" draggable={false} /> : <span className="tonight-still-empty" />}
          </button>
          <div className="tonight-text">
            <small>Tonight’s pick</small>
            <h2>
              {t.verb} {pick.title.name}
              {t.withWho}?
            </h2>
            <p>{t.line}</p>
            <div className="tonight-acts">
              {isShow && next ? (
                <button
                  ref={tickBtn}
                  className="btn primary corona-btn"
                  disabled={t.busy || !details}
                  onClick={async () => {
                    await t.tick()
                    shockwave(tickBtn.current)
                  }}
                >
                  <Check key={t.ticked} size={16} className={t.ticked ? 'tick-pop' : ''} /> Tick it
                </button>
              ) : (
                <button className="btn primary corona-btn" onClick={t.open}>
                  Open it
                </button>
              )}
              {picks.length > 1 && (
                <button className="btn glass" onClick={t.skip}>
                  <Shuffle size={15} /> Something else
                </button>
              )}
              {isShow && next && (
                <button className="btn glass" onClick={t.open}>
                  Open
                </button>
              )}
            </div>
            <JustTonight now={now} compact />
          </div>
          {count && count.total > 0 && (
            <div className="tonight-ring">
              <EpisodeRing seen={count.seen} total={count.total} minutesLeft={count.minutesLeft} />
            </div>
          )}
        </section>
      ) : (
        <section className="tonight-card empty">
          <div className="tonight-text">
            <small>Tonight</small>
            <h2>Find something to watch</h2>
            <p>{all.length ? 'Nothing on your watchlist or in progress right now.' : 'Search for a film or show, open it and give it a status. It’ll show up here.'}</p>
            <div className="tonight-acts">
              <button className="btn primary corona-btn" onClick={focusSearch}>
                <Search size={16} /> Search
              </button>
              {all.length > 0 && (
                <button className="btn glass" onClick={() => go({ name: 'library' })}>
                  Your library
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="lit-cols">
        <div className="lit-main">
          {onTheGo.length > 0 && (
            <>
              <div className="lit-sec">
                On the go <span>{onTheGo.length}</span>
              </div>
              <table className="lit-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Next</th>
                    <th>Progress</th>
                    <th>Left</th>
                    <th>Last watched</th>
                  </tr>
                </thead>
                <tbody>
                  {onTheGo.map((o) => {
                    const nx = o.details && o.entry.type === 'tv' ? nextEpisodeFor(activeEntry(o.entry), o.details.seasons) : null
                    const last = lastWatched(o.entry)
                    return (
                      <tr key={o.entry.key} className={pick?.key === o.entry.key ? 'sel' : ''} onClick={() => go({ name: 'title', type: o.entry.type, id: o.entry.id })}>
                        <td>
                          <span className="lit-tt">
                            <OrbitRing entry={o.entry} share={o.share} size={30} />
                            {o.entry.title.name}
                          </span>
                        </td>
                        <td className="mono">{nx ? `S${nx.season} E${nx.episode}` : o.entry.type === 'movie' ? 'Film' : '–'}</td>
                        <td>
                          {o.total > 0 && (
                            <span className="lit-pb">
                              <span className="lit-bar">
                                <i style={{ width: `${Math.round(o.share * 1000) / 10}%` }} />
                              </span>
                              <span className="mono">
                                {o.seen}/{o.total}
                              </span>
                            </span>
                          )}
                        </td>
                        <td className="mono">{o.minutesLeft > 0 ? formatHours(o.minutesLeft) : ''}</td>
                        <td className="muted">{last ? sinceLabel(Math.max(0, daysBetween(last, today))) : ''}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
        <aside className="lit-side" aria-label="Home items">
          <Countdowns />
          <HomeNotes />
          <OnThisDay />
        </aside>
      </div>
      <HomeCredit />
    </div>
  )
}
