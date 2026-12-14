import { describe, expect, it } from 'vitest'
import { getCircuitOutline } from '../index'

describe('getCircuitOutline', () => {
  it('returns a closed path, start point and viewBox for a known circuit', () => {
    const outline = getCircuitOutline('shanghai', '2026')
    expect(outline).not.toBeNull()
    expect(outline?.path).toMatch(/^M-?\d/)
    expect(outline?.path.endsWith('Z')).toBe(true)
    expect(outline?.start).toHaveLength(2)
    expect(outline?.viewBox).toMatch(/^0 0 \d+ \d+$/)
  })

  it('resolves every 2026 race location except the cancelled Jeddah round', () => {
    const locations = [
      'Melbourne',
      'Shanghai',
      'Suzuka',
      'Sakhir',
      'Miami',
      'Montreal',
      'Monte Carlo',
      'Barcelona',
      'Spielberg',
      'Silverstone',
      'Spa',
      'Budapest',
      'Zandvoort',
      'Monza',
      'Madrid',
      'Baku',
      'Singapore',
      'Austin',
      'Mexico City',
      'São Paulo',
      'Las Vegas',
      'Lusail',
      'Abu Dhabi',
    ]
    for (const location of locations) {
      const outline = getCircuitOutline(location, '2026')
      expect(outline, location).not.toBeNull()
      expect(outline?.path.endsWith('Z')).toBe(true)
    }
    expect(getCircuitOutline('Monza', 2026)?.viewBox).toMatch(/^0 0 \d+ \d+$/)
  })

  it('returns null for an unknown circuit or season', () => {
    expect(getCircuitOutline('atlantis', '2026')).toBeNull()
    expect(getCircuitOutline('shanghai', '1999')).toBeNull()
  })

  it('normalises the location before looking it up', () => {
    const outline = getCircuitOutline('Shanghai', '2026')
    expect(outline).not.toBeNull()
    expect(outline).toEqual(getCircuitOutline('shanghai', 2026))
    expect(getCircuitOutline('  ', '2026')).toBeNull()
  })
})
