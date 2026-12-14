import { createElement } from 'react'
import type { ReactElement } from 'react'
import type { CardKind, TeamWrapped, WrappedData } from '@/helpers/wrapped'
import type { Ink } from '../Livery'
import ArcCard from './ArcCard'
import BestCard from './BestCard'
import CouplesCard from './CouplesCard'
import DnfsCard from './DnfsCard'
import DraftCard from './DraftCard'
import FinishCard from './FinishCard'
import FormCard from './FormCard'
import IntroCard from './IntroCard'
import LeagueBiggestCard from './LeagueBiggestCard'
import LeagueIntroCard from './LeagueIntroCard'
import LeagueOrderCard from './LeagueOrderCard'
import MvpCard from './MvpCard'
import OutroCard from './OutroCard'
import PlacesCard from './PlacesCard'
import RivalryCard from './RivalryCard'
import ShoutoutCard from './ShoutoutCard'
import SwapsCard from './SwapsCard'
import WorstCard from './WorstCard'
import { inkFor } from './shared'

export {
  ArcCard,
  BestCard,
  CouplesCard,
  DnfsCard,
  DraftCard,
  FinishCard,
  FormCard,
  IntroCard,
  LeagueBiggestCard,
  LeagueIntroCard,
  LeagueOrderCard,
  MvpCard,
  OutroCard,
  PlacesCard,
  RivalryCard,
  ShoutoutCard,
  SwapsCard,
  WorstCard,
}
export { default as StatCard } from './StatCard'
export { default as TeamPicker } from './TeamPicker'
export type { CardProps, LeagueCardProps } from './shared'

export interface CardForProps {
  // The team being watched, or null on the league story.
  team: TeamWrapped | null
  data: WrappedData
  shoutoutIndex?: number
  // Outro only: "Watch again".
  onRestart?: () => void
}

const TEAM_CARDS = {
  intro: IntroCard,
  finish: FinishCard,
  rivalry: RivalryCard,
  best: BestCard,
  worst: WorstCard,
  form: FormCard,
  mvp: MvpCard,
  draft: DraftCard,
  places: PlacesCard,
  dnfs: DnfsCard,
  swaps: SwapsCard,
  arc: ArcCard,
} as const

// Maps a story card kind (and shoutoutIndex for shoutouts) to its element.
// Returns null for a per-team kind when there is no team.
export const cardFor = (
  kind: CardKind,
  { team, data, shoutoutIndex, onRestart }: CardForProps
): ReactElement | null => {
  switch (kind) {
    case 'league-intro':
      return createElement(LeagueIntroCard, { team, data })
    case 'league-order':
      return createElement(LeagueOrderCard, { team, data })
    case 'league-biggest':
      return createElement(LeagueBiggestCard, { team, data })
    case 'shoutout':
      return createElement(ShoutoutCard, { team, data, shoutoutIndex })
    case 'couples':
      return createElement(CouplesCard, { team, data })
    case 'outro':
      return createElement(OutroCard, { team, data, onRestart })
    default: {
      if (team === null) return null
      return createElement(TEAM_CARDS[kind], { team, data })
    }
  }
}

// The ink the story player should use for a card's progress bar and close
// button, matching the card's own background.
export const cardInk = (
  kind: CardKind,
  { team, data, shoutoutIndex = 0 }: CardForProps
): Ink => {
  const byId = (id: number) => data.teams.find((t) => t.team.id === id)
  switch (kind) {
    case 'shoutout': {
      const owner = byId(data.shoutouts[shoutoutIndex]?.teamId ?? -1) ?? team
      return owner ? inkFor(owner.colors) : 'light'
    }
    case 'league-biggest': {
      const owner = byId(data.league.biggestWeekend.teamId) ?? team
      return owner ? inkFor(owner.colors) : 'light'
    }
    case 'league-intro':
    case 'league-order':
    case 'couples':
    case 'outro':
      return 'light'
    default:
      return team ? inkFor(team.colors) : 'light'
  }
}
