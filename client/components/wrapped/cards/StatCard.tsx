import type { ReactNode } from 'react'
import type { TeamWrapped } from '@/helpers/wrapped'
import type { LiveryVariant } from '../Livery'
import { CardShell, Fact, Heading } from './shared'

interface Props {
  team: TeamWrapped
  variant: LiveryVariant
  // The small line above the board, e.g. "Your best weekend".
  title: ReactNode
  // Art and boards, in the order they appear under the title.
  children: ReactNode
  // The copy line under the boards. Omitted when there is none.
  fact?: string
  // Pinned to the bottom of the card (a car, a chequer band).
  footer?: ReactNode
}

// Shared shell for the stat cards: livery background, title, art + board, the
// fact line, and an optional footer pinned to the bottom.
export default function StatCard({
  team,
  variant,
  title,
  children,
  fact,
  footer,
}: Props) {
  return (
    <CardShell colors={team.colors} variant={variant}>
      <Heading>{title}</Heading>
      {children}
      <Fact>{fact}</Fact>
      {footer && <div style={{ marginTop: 'auto' }}>{footer}</div>}
    </CardShell>
  )
}
