import type { Couple } from './couples'
import type { SwapImpact, draftVerdict } from './draft'
import type { Shoutout } from './shoutouts'
import type { WeekendStat, dnfs, form, headToHead, mvp } from './stats'

export interface TeamRef {
  id: number
  name: string
  principal: string
  normalized: string
}

export interface RaceRef {
  id: number
  round: number
  name: string
  country: string
  location: string
  startDate: string
}

export interface ResultRow {
  raceId: number
  round: number
  constructorId: number | null
  driverId: number
  driverName: string
  finishPosition: number | null
  finishPoints: number
  gridPoints: number
  gridDifference: number
  isDnf: boolean
  driverNumber: number | null
  imageUrl: string | null
}

export interface PickRow {
  constructorId: number
  driverId: number
  driverName: string
  pickNumber: number
}

export interface SwapRow {
  constructorId: number
  outDriverId: number | null
  outDriverName: string | null
  inDriverId: number
  inDriverName: string
  createdAt: string
}

export interface WrappedInput {
  season: string
  teams: TeamRef[]
  races: RaceRef[]
  results: ResultRow[]
  picks: PickRow[]
  swaps: SwapRow[]
}

// ---------------------------------------------------------------------------
// Output types (what buildWrapped returns to the UI).
// ---------------------------------------------------------------------------

export type CardKind =
  | 'intro'
  | 'finish'
  | 'rivalry'
  | 'best'
  | 'worst'
  | 'form'
  | 'mvp'
  | 'draft'
  | 'places'
  | 'dnfs'
  | 'swaps'
  | 'arc'
  | 'shoutout'
  | 'outro'
  | 'league-intro'
  | 'league-order'
  | 'league-biggest'
  | 'couples'

export type H2H = ReturnType<typeof headToHead>

export interface TeamColors {
  primary: string
  secondary: string
  tertiary: string
  numberBackground: string
}

export interface TeamWrapped {
  team: TeamRef
  colors: TeamColors
  position: number
  points: number
  gapAhead: number | null
  gapBehind: number | null
  best: WeekendStat
  worst: WeekendStat
  mvp: ReturnType<typeof mvp>
  draft: ReturnType<typeof draftVerdict>
  placesGained: number
  dnfs: ReturnType<typeof dnfs>
  swaps: SwapImpact[]
  arc: number[]
  form: ReturnType<typeof form>
  leagueShare: number
  bestClimb: {
    driverName: string
    round: number
    from: number
    to: number
  } | null
  rivals: {
    ahead: { team: TeamRef; h2h: H2H } | null
    behind: { team: TeamRef; h2h: H2H } | null
  }
  copy: Partial<Record<CardKind, string>>
}

export interface WrappedData {
  season: string
  isComplete: boolean
  roundsCompleted: number
  // Real round numbers of the completed rounds, in order (cancelled rounds
  // are skipped), so every team's arc[i] belongs to arcRounds[i].
  arcRounds: number[]
  totalRounds: number
  teams: TeamWrapped[]
  // Teams grouped by principal last name; empty when nobody is paired.
  couples: Couple[]
  shoutouts: (Shoutout & { copy: string })[]
  league: {
    biggestWeekend: {
      teamId: number
      round: number
      raceName: string
      location: string
      points: number
    }
    totalPoints: number
    copy: Partial<Record<CardKind, string>>
  }
}
