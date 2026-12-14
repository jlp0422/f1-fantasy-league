import { describe, expect, it } from 'vitest'
import { readableInk } from '@/components/wrapped/Livery'

describe('readableInk', () => {
  it('uses dark ink on light colours', () => {
    expect(readableInk('#ffffff')).toBe('dark')
    expect(readableInk('#ffd460')).toBe('dark')
    expect(readableInk('#06d6a0')).toBe('dark')
  })

  it('uses light ink on dark colours', () => {
    expect(readableInk('#000000')).toBe('light')
    expect(readableInk('#1F2225')).toBe('light')
    expect(readableInk('#2d4059')).toBe('light')
  })

  it('accepts shorthand and unprefixed hex', () => {
    expect(readableInk('#fff')).toBe('dark')
    expect(readableInk('000')).toBe('light')
  })

  it('picks whichever ink has more contrast, not a 0.5 cut-off', () => {
    expect(readableInk('#ea5455')).toBe('dark')
    expect(readableInk('#ee964b')).toBe('dark')
    // Luminance crossover is about 0.179.
    expect(readableInk('#777777')).toBe('dark')
    expect(readableInk('#747474')).toBe('light')
  })

  it('falls back to light ink for unparseable colours', () => {
    expect(readableInk('not-a-colour')).toBe('light')
  })
})
