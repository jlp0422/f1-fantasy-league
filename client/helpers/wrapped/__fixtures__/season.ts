import type {
  PickRow,
  RaceRef,
  ResultRow,
  SwapRow,
  TeamRef,
  WrappedInput,
} from '../types'

// Deterministic test data for the season wrapped helpers. No randomness.

const SEASON = '2026'

const RACE_POOL = [
  {
    name: 'Australian Grand Prix',
    country: 'Australia',
    location: 'Melbourne',
  },
  { name: 'Chinese Grand Prix', country: 'China', location: 'Shanghai' },
  { name: 'Japanese Grand Prix', country: 'Japan', location: 'Suzuka' },
  { name: 'Monaco Grand Prix', country: 'Monaco', location: 'Monaco' },
  { name: 'Spanish Grand Prix', country: 'Spain', location: 'Barcelona' },
  {
    name: 'British Grand Prix',
    country: 'United Kingdom',
    location: 'Silverstone',
  },
  {
    name: 'Belgian Grand Prix',
    country: 'Belgium',
    location: 'Spa-Francorchamps',
  },
  { name: 'Italian Grand Prix', country: 'Italy', location: 'Monza' },
  { name: 'Singapore Grand Prix', country: 'Singapore', location: 'Singapore' },
  {
    name: 'United States Grand Prix',
    country: 'United States',
    location: 'Austin',
  },
  { name: 'Mexican Grand Prix', country: 'Mexico', location: 'Mexico City' },
  {
    name: 'Abu Dhabi Grand Prix',
    country: 'United Arab Emirates',
    location: 'Abu Dhabi',
  },
]

// Races are two weeks apart, starting 2026-03-01.
const raceStartDate = (round: number): string =>
  new Date(Date.UTC(2026, 2, 1 + (round - 1) * 14)).toISOString().slice(0, 10)

const makeRaces = (count: number): RaceRef[] =>
  Array.from({ length: count }, (_, i) => {
    const round = i + 1
    const pool = RACE_POOL[i % RACE_POOL.length]
    return { id: round, round, startDate: raceStartDate(round), ...pool }
  })

// 20 points for P1 down to 1 point for P20, nothing below that.
const finishPointsFor = (position: number): number => Math.max(0, 21 - position)

const gridPointsFor = (gridDifference: number): number =>
  gridDifference > 0 ? gridDifference / 2 : 0

interface ResultSpec {
  round: number
  constructorId: number | null
  driverId: number
  driverName: string
  finishPosition: number // 0 means DNF
  gridDifference: number
}

const toResultRow = (spec: ResultSpec): ResultRow => {
  const isDnf = spec.finishPosition === 0
  const gridDifference = isDnf ? 0 : spec.gridDifference
  return {
    raceId: spec.round,
    round: spec.round,
    constructorId: spec.constructorId,
    driverId: spec.driverId,
    driverName: spec.driverName,
    finishPosition: spec.finishPosition,
    finishPoints: isDnf ? 0 : finishPointsFor(spec.finishPosition),
    gridPoints: isDnf ? 0 : gridPointsFor(gridDifference),
    gridDifference,
    isDnf,
    driverNumber: spec.driverId,
    imageUrl: null,
  }
}

// ---------------------------------------------------------------------------
// makeFixture: 4 teams, 3 races, results for rounds 1-2 only, one swap.
// ---------------------------------------------------------------------------

const FIXTURE_TEAMS: TeamRef[] = [
  {
    id: 1,
    name: 'Red Bull',
    principal: 'Laurent Mekies',
    normalized: 'redbull',
  },
  { id: 2, name: 'Ferrari', principal: 'Fred Vasseur', normalized: 'ferrari' },
  { id: 3, name: 'McLaren', principal: 'Andrea Stella', normalized: 'mclaren' },
  { id: 4, name: 'Mercedes', principal: 'Toto Wolff', normalized: 'mercedes' },
]

const FIXTURE_DRIVERS: Record<number, string> = {
  1: 'Max Verstappen',
  2: 'Isack Hadjar',
  3: 'Charles Leclerc',
  4: 'Lance Stroll',
  5: 'Lando Norris',
  6: 'Oscar Piastri',
  7: 'George Russell',
  8: 'Kimi Antonelli',
  9: 'Alex Albon',
}

// driverId -> constructorId at the start of the season.
const FIXTURE_DRIVER_TEAM: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 2,
  5: 3,
  6: 3,
  7: 4,
  8: 4,
}

// driverId -> [finishPosition, gridDifference] per round. Position 0 is a DNF.
const FIXTURE_ROUNDS: Record<number, Record<number, [number, number]>> = {
  1: {
    1: [2, 1],
    2: [1, 2],
    3: [4, -1],
    4: [3, 0],
    5: [6, 3],
    6: [0, 0], // DNF
    7: [5, -2],
    8: [7, 4],
  },
  2: {
    1: [1, 1],
    2: [3, -1],
    3: [2, 2],
    4: [5, 0],
    5: [4, 1],
    6: [7, 3],
    7: [6, 0],
    8: [9, -3],
    9: [8, 2],
  },
}

const buildFixtureResults = (): ResultRow[] => {
  const rows: ResultRow[] = []
  for (const round of [1, 2]) {
    for (let driverId = 1; driverId <= 9; driverId++) {
      // Albon only joins team 2 after the swap, so he has no round 1 result.
      if (driverId === 9 && round < 2) continue
      const [finishPosition, gridDifference] = FIXTURE_ROUNDS[round][driverId]
      let constructorId: number | null = FIXTURE_DRIVER_TEAM[driverId] ?? 2
      // Stroll was swapped out of team 2 before round 2.
      if (driverId === 4 && round >= 2) constructorId = null
      rows.push(
        toResultRow({
          round,
          constructorId,
          driverId,
          driverName: FIXTURE_DRIVERS[driverId],
          finishPosition,
          gridDifference,
        })
      )
    }
  }
  return rows
}

const buildFixturePicks = (): PickRow[] =>
  [1, 2, 3, 4, 5, 6, 7, 8].map((driverId) => ({
    constructorId: FIXTURE_DRIVER_TEAM[driverId],
    driverId,
    driverName: FIXTURE_DRIVERS[driverId],
    pickNumber: driverId,
  }))

const FIXTURE_SWAPS: SwapRow[] = [
  {
    constructorId: 2,
    outDriverId: 4,
    outDriverName: 'Lance Stroll',
    inDriverId: 9,
    inDriverName: 'Alex Albon',
    // After round 1 (2026-03-01) and before round 2 (2026-03-15).
    createdAt: '2026-03-08T12:00:00.000Z',
  },
]

export const makeFixture = (
  overrides: Partial<WrappedInput> = {}
): WrappedInput => ({
  season: SEASON,
  teams: FIXTURE_TEAMS.map((t) => ({ ...t })),
  races: makeRaces(3),
  results: buildFixtureResults(),
  picks: buildFixturePicks(),
  swaps: FIXTURE_SWAPS.map((s) => ({ ...s })),
  ...overrides,
})

// ---------------------------------------------------------------------------
// makeLeague: n teams x 2 drivers, `rounds` completed races, one swap (team 1).
// ---------------------------------------------------------------------------

export interface LeagueOptions {
  noDnfs?: boolean
}

export const makeLeague = (
  n: number,
  rounds = 6,
  opts: LeagueOptions = {}
): WrappedInput => {
  const driverCount = 2 * n
  const reserveId = driverCount + 1
  const driverName = (id: number) => `Driver ${id}`

  const teams: TeamRef[] = Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    principal: `Principal ${i + 1}`,
    normalized: `team${i + 1}`,
  }))

  // Team i owns drivers 2i-1 and 2i, picked as consecutive picks.
  const picks: PickRow[] = Array.from({ length: driverCount }, (_, i) => ({
    constructorId: Math.floor(i / 2) + 1,
    driverId: i + 1,
    driverName: driverName(i + 1),
    pickNumber: i + 1,
  }))

  // Team 1 swaps driver 1 for the reserve between round 1 and round 2.
  const swaps: SwapRow[] = [
    {
      constructorId: 1,
      outDriverId: 1,
      outDriverName: driverName(1),
      inDriverId: reserveId,
      inDriverName: driverName(reserveId),
      createdAt: '2026-03-08T12:00:00.000Z',
    },
  ]

  // Finishing order each round: a fixed strength per team plus a small
  // deterministic wobble, so team totals and consistency differ. Team 1 is
  // third-weakest and teams 2 and 3 are the weakest, so with 12 or more teams
  // the bottom of the table is not also the best-drafted or most consistent.
  const strength = (driverId: number, round: number): number =>
    ((Math.ceil(driverId / 2) - 1 + n - 3) % n) * 2 +
    (driverId % 2) +
    ((driverId * 11 + round * 5) % 5) * 2
  const finishOrder = (round: number): number[] =>
    Array.from({ length: driverCount }, (_, i) => i + 1).sort(
      (a, b) => strength(a, round) - strength(b, round) || a - b
    )

  const results: ResultRow[] = []
  for (let round = 1; round <= rounds; round++) {
    for (let driverId = 1; driverId <= driverCount; driverId++) {
      const finishPosition = finishOrder(round).indexOf(driverId) + 1
      const dnf = !opts.noDnfs && (driverId * 5 + round * 3) % 11 === 0
      const swappedOut = driverId === 1 && round >= 2
      results.push(
        toResultRow({
          round,
          constructorId: swappedOut ? null : Math.ceil(driverId / 2),
          driverId,
          driverName: driverName(driverId),
          finishPosition: dnf ? 0 : finishPosition,
          gridDifference: ((driverId + 2 * round) % 7) - 2,
        })
      )
    }
    if (round >= 2) {
      // The reserve always finishes just behind the field.
      results.push(
        toResultRow({
          round,
          constructorId: 1,
          driverId: reserveId,
          driverName: driverName(reserveId),
          finishPosition: driverCount + 1,
          gridDifference: round % 3,
        })
      )
    }
  }

  return {
    season: SEASON,
    teams,
    races: makeRaces(rounds),
    results,
    picks,
    swaps,
  }
}
