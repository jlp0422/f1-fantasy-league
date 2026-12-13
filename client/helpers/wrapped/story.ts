import type { CardKind, WrappedData, TeamWrapped } from './types'

export interface StoryCard {
  kind: CardKind
  shoutoutIndex?: number
}

const shoutoutCards = (data: WrappedData): StoryCard[] =>
  data.shoutouts.map((_, i) => ({ kind: 'shoutout', shoutoutIndex: i }))

// The couples card is only worth showing when someone is paired.
const couplesCard = (data: WrappedData): StoryCard[] =>
  data.couples.length > 0 ? [{ kind: 'couples' }] : []

export const buildSequence = (
  team: TeamWrapped,
  data: WrappedData
): StoryCard[] => {
  const cards: StoryCard[] = [{ kind: 'intro' }, { kind: 'finish' }]
  if (team.rivals.ahead || team.rivals.behind) cards.push({ kind: 'rivalry' })
  cards.push(
    { kind: 'best' },
    { kind: 'worst' },
    { kind: 'form' },
    { kind: 'mvp' }
  )
  if (team.draft.steal !== null || team.draft.bust !== null) {
    cards.push({ kind: 'draft' })
  }
  cards.push({ kind: 'places' }, { kind: 'dnfs' })
  if (team.swaps.length > 0) cards.push({ kind: 'swaps' })
  cards.push({ kind: 'arc' }, ...couplesCard(data), ...shoutoutCards(data), {
    kind: 'outro',
  })
  return cards
}

export const buildLeagueSequence = (data: WrappedData): StoryCard[] => [
  { kind: 'league-intro' },
  { kind: 'league-order' },
  { kind: 'league-biggest' },
  ...couplesCard(data),
  ...shoutoutCards(data),
  { kind: 'outro' },
]

export type StoryAction =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; index: number }

// `direction` is the way the last move went, so the player can slide the new
// card in from the matching side.
export type StoryDirection = 'forward' | 'back'

export interface StoryState {
  index: number
  direction: StoryDirection
}

export type Selection = number | 'league'

const clamp = (index: number, total: number): number =>
  Math.max(0, Math.min(index, Math.max(total - 1, 0)))

const move = (state: StoryState, target: number, total: number): StoryState => {
  const index = clamp(target, total)
  if (index === state.index) return state
  return { index, direction: index > state.index ? 'forward' : 'back' }
}

export const storyReducer = (
  state: StoryState,
  action: StoryAction,
  total: number
): StoryState => {
  switch (action.type) {
    case 'next':
      return move(state, state.index + 1, total)
    case 'prev':
      return move(state, state.index - 1, total)
    case 'goto':
      return move(state, action.index, total)
  }
}

export const resolveInitialTeam = (
  stored: string | null,
  season: string,
  teamIds: number[]
): number | null => {
  if (!stored) return null
  try {
    const parsed: unknown = JSON.parse(stored)
    if (typeof parsed !== 'object' || parsed === null) return null
    const entry = (parsed as Record<string, unknown>)[season]
    if (typeof entry !== 'object' || entry === null) return null
    const id = (entry as { id?: unknown }).id
    if (typeof id !== 'number') return null
    return teamIds.includes(id) ? id : null
  } catch {
    return null
  }
}

const words = (name: string): string[] =>
  name
    .replace(/^the\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

const prefixCode = (name: string): string =>
  (words(name)[0] ?? '').slice(0, 3).toUpperCase()

const initialsCode = (name: string): string =>
  words(name)
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

const groupByCode = (
  names: string[],
  codeOf: (name: string) => string
): Map<string, string[]> => {
  const groups = new Map<string, string[]>()
  for (const name of names) {
    const code = codeOf(name)
    groups.set(code, [...(groups.get(code) ?? []), name])
  }
  return groups
}

export const teamCodes = (names: string[]): Record<string, string> => {
  const unique = [...new Set(names)]
  const result: Record<string, string> = {}
  for (const [, group] of groupByCode(unique, prefixCode)) {
    if (group.length === 1) {
      result[group[0]] = prefixCode(group[0])
      continue
    }
    for (const [initials, sub] of groupByCode(group, initialsCode)) {
      sub.forEach((name, i) => {
        result[name] = sub.length === 1 ? initials : `${initials}${i + 1}`
      })
    }
  }
  return result
}

export interface TowerRow {
  pos: number
  code: string
  color: string
  points: number
  gap: string
  isSelf: boolean
}

export const towerRows = (
  data: WrappedData,
  selectedId: number
): TowerRow[] => {
  const codes = teamCodes(data.teams.map((t) => t.team.name))
  const toRow = (t: TeamWrapped, i: number): TowerRow => ({
    pos: t.position,
    code: codes[t.team.name],
    color: t.colors.primary,
    points: t.points,
    gap: i === 0 ? 'LEADER' : `+${data.teams[i - 1].points - t.points}`,
    isSelf: t.team.id === selectedId,
  })
  const rows = data.teams.map(toRow)
  const at = data.teams.findIndex((t) => t.team.id === selectedId)
  if (at === -1) return rows.slice(0, 3)
  return rows.slice(Math.max(at - 1, 0), at + 2)
}
