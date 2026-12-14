import { normalizeConstructorName } from '@/helpers/cars'
import { makeName } from '@/helpers/utils'
import type { Driver } from '@/types/Driver'
import type {
  PickRow,
  RaceRef,
  ResultRow,
  SwapRow,
  TeamRef,
  WrappedInput,
} from './types'

// Pure row normalisation: Supabase rows in, WrappedInput out. No stats here.

interface RawDriverName {
  first_name: string | null
  last_name: string | null
}

export interface RawTeam {
  id: number
  name: string
  team_principal: string | null
}

export interface RawRace {
  id: number
  name: string | null
  location: string | null
  country: string | null
  start_date: string
  round_number: number | null
}

export interface RawResult {
  driver_id: number | null
  constructor_id: number | null
  finish_position: number | null
  finish_position_points: number | null
  grid_difference_points: number | null
  grid_difference: number | null
  is_dnf: boolean | null
  race: { id: number; round_number?: number | null }
  driver:
    | (RawDriverName & {
        id: number
        number: number | null
        image_url: string | null
      })
    | null
}

export interface RawPick {
  constructor_id: number | null
  driver_id: number | null
  pick_number: number | null
  driver: (RawDriverName & { id: number }) | null
}

export interface RawSwap {
  constructor_id: number | null
  created_at: string | null
  current: (RawDriverName & { id: number }) | null
  replacement: (RawDriverName & { id: number }) | null
}

export interface RawWrappedRows {
  teams: RawTeam[]
  races: RawRace[]
  results: RawResult[]
  picks: RawPick[]
  swaps: RawSwap[]
}

const nameOf = (driver: RawDriverName | null | undefined): string =>
  driver ? makeName(driver as Driver) : ''

export const mapRows = (raw: RawWrappedRows, season: string): WrappedInput => {
  const teams: TeamRef[] = raw.teams.map((t) => ({
    id: t.id,
    name: t.name,
    principal: t.team_principal ?? '',
    normalized: normalizeConstructorName(t.name),
  }))

  const sortedRaces = [...raw.races].sort((a, b) =>
    a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0
  )
  const races: RaceRef[] = sortedRaces.map((r, index) => ({
    id: r.id,
    round: r.round_number ?? index + 1,
    name: r.name ?? '',
    country: r.country ?? '',
    location: r.location ?? '',
    startDate: r.start_date,
  }))
  const roundByRaceId = new Map(races.map((r) => [r.id, r.round]))

  const results: ResultRow[] = []
  raw.results.forEach((r) => {
    const driverId = r.driver_id ?? r.driver?.id
    const round = roundByRaceId.get(r.race.id)
    if (driverId == null || round === undefined) return
    results.push({
      raceId: r.race.id,
      round,
      constructorId: r.constructor_id,
      driverId,
      driverName: nameOf(r.driver),
      finishPosition: r.finish_position,
      finishPoints: r.finish_position_points ?? 0,
      gridPoints: r.grid_difference_points ?? 0,
      gridDifference: r.grid_difference ?? 0,
      isDnf:
        r.is_dnf === true ||
        r.finish_position === 0 ||
        r.finish_position === null,
      driverNumber: r.driver?.number ?? null,
      imageUrl: r.driver?.image_url ?? null,
    })
  })

  const picks: PickRow[] = []
  raw.picks.forEach((p) => {
    if (p.constructor_id == null || p.driver_id == null) return
    picks.push({
      constructorId: p.constructor_id,
      driverId: p.driver_id,
      driverName: nameOf(p.driver),
      pickNumber: p.pick_number ?? 0,
    })
  })

  const swaps: SwapRow[] = []
  raw.swaps.forEach((s) => {
    if (s.constructor_id == null || !s.replacement) return
    swaps.push({
      constructorId: s.constructor_id,
      outDriverId: s.current?.id ?? null,
      outDriverName: s.current ? nameOf(s.current) : null,
      inDriverId: s.replacement.id,
      inDriverName: nameOf(s.replacement),
      createdAt: s.created_at ?? '',
    })
  })

  return { season, teams, races, results, picks, swaps }
}
