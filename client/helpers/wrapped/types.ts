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
