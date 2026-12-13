import { describe, expect, it } from 'vitest'
import { principalFirstName, teamLabel } from '../label'

describe('teamLabel', () => {
  it('adds the principal first name', () => {
    expect(
      teamLabel({ name: 'Turbo Team Racing', principal: 'Jeremy Philipson' })
    ).toBe('Turbo Team Racing (Jeremy)')
  })
  it('uses the whole principal when it is one word', () => {
    expect(teamLabel({ name: 'Foo', principal: ' Sam ' })).toBe('Foo (Sam)')
  })
  it('is just the team name when the principal is empty or blank', () => {
    expect(teamLabel({ name: 'Foo', principal: '' })).toBe('Foo')
    expect(teamLabel({ name: 'Foo', principal: '   ' })).toBe('Foo')
  })
  it('takes the first word of a principal name', () => {
    expect(principalFirstName('Ann Marie Lee')).toBe('Ann')
    expect(principalFirstName('')).toBe('')
  })
})
