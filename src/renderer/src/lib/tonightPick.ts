import { useEffect, useState } from 'react'
import { entriesWith, isTogether, localDate, nextOutEpisodeFor, nextSession, preferencesOf, withTogether } from '@core/library'
import { formatRuntime, plural } from '@core/format'
import { clock, episodeMinutes, fitTonight, startBy, tonight, type Evenings } from '@core/time'
import { episodeKey, type LibraryEntry, type TitleDetails } from '@core/types'
import { useApp } from '../store/app'
import { itemOf } from './item'
import { sessionLabel } from './together'
import { candidates, useReadyPicks } from '../components/HomeHero'
import { seasonId, usePremieres, usePremiereMode } from './premiere'
import type { Premiere } from '@core/premiere'

/** Tonight's pick's details from earlier visits to Home this session, by title key. */
const seenDetails = new Map<string, TitleDetails>()

export interface TonightPick {
  now: Date
  all: LibraryEntry[]
  picks: LibraryEntry[]
  pick: LibraryEntry | null
  details: TitleDetails | null
  isShow: boolean
  next: { season: number; episode: number } | null
  /** Minutes an episode (or the film) takes. */
  each: number
  /** Episodes that fit before bed (1 or 0 for a film). */
  fits: number
  /** Tonight's evenings, with an arranged time with someone counted. */
  ev: Evenings
  offNight: boolean
  /** "S2 E4 · start by 21:10 · 3 episodes fit before bed". */
  line: string
  verb: string
  withWho: string
  busy: boolean
  /** Goes up each time Tick it works (for the pop). */
  ticked: number
  tick(): Promise<void>
  skip(): void
  open(): void
  /** Phase 50: a premiere taking over Home today, and the others. */
  premiere: Premiere | null
  premieres: ReturnType<typeof usePremieres>
  shownPremieres: Premiere[]
  setPremiereKey(key: string): void
}

/** What Home suggests tonight, and how it fits the evening: shared by every look's Home. */
export function useTonightPick(): TonightPick {
  const library = useApp((s) => s.library)
  const { go, setLibrary } = useApp.getState()
  const [skipN, setSkip] = useState(0)
  const [stateDetails, setDetails] = useState<TitleDetails | null>(null)
  const [busy, setBusy] = useState(false)
  const [ticked, setTicked] = useState(0)
  const [now, setNow] = useState(() => new Date())
  const prefs = preferencesOf(library)
  const premieres = usePremieres(now)
  const [premiereKey, setPremiereKey] = useState<string | null>(null)
  const takeover = usePremiereMode((s) => s.mode === 'home')
  const shown = takeover ? premieres.list.filter((p) => !premieres.hidden(p)) : []
  const premiere = shown.find((p) => seasonId(p) === premiereKey) ?? shown[0] ?? null

  const all = entriesWith(library)
  // Watches with someone ("with Jack") are picks too, with that watch's own progress.
  const picks = useReadyPicks(withTogether(candidates(all, (library.watchSoon ?? []).map((r) => r.key)), library))
  const pick: LibraryEntry | null = picks.length ? picks[skipN % picks.length] : null

  // The time moves with the clock.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    // Coming back to Home shows the last answer straight away, so nothing flickers in.
    setDetails(pick ? (seenDetails.get(pick.key) ?? null) : null)
    if (!pick) return
    let live = true
    window.api.details(pick.type, pick.id).then((r) => {
      if (!r.ok) return
      seenDetails.set(r.value.data.key, r.value.data)
      if (live) setDetails(r.value.data)
    })
    return () => {
      live = false
    }
  }, [pick?.key])

  const details = stateDetails?.key === pick?.key ? stateDetails : pick ? (seenDetails.get(pick.key) ?? null) : null
  const isShow = pick?.type === 'tv'
  const next = details && isShow ? nextOutEpisodeFor(pick!, details, localDate(now)) : null
  const each = details ? (isShow ? episodeMinutes(details) : details.runtime || 120) : 45
  // Watching with someone at a time you've arranged: count from when it starts.
  const session = isTogether(pick) ? nextSession(pick.rewatches![pick.together.index], now) : null
  const from = session && session > now ? session : now
  const t = tonight(now, prefs)
  // An arranged time on a night you don't usually watch makes it a watching night.
  const ev = session && !t.slots.length ? { ...prefs, justTonight: { day: t.day, start: clock(from.getHours() * 60 + from.getMinutes()) } } : prefs
  const offNight = !tonight(now, ev).slots.length
  const fits = details ? (isShow ? fitTonight(from, ev, each) : fitTonight(from, ev, each) > 0 ? 1 : 0) : 0

  let line = ''
  if (pick && details && offNight) line = isShow && next ? `S${next.season} E${next.episode} · not a watching night` : `${formatRuntime(each)} · not a watching night`
  else if (pick && details) {
    if (isShow && next && session && session > now) line = `S${next.season} E${next.episode} · ${sessionLabel(session, now)} · ${fits ? `${plural(fits, 'episode')} ${fits === 1 ? 'fits' : 'fit'} before bed` : 'no time for one before bed'}`
    else if (isShow && next) line = `S${next.season} E${next.episode} · start by ${startBy(each, ev, now)} · ${fits ? `${plural(fits, 'episode')} ${fits === 1 ? 'fits' : 'fit'} before bed` : 'no time for one tonight'}`
    else if (isShow) line = 'All caught up'
    else line = `${formatRuntime(each)} · start by ${startBy(each, ev, now)} · ${fits ? 'fits before bed' : 'too long for what’s left of tonight'}`
  } else if (pick) line = pick.type === 'movie' ? 'Film' : 'Show'

  const tick = async (): Promise<void> => {
    if (!pick || !details || !next) return
    setBusy(true)
    try {
      const ep = [episodeKey(next.season, next.episode)]
      setLibrary(isTogether(pick) ? await window.api.tickWith(pick.key, pick.together.index, ep, true) : await window.api.setEpisodes(itemOf(details), ep, true))
      setTicked((n) => n + 1)
    } finally {
      setBusy(false)
    }
  }

  return {
    now,
    all,
    picks,
    pick,
    details,
    isShow,
    next,
    each,
    fits,
    ev,
    offNight,
    line,
    verb: pick?.status === 'watching' ? 'Pick up' : 'Start',
    withWho: isTogether(pick) ? ` with ${pick.together.who}` : '',
    busy,
    ticked,
    tick,
    skip: () => setSkip((n) => n + 1),
    open: () => {
      if (pick) go({ name: 'title', type: pick.type, id: pick.id })
    },
    premiere,
    premieres,
    shownPremieres: shown,
    setPremiereKey
  }
}
