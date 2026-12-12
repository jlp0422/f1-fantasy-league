import { describe, expect, it } from 'vitest'
import { mapRows } from '../map'
import type { RawWrappedRows } from '../map'

const baseRows = (): RawWrappedRows => ({
  teams: [
    { id: 1, name: 'Red Bull Racing', team_principal: 'Alex' },
    { id: 2, name: 'Scuderia Ferrari!', team_principal: null },
  ],
  races: [
    {
      id: 11,
      name: 'Second',
      location: 'B',
      country: 'Bb',
      start_date: '2026-04-01',
      round_number: 2,
    },
    {
      id: 10,
      name: 'First',
      location: null,
      country: null,
      start_date: '2026-03-01',
      round_number: null,
    },
    {
      id: 12,
      name: null,
      location: 'C',
      country: 'Cc',
      start_date: '2026-05-01',
      round_number: null,
    },
  ],
  results: [
    {
      driver_id: 100,
      constructor_id: 1,
      finish_position: 0,
      finish_position_points: 0,
      grid_difference_points: 0,
      grid_difference: 0,
      is_dnf: false,
      race: { id: 10, round_number: null },
      driver: {
        id: 100,
        first_name: 'Max',
        last_name: 'Verstappen',
        number: 1,
        image_url: 'x.png',
      },
    },
    {
      driver_id: 101,
      constructor_id: null,
      finish_position: 3,
      finish_position_points: 15,
      grid_difference_points: 2,
      grid_difference: 2,
      is_dnf: null,
      race: { id: 11, round_number: 2 },
      driver: null,
    },
  ],
  picks: [
    {
      constructor_id: 1,
      driver_id: 100,
      pick_number: 1,
      driver: { id: 100, first_name: 'Max', last_name: 'Verstappen' },
    },
  ],
  swaps: [
    {
      constructor_id: 1,
      created_at: null,
      current: null,
      replacement: { id: 101, first_name: 'Lando', last_name: 'Norris' },
    },
    {
      constructor_id: 1,
      created_at: '2026-04-02T00:00:00Z',
      current: { id: 100, first_name: 'Max', last_name: 'Verstappen' },
      replacement: { id: 101, first_name: 'Lando', last_name: 'Norris' },
    },
  ],
})

describe('mapRows', () => {
  it('fills a null round_number with the start_date index', () => {
    const { races } = mapRows(baseRows(), '2026')
    const byId = Object.fromEntries(races.map((r) => [r.id, r]))
    expect(byId[10].round).toBe(1)
    expect(byId[11].round).toBe(2)
    expect(byId[12].round).toBe(3)
  })

  it('normalises null race text to empty strings', () => {
    const { races } = mapRows(baseRows(), '2026')
    const byId = Object.fromEntries(races.map((r) => [r.id, r]))
    expect(byId[10].location).toBe('')
    expect(byId[10].country).toBe('')
    expect(byId[12].name).toBe('')
  })

  it('maps finish_position 0 to isDnf true and uses the normalised round', () => {
    const { results } = mapRows(baseRows(), '2026')
    expect(results[0].isDnf).toBe(true)
    expect(results[0].round).toBe(1)
    expect(results[0].driverName).toBe('Max Verstappen')
    expect(results[0].driverNumber).toBe(1)
    expect(results[0].imageUrl).toBe('x.png')
    expect(results[1].isDnf).toBe(false)
  })

  it('keeps a null constructor_id null', () => {
    const { results } = mapRows(baseRows(), '2026')
    expect(results[1].constructorId).toBeNull()
    expect(results[1].driverNumber).toBeNull()
    expect(results[1].imageUrl).toBeNull()
  })

  it('maps a transaction with null current to a null out driver', () => {
    const { swaps } = mapRows(baseRows(), '2026')
    expect(swaps[0].outDriverName).toBeNull()
    expect(swaps[0].outDriverId).toBeNull()
    expect(swaps[0].createdAt).toBe('')
    expect(swaps[1].outDriverName).toBe('Max Verstappen')
    expect(swaps[1].outDriverId).toBe(100)
    expect(swaps[1].inDriverName).toBe('Lando Norris')
    expect(swaps[1].inDriverId).toBe(101)
  })

  it('maps teams and picks', () => {
    const input = mapRows(baseRows(), '2026')
    expect(input.season).toBe('2026')
    expect(input.teams[0]).toEqual({
      id: 1,
      name: 'Red Bull Racing',
      principal: 'Alex',
      normalized: 'red-bull-racing',
    })
    expect(input.teams[1].principal).toBe('')
    expect(input.teams[1].normalized).toBe('scuderia-ferrari')
    expect(input.picks[0]).toEqual({
      constructorId: 1,
      driverId: 100,
      driverName: 'Max Verstappen',
      pickNumber: 1,
    })
  })
})
