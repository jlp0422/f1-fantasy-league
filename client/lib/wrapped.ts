import {
  constructorColumns,
  raceColumns,
  wrappedResultColumns,
} from '@/helpers/supabase'
import { mapRows } from '@/helpers/wrapped/map'
import type {
  RawPick,
  RawRace,
  RawResult,
  RawSwap,
  RawTeam,
} from '@/helpers/wrapped/map'
import type { WrappedInput } from '@/helpers/wrapped/types'
import { supabase } from '@/lib/database'

const pickColumns =
  'constructor_id, driver_id, pick_number, driver(id, first_name, last_name), constructor!inner(season!inner(year))'

const swapColumns =
  'constructor_id, created_at, current:current_driver_id(id, first_name, last_name), replacement:replacement_driver_id(id, first_name, last_name), season!inner(year)'

export const fetchWrappedInput = async (
  season: string
): Promise<WrappedInput> => {
  const [teams, races, results, picks, swaps] = await Promise.all([
    supabase
      .from('constructor')
      .select(constructorColumns)
      .eq('season.year', season)
      .returns<RawTeam[]>(),
    supabase
      .from('race')
      .select(`${raceColumns}, round_number`)
      .eq('season.year', season)
      .order('start_date', { ascending: true })
      .returns<RawRace[]>(),
    supabase
      .from('driver_race_result')
      .select(wrappedResultColumns)
      .eq('race.season.year', season)
      .order('id', { ascending: true })
      .limit(2000)
      .returns<RawResult[]>(),
    supabase
      .from('draft_selection')
      .select(pickColumns)
      .eq('constructor.season.year', season)
      .returns<RawPick[]>(),
    supabase
      .from('transaction')
      .select(swapColumns)
      .eq('season.year', season)
      .returns<RawSwap[]>(),
  ])

  const failed = [teams, races, results, picks, swaps].find((r) => r.error)
  if (failed?.error) throw new Error(failed.error.message)

  return mapRows(
    {
      teams: teams.data ?? [],
      races: races.data ?? [],
      results: results.data ?? [],
      picks: picks.data ?? [],
      swaps: swaps.data ?? [],
    },
    season
  )
}
