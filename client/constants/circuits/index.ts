import { normalizeRaceLocation } from '@/helpers/cars'
import circuits2026 from './2026.json'

export interface CircuitOutline {
  // SVG path "M x y L x y ... Z" inside the viewBox.
  path: string
  // Start/finish point, in viewBox units.
  start: [number, number]
  viewBox: string
}

const OUTLINES: Record<string, Record<string, CircuitOutline>> = {
  // JSON infers `start` as number[]; the generator always writes [x, y].
  '2026': circuits2026 as unknown as Record<string, CircuitOutline>,
}

// The generated outline for a race location (e.g. "Mexico City"), or null
// when none exists for that season.
export const getCircuitOutline = (
  location: string,
  season: string | number
): CircuitOutline | null => {
  const outline = OUTLINES[String(season)]?.[normalizeRaceLocation(location)]
  return outline ?? null
}
