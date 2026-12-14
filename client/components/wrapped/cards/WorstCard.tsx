import WeekendCard from './WeekendCard'
import type { CardProps } from './shared'

export default function WorstCard(props: CardProps) {
  return <WeekendCard {...props} kind='worst' />
}
