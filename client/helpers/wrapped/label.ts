import type { TeamRef } from './types'

// The first word of a principal's name, or '' when there is none.
export const principalFirstName = (principal: string): string =>
  principal.trim().split(/\s+/)[0] ?? ''

// "Turbo Team Racing (Jeremy)", or just the team name when the principal is
// empty.
export const teamLabel = (
  team: Pick<TeamRef, 'name' | 'principal'>
): string => {
  const first = principalFirstName(team.principal)
  return first === '' ? team.name : `${team.name} (${first})`
}
