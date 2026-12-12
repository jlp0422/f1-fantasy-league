import { CHALK, RED_FLAG } from '../tokens'

interface Props {
  compound: 'soft' | 'hard-worn'
  size?: number
}

export default function Tyre({ compound, size = 40 }: Props) {
  const soft = compound === 'soft'
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 40 40'
      role='img'
      aria-label={soft ? 'Soft tyre' : 'Worn hard tyre'}
    >
      <circle cx='20' cy='20' r='19' fill='#111315' />
      <circle
        cx='20'
        cy='20'
        r='13'
        fill='none'
        stroke={soft ? RED_FLAG : CHALK}
        strokeWidth='3'
        strokeDasharray={soft ? undefined : '9 5'}
      />
      <circle cx='20' cy='20' r='7' fill='#3A3F45' />
    </svg>
  )
}
