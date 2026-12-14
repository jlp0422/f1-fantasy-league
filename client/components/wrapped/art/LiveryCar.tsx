import type { TeamColors } from '@/helpers/wrapped'

interface Props {
  colors: Pick<TeamColors, 'primary' | 'secondary' | 'tertiary'>
  width?: number | string
  className?: string
  label?: string
}

export default function LiveryCar({
  colors,
  width = '100%',
  className,
  label = 'Side view of a Formula 1 car in team livery',
}: Props) {
  const { primary, secondary, tertiary } = colors
  return (
    <div className={className} style={{ width, lineHeight: 0 }}>
      <svg viewBox='0 0 400 120' width='100%' role='img' aria-label={label}>
        <ellipse cx='200' cy='108' rx='190' ry='6' fill='rgba(0,0,0,0.25)' />
        <path d='M0 96 L74 96 L74 90 L0 92 Z' fill='#1F2225' />
        <rect x='0' y='80' width='6' height='18' fill='#1F2225' />
        <path
          d='M10 88 C40 84 90 76 140 70 L185 56 C200 50 215 46 240 46 L262 46 L272 60 L330 62 L332 90 L10 92 Z'
          fill={primary}
        />
        <path d='M150 76 L322 71 L322 80 L150 84 Z' fill={secondary} />
        <path d='M262 46 L332 54 L332 62 L272 60 Z' fill={tertiary} />
        <path
          d='M10 88 C40 84 90 76 140 70 L150 68 L150 74 C100 80 50 86 12 91 Z'
          fill='rgba(255,255,255,0.18)'
        />
        <rect x='30' y='90' width='310' height='5' fill='#1F2225' />
        <ellipse cx='224' cy='50' rx='17' ry='5' fill='#1F2225' />
        <circle cx='224' cy='44' r='7' fill={tertiary} />
        <path
          d='M206 50 Q224 32 248 44'
          fill='none'
          stroke='#1F2225'
          strokeWidth='4'
          strokeLinecap='round'
        />
        <rect x='350' y='34' width='5' height='34' fill='#1F2225' />
        <rect x='336' y='24' width='46' height='9' fill={primary} />
        <rect x='336' y='36' width='46' height='5' fill={secondary} />
        <rect x='378' y='20' width='6' height='62' fill='#1F2225' />
        <circle cx='80' cy='88' r='24' fill='#17191B' />
        <circle
          cx='80'
          cy='88'
          r='17'
          fill='none'
          stroke='#E8C547'
          strokeWidth='2'
        />
        <circle cx='80' cy='88' r='10' fill='#3A3F45' />
        <circle cx='312' cy='86' r='27' fill='#17191B' />
        <circle
          cx='312'
          cy='86'
          r='19'
          fill='none'
          stroke='#E8C547'
          strokeWidth='2'
        />
        <circle cx='312' cy='86' r='11' fill='#3A3F45' />
      </svg>
    </div>
  )
}
