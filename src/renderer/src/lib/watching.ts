import { activeEntry, entriesWith, localDate } from '@core/library'
import { showCount } from '@core/universe'
import type { LibraryEntry, TitleDetails } from '@core/types'
import { useApp } from '../store/app'
import { useDetailsMany } from './availability'

export interface OnTheGo {
  entry: LibraryEntry
  details: TitleDetails | undefined
  seen: number
  total: number
  /** 0 to 1. */
  share: number
  minutesLeft: number
}

/** The shows you're part-way through, latest first, with how far through each one you are. */
export function useOnTheGo(limit = 50): OnTheGo[] {
  const library = useApp((s) => s.library)
  const watching = entriesWith(library, 'watching')
    .slice()
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    .slice(0, limit)
  const keys = watching.filter((e) => e.type === 'tv').map((e) => e.key)
  const { map } = useDetailsMany(keys, keys.length > 0)
  const today = localDate(new Date())
  return watching.map((e) => {
    const d = map[e.key]
    const c = d ? showCount(d, activeEntry(e), today) : null
    return { entry: e, details: d, seen: c?.seen ?? 0, total: c?.total ?? 0, share: c && c.total ? c.seen / c.total : 0, minutesLeft: c?.minutesLeft ?? 0 }
  })
}
