import WeekendCard from './WeekendCard'
import type { CardProps } from './shared'

export default function BestCard(props: CardProps) {
  return <WeekendCard {...props} kind='best' />
}
