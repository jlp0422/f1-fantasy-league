import type { DnfEntry } from './stats'

// The retirements card has room for about this many rows at 844 logical px.
export const MAX_RETIREMENT_ROWS = 6

export interface RetirementRow {
  // 'single': one DNF. 'driver': several DNFs by one driver, grouped.
  kind: 'single' | 'driver'
  driverName: string
  // Rounds in order, e.g. [4, 9, 15].
  rounds: number[]
  // Only on single rows.
  location: string
  // Holds the team's costliest retirement.
  costliest: boolean
}

export interface RetirementSummary {
  rows: RetirementRow[]
  // DNFs not shown, when even the grouped list is too long.
  hiddenDnfs: number
}

// One row per DNF (ordered by round) when they fit. Otherwise one row per
// driver ("Albon x3: R4, R9, R15"), most DNFs first, then earliest. If that is
// still too long, the top rows are kept and the rest are counted.
export const summariseRetirements = (
  list: DnfEntry[],
  costliest: { round: number; driverName: string } | null,
  maxRows = MAX_RETIREMENT_ROWS
): RetirementSummary => {
  const isCostliest = (e: DnfEntry) =>
    costliest !== null &&
    e.round === costliest.round &&
    e.driverName === costliest.driverName

  if (list.length <= maxRows) {
    return {
      rows: list.map((e) => ({
        kind: 'single',
        driverName: e.driverName,
        rounds: [e.round],
        location: e.location,
        costliest: isCostliest(e),
      })),
      hiddenDnfs: 0,
    }
  }

  const byDriver = new Map<string, DnfEntry[]>()
  for (const e of list) {
    byDriver.set(e.driverName, [...(byDriver.get(e.driverName) ?? []), e])
  }
  const grouped: RetirementRow[] = [...byDriver.entries()]
    .map(([driverName, entries]) => ({
      kind: 'driver' as const,
      driverName,
      rounds: entries.map((e) => e.round),
      location: '',
      costliest: entries.some(isCostliest),
    }))
    .sort(
      (a, b) =>
        b.rounds.length - a.rounds.length ||
        a.rounds[0] - b.rounds[0] ||
        a.driverName.localeCompare(b.driverName)
    )

  if (grouped.length <= maxRows) return { rows: grouped, hiddenDnfs: 0 }
  // Keep the costliest driver in view even if it ranks low.
  const kept = grouped.slice(0, maxRows - 1)
  const rows = kept.some((r) => r.costliest)
    ? kept
    : [
        ...kept.slice(0, -1),
        grouped.find((r) => r.costliest) ?? kept[kept.length - 1],
      ]
  const shown = rows.reduce((n, r) => n + r.rounds.length, 0)
  return { rows, hiddenDnfs: list.length - shown }
}

// "R4 R9 R15", or the first few plus a count ("R1 R2 R7 R9 +5") so a driver
// with many DNFs still fits the row.
export const formatRounds = (rounds: number[], max = 4): string => {
  const shown = rounds.slice(0, max).map((n) => `R${n}`)
  const rest = rounds.length - shown.length
  return rest > 0 ? `${shown.join(' ')} +${rest}` : shown.join(' ')
}
