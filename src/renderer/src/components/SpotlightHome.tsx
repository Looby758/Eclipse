import { ChartNoAxesColumn, ChartNoAxesGantt, Check, Hourglass, Library, LibraryBig, ListChecks, Moon, Search, Settings, Sparkles } from 'lucide-react'
import { currentView, useApp, type View } from '../store/app'
import { useTonightPick } from '../lib/tonightPick'
import Poster from './Poster'
import TonightDial from './TonightDial'
import JustTonight from './JustTonight'
import HomeNotes from './HomeNotes'
import OnThisDay from './OnThisDay'
import { focusSearch } from './Dock'
import PremiereNight from './PremiereNight'
import { seasonId } from '../lib/premiere'
import Countdowns from './Countdowns'

const NAV: { view: View['name']; label: string; icon: typeof Moon }[] = [
  { view: 'home', label: 'Tonight', icon: Moon },
  { view: 'library', label: 'Library', icon: Library },
  { view: 'soon', label: 'Soon', icon: Hourglass },
  { view: 'lists', label: 'Lists', icon: ListChecks },
  { view: 'shelf', label: 'Shelf', icon: LibraryBig },
  { view: 'timeline', label: 'Timeline', icon: ChartNoAxesGantt },
  { view: 'stats', label: 'Stats', icon: ChartNoAxesColumn }
]

/** Spotlight's navigation: small glass pills in the top right (Home and the Spotlight title page). */
export function Pills(): React.JSX.Element {
  const go = useApp((s) => s.go)
  const here = useApp((s) => currentView(s).name)
  return (
    <nav className="spot-pills" aria-label="Main">
      {NAV.map(({ view, label, icon: Icon }) => (
        <button key={view} className={`spot-pill ${view === here || (view === 'lists' && here === 'list') ? 'on' : ''}`} onClick={() => go({ name: view } as View)}>
          <Icon size={17} /> {label}
        </button>
      ))}
      <button className="spot-pill icon" aria-label="Search" title={window.api.platform === 'mac' ? 'Search (⌘K)' : 'Search (Ctrl K)'} onClick={focusSearch}>
        <Search size={17} />
      </button>
      <button className="spot-pill icon" aria-label="Settings" title={window.api.platform === 'mac' ? 'Settings (⌘,)' : 'Settings (Ctrl ,)'} onClick={() => go({ name: 'settings' })}>
        <Settings size={17} />
      </button>
    </nav>
  )
}

/**
 * The Home column: the Home cards in a column on the right, always open and untitled, so whatever needs you
 * (did you watch this, add this show, watching together) is there when you come back. The column
 * hides itself when every card is empty, and the dial moves back to the middle (see app.css).
 */
function HomeColumn(): React.JSX.Element {
  return (
    <aside className="spot-waiting" aria-label="Home items">
      <Countdowns />
      <HomeNotes />
      <OnThisDay />
    </aside>
  )
}

/** The new Home (Phase 34): tonight's pick inside the Tonight dial, over drifting rows of posters. */
export default function SpotlightHome(): React.JSX.Element {
  const { now, all, picks, pick, isShow, next, details, each, fits, ev, line, verb, withWho, busy, ticked, tick, skip, open, premiere, premieres, shownPremieres: shown, setPremiereKey } = useTonightPick()

  return (
    <div className="spotlight">
      <div className="spot-pool" aria-hidden />
      <Pills />

      {premiere ? (
        <PremiereNight
          key={seasonId(premiere)}
          premiere={premiere}
          info={premieres.info[premiere.item.key]}
          others={shown.filter((p) => p !== premiere)}
          onSwitch={(p) => setPremiereKey(seasonId(p))}
          onHide={() => premieres.hide(premiere)}
          onSetTime={(t) => premieres.setTime(premiere, t)}
        />
      ) : (
        <div className="spot-center">
          <TonightDial evenings={ev} minutesEach={each} count={pick ? fits : 0} now={now}>
            {pick ? (
              <button className="spot-poster" onClick={open} aria-label={`Open ${pick.title.name}`}>
                <Poster path={pick.title.posterPath} type={pick.type} id={pick.id} name={pick.title.name} size="w342" />
              </button>
            ) : (
              <Sparkles size={40} className="spot-empty-icon" />
            )}
          </TonightDial>

          <div className="spot-under">
            {pick ? (
              <>
                <h1>
                  {verb} {pick.title.name}
                  {withWho}?
                </h1>
                <p>{line}</p>
                <div className="spot-btns">
                  {isShow && next ? (
                    <button
                      className="spot-btn pri"
                      disabled={busy || !details}
                      onClick={tick}
                    >
                      <Check key={ticked} size={17} className={ticked ? 'tick-pop' : ''} /> Tick it
                    </button>
                  ) : (
                    <button className="spot-btn pri" onClick={open}>
                      Open it
                    </button>
                  )}
                  {picks.length > 1 && (
                    <button className="spot-btn" onClick={skip}>
                      Something else
                    </button>
                  )}
                </div>
                <JustTonight now={now} />
              </>
            ) : (
              <>
                <h1>Find something to watch</h1>
                <p>{all.length ? 'Nothing on your watchlist or in progress right now.' : 'Search for a film or show, open it and give it a status.'}</p>
                <div className="spot-btns">
                  <button className="spot-btn pri" onClick={focusSearch}>
                    <Search size={17} /> Search
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <HomeColumn />
    </div>
  )
}
