import { ordinal } from '@/helpers/utils'
import type { SwapImpact } from './draft'
import type { Couple } from './couples'
import { teamLabel } from './label'
import type { Shoutout } from './shoutouts'
import type { CardKind, TeamRef, TeamWrapped } from './types'

// ---------------------------------------------------------------------------
// Voice
//
// Every card has a plain fact line. A dry aside is added only where the data
// gives a real hook (a near miss, a reversed swap, a team name that fits the
// result). Jokes only restate facts from the data.
//
// Joke-eligible kinds: intro, finish, rivalry, worst, draft, swaps, shoutout,
// league-order, league-biggest, outro.
// Plain kinds (factual variants only): best, form, mvp, places, dnfs, arc,
// league-intro.
//
// Each kind's templates are tried as a pool: those (other than the last) whose
// `when` is true are candidates and one is chosen with a seeded hash. The last
// template of every kind is `when: () => true`, is plain, and is the fallback
// used when nothing else matches.
// ---------------------------------------------------------------------------

export type CopyContext = Omit<TeamWrapped, 'copy'> & {
  isComplete: boolean
  // Real round numbers of the completed rounds (cancelled rounds are absent).
  arcRounds: number[]
  teamAhead: TeamRef | null
  teamBehind: TeamRef | null
  teamCount: number
  leagueBestRoundPoints: number
}

export type ShoutoutContext = CopyContext & { shoutout: Shoutout }

// League cards describe the whole table rather than one team.
export interface LeagueContext {
  scope: 'league'
  season: string
  isComplete: boolean
  teamCount: number
  rounds: number
  totalPoints: number
  spread: number
  first: { team: TeamRef; points: number }
  last: { team: TeamRef; points: number }
  biggestWeekend: {
    team: TeamRef
    position: number
    round: number
    raceName: string
    location: string
    points: number
  }
  leagueBestRoundPoints: number
  // Principal-last-name pairs, best first. May be empty.
  couples: Couple[]
}

export type TeamCardKind = Exclude<
  CardKind,
  'shoutout' | 'league-intro' | 'league-order' | 'league-biggest' | 'couples'
>
export type LeagueCardKind =
  | 'league-intro'
  | 'league-order'
  | 'league-biggest'
  | 'couples'

interface Template<C> {
  when: (ctx: C) => boolean
  text: (ctx: C) => string
}

// FNV-1a (32-bit) of the seed, modulo the number of options.
export const seededPick = <T>(seed: string, options: T[]): T => {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return options[hash % options.length]
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

// 1 decimal place, with a trailing ".0" dropped.
const fmt = (n: number): string => String(Number(n.toFixed(1)))
const pts = (n: number): string => `${fmt(n)} ${n === 1 ? 'point' : 'points'}`
const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`
const surname = (full: string): string => {
  const parts = full.trim().split(/\s+/)
  return parts[parts.length - 1]
}
const gapWord = (gap: number, dir: 'ahead' | 'behind'): string =>
  gap === 0 ? 'level on points' : `${pts(gap)} ${dir}`
const percent = (share: number): string => `${Math.round(share * 100)}%`
const rounds = (ctx: CopyContext): number => ctx.arc.length
const isTanking = (team: TeamRef | null): boolean =>
  team !== null && team.normalized.includes('tanking')
// The team directly behind is tanking and sits at the bottom of the table.
const tankingBehindLast = (ctx: CopyContext): boolean =>
  isTanking(ctx.teamBehind) && ctx.position + 1 === ctx.teamCount
const isLastPlace = (ctx: CopyContext): boolean =>
  ctx.teamAhead !== null && ctx.teamBehind === null
// " at the <race>", or nothing when the race has no name, so a blank name
// never leaves a gap or a dangling "at the".
const atRace = (raceName: string): string =>
  raceName === '' ? '' : ` at the ${raceName}`
const inPlace = (location: string): string =>
  location === '' ? '' : ` in ${location}`
const h2hRounds = (h: { wins: number; losses: number; ties: number }): number =>
  h.wins + h.losses + h.ties

// The swap that took the bust out of the team, if there was one.
const bustSwap = (ctx: CopyContext): SwapImpact | undefined =>
  ctx.draft.bust === null
    ? undefined
    : ctx.swaps.find((s) => s.outDriverName === ctx.draft.bust?.driverName)

// The first completed round on or after a swap's start (a cancelled start
// round is skipped), or null if there isn't one.
const roundAhead = (ctx: CopyContext, swap: SwapImpact): number | null => {
  if (swap.startRound === null) return null
  const start = swap.startRound
  const later = ctx.arcRounds.filter((r) => r >= start)
  return later.length > 0 ? Math.min(...later) : null
}

// The last completed round before a swap's start, or null if there isn't one.
const releasedAfter = (ctx: CopyContext, swap: SwapImpact): number | null => {
  if (swap.startRound === null) return null
  const start = swap.startRound
  const before = ctx.arcRounds.filter((r) => r < start)
  return before.length > 0 ? Math.max(...before) : null
}

// A driver dropped in one swap and brought back in a later one.
const reversal = (
  ctx: CopyContext
): {
  name: string
  droppedRound: number | null
  backRound: number | null
} | null => {
  for (let i = 0; i < ctx.swaps.length; i++) {
    for (let j = i + 1; j < ctx.swaps.length; j++) {
      if (ctx.swaps[j].inDriverName === ctx.swaps[i].outDriverName) {
        return {
          name: ctx.swaps[i].outDriverName,
          droppedRound: roundAhead(ctx, ctx.swaps[i]),
          backRound: roundAhead(ctx, ctx.swaps[j]),
        }
      }
    }
  }
  return null
}

const always = (): boolean => true

// Points between the top two couples, or null with fewer than two.
const coupleMargin = (c: LeagueContext): number | null =>
  c.couples.length < 2 ? null : c.couples[0].points - c.couples[1].points

const coupleLine = (c: LeagueContext): string => {
  const top = c.couples[0]
  if (top === undefined) return ''
  return `${top.name} took the household title with ${fmt(
    top.points
  )} combined ${top.points === 1 ? 'point' : 'points'}.`
}

// ---------------------------------------------------------------------------
// Team templates
// ---------------------------------------------------------------------------

const TEAM_TEMPLATES: Record<TeamCardKind, Template<CopyContext>[]> = {
  intro: [
    {
      // The team name fits the result.
      when: (c) => isTanking(c.team) && isLastPlace(c),
      text: (c) =>
        `${c.team.name} finished last with ${pts(c.points)} in ${count(
          rounds(c),
          'round'
        )}. Technically, that was the plan.`,
    },
    {
      when: (c) => c.position === 1 && c.team.principal !== '',
      text: (c) =>
        `${c.team.name} won the league with ${pts(c.points)} over ${count(
          rounds(c),
          'round'
        )}. Principal ${c.team.principal} can take a bow.`,
    },
    {
      when: always,
      text: (c) =>
        `${c.team.name}: ${pts(c.points)} over ${count(
          rounds(c),
          'round'
        )}, ${ordinal(c.position)} in the final table.`,
    },
  ],

  finish: [
    {
      when: (c) =>
        c.position === 2 &&
        c.gapAhead !== null &&
        c.gapAhead >= 1 &&
        c.gapAhead <= c.mvp.bestRoundPoints &&
        c.mvp.driverName !== '' &&
        c.gapBehind !== null &&
        c.gapBehind >= 1 &&
        tankingBehindLast(c),
      text: (c) =>
        `${pts(
          c.gapAhead as number
        )} short of the title, or about one decent ${surname(
          c.mvp.driverName
        )} weekend. ${pts(c.gapBehind as number)} clear of ${teamLabel(
          c.teamBehind as TeamRef
        )}, who were, to be fair, tanking.`,
    },
    {
      when: (c) =>
        c.position === 2 &&
        c.gapAhead !== null &&
        c.gapAhead >= 1 &&
        c.gapAhead <= c.mvp.bestRoundPoints &&
        c.mvp.driverName !== '',
      text: (c) =>
        `${pts(
          c.gapAhead as number
        )} short of the title, or about one decent ${surname(
          c.mvp.driverName
        )} weekend.`,
    },
    {
      when: (c) =>
        c.gapBehind !== null && c.gapBehind >= 1 && tankingBehindLast(c),
      text: (c) =>
        `Finished ${ordinal(c.position)}, ${pts(
          c.gapBehind as number
        )} clear of ${teamLabel(
          c.teamBehind as TeamRef
        )}, who were, to be fair, tanking.`,
    },
    {
      when: (c) =>
        c.position === 1 &&
        c.gapBehind !== null &&
        c.gapBehind >= 1 &&
        c.teamBehind !== null,
      text: (c) =>
        `First place on ${pts(c.points)}, ${pts(
          c.gapBehind as number
        )} clear of ${teamLabel(c.teamBehind as TeamRef)}. Somebody had to.`,
    },
    {
      when: (c) =>
        c.position > 1 &&
        c.gapAhead !== null &&
        c.gapAhead >= 1 &&
        c.gapAhead <= 2 &&
        c.teamAhead !== null,
      text: (c) =>
        `Finished ${ordinal(c.position)}, just ${pts(
          c.gapAhead as number
        )} behind ${teamLabel(
          c.teamAhead as TeamRef
        )}. Close enough to be annoying.`,
    },
    {
      when: (c) =>
        c.position > 1 &&
        c.gapBehind !== null &&
        c.gapBehind >= 1 &&
        c.gapBehind <= 2 &&
        c.teamBehind !== null,
      text: (c) =>
        `Finished ${ordinal(c.position)}, only ${pts(
          c.gapBehind as number
        )} ahead of ${teamLabel(
          c.teamBehind as TeamRef
        )}. Close enough to hear them.`,
    },
    {
      // Tied totals: the table still orders the teams, but the gap is 0.
      when: (c) =>
        (c.gapAhead === 0 && c.teamAhead !== null) ||
        (c.gapBehind === 0 && c.teamBehind !== null),
      text: (c) => {
        const other = c.gapAhead === 0 ? c.teamAhead : c.teamBehind
        return `Finished ${ordinal(c.position)}, level on ${pts(
          c.points
        )} with ${teamLabel(other as TeamRef)}.`
      },
    },
    {
      when: always,
      text: (c) => `Finished ${ordinal(c.position)} with ${pts(c.points)}.`,
    },
  ],

  rivalry: [
    {
      when: (c) =>
        c.rivals.ahead !== null &&
        c.rivals.ahead.h2h.wins > c.rivals.ahead.h2h.losses,
      text: (c) => {
        const a = c.rivals.ahead as NonNullable<CopyContext['rivals']['ahead']>
        return `You beat ${teamLabel(a.team)} in ${a.h2h.wins} of ${h2hRounds(
          a.h2h
        )} rounds and still finished behind them.`
      },
    },
    {
      // They only just took the majority of rounds.
      when: (c) =>
        c.rivals.ahead !== null &&
        c.rivals.ahead.h2h.wins > 0 &&
        c.rivals.ahead.h2h.losses > c.rivals.ahead.h2h.wins &&
        c.rivals.ahead.h2h.losses * 2 - h2hRounds(c.rivals.ahead.h2h) <= 2,
      text: (c) => {
        const a = c.rivals.ahead as NonNullable<CopyContext['rivals']['ahead']>
        return `You beat ${teamLabel(a.team)} in ${a.h2h.wins} of ${h2hRounds(
          a.h2h
        )} rounds. Annoyingly, they only needed ${a.h2h.losses}.`
      },
    },
    {
      when: (c) =>
        c.rivals.behind !== null &&
        c.rivals.behind.h2h.losses > c.rivals.behind.h2h.wins,
      text: (c) => {
        const b = c.rivals.behind as NonNullable<
          CopyContext['rivals']['behind']
        >
        return `${teamLabel(b.team)} won ${b.h2h.losses} of ${h2hRounds(
          b.h2h
        )} rounds against you and still finished behind you.`
      },
    },
    {
      when: always,
      text: (c) => {
        const parts: string[] = []
        if (c.rivals.ahead !== null) {
          const a = c.rivals.ahead
          parts.push(
            `${teamLabel(a.team)}, ${gapWord(
              c.gapAhead ?? 0,
              'ahead'
            )} (you won ${a.h2h.wins} of ${h2hRounds(
              a.h2h
            )} rounds against them)`
          )
        }
        if (c.rivals.behind !== null) {
          const b = c.rivals.behind
          parts.push(
            `${teamLabel(b.team)}, ${gapWord(
              c.gapBehind ?? 0,
              'behind'
            )} (you won ${b.h2h.wins} of ${h2hRounds(
              b.h2h
            )} rounds against them)`
          )
        }
        return `Your closest rivals: ${parts.join(' and ')}.`
      },
    },
  ],

  best: [
    {
      when: (c) => c.best.points >= c.leagueBestRoundPoints,
      text: (c) =>
        `${pts(c.best.points)}${atRace(c.best.raceName)}, round ${
          c.best.round
        }. The most anyone scored in one round all year.`,
    },
    {
      when: (c) => c.best.drivers.length > 0,
      text: (c) => {
        const top = [...c.best.drivers].sort((a, b) => b.points - a.points)[0]
        return `${pts(c.best.points)}${atRace(c.best.raceName)}, round ${
          c.best.round
        }, with ${top.name} contributing ${fmt(top.points)}.`
      },
    },
    {
      when: always,
      text: (c) =>
        `${pts(c.best.points)}${atRace(c.best.raceName)}, round ${
          c.best.round
        }.`,
    },
  ],

  worst: [
    {
      when: (c) => c.worst.points === 0,
      text: (c) =>
        `Zero points${atRace(c.worst.raceName)}, round ${
          c.worst.round
        }. The yellow flag was for you.`,
    },
    {
      when: (c) => c.worst.points > 0 && c.worst.points <= 5,
      text: (c) =>
        `${pts(c.worst.points)}${atRace(
          c.worst.raceName
        )}, which rounds down to nothing.`,
    },
    {
      when: (c) =>
        c.dnfs.costliest !== null &&
        c.worst.raceName !== '' &&
        c.dnfs.costliest.raceName === c.worst.raceName,
      text: (c) =>
        `${pts(c.worst.points)}${atRace(c.worst.raceName)}, and ${
          c.dnfs.costliest?.driverName
        } retired there too. Probably related.`,
    },
    {
      when: always,
      text: (c) =>
        `${pts(c.worst.points)}${atRace(c.worst.raceName)}, round ${
          c.worst.round
        }. Your toughest weekend of the year.`,
    },
  ],

  form: [
    {
      when: (c) => c.form.roundWins === 0,
      text: (c) =>
        `Zero round wins, ${count(c.form.podiumRounds, 'top-three round')}.`,
    },
    {
      when: (c) => c.form.longestTopThreeStreak.length >= 3,
      text: (c) =>
        `${count(c.form.roundWins, 'round win')} and ${count(
          c.form.podiumRounds,
          'top-three round'
        )}. Longest streak in the top three: ${count(
          c.form.longestTopThreeStreak.length,
          'round'
        )}, round ${c.form.longestTopThreeStreak.fromRound} to round ${
          c.form.longestTopThreeStreak.toRound
        }.`,
    },
    {
      when: always,
      text: (c) =>
        `${count(c.form.roundWins, 'round win')} and ${count(
          c.form.podiumRounds,
          'top-three round'
        )}.`,
    },
  ],

  mvp: [
    {
      when: (c) =>
        c.draft.steal !== null && c.draft.steal.driverName === c.mvp.driverName,
      text: (c) =>
        `${surname(c.mvp.driverName)} scored ${percent(
          c.mvp.share
        )} of your points from the ${ordinal(
          c.draft.steal?.pickNumber ?? 0
        )} pick.`,
    },
    {
      when: (c) => c.mvp.share > 0.5,
      text: (c) =>
        `${surname(c.mvp.driverName)} scored ${pts(
          c.mvp.points
        )}, more than half of your total.`,
    },
    {
      when: always,
      text: (c) =>
        `${surname(c.mvp.driverName)} scored ${pts(c.mvp.points)}, ${percent(
          c.mvp.share
        )} of your total.`,
    },
  ],

  draft: [
    {
      // The bust was later swapped out after a completed round.
      when: (c) => {
        const s = bustSwap(c)
        return s !== undefined && releasedAfter(c, s) !== null
      },
      text: (c) => {
        const s = bustSwap(c) as SwapImpact
        const bust = c.draft.bust as NonNullable<CopyContext['draft']['bust']>
        return `${bust.driverName}, taken ${ordinal(
          bust.pickNumber
        )}, was released after round ${
          releasedAfter(c, s) as number
        }. No hard feelings, mostly.`
      },
    },
    {
      when: (c) => bustSwap(c) !== undefined,
      text: (c) => {
        const bust = c.draft.bust as NonNullable<CopyContext['draft']['bust']>
        return `${bust.driverName}, taken ${ordinal(
          bust.pickNumber
        )}, was eventually released. No hard feelings, mostly.`
      },
    },
    {
      when: (c) => c.draft.steal !== null && c.draft.steal.pointsRank === 1,
      text: (c) => {
        const s = c.draft.steal as NonNullable<CopyContext['draft']['steal']>
        return `${s.driverName}, taken ${ordinal(
          s.pickNumber
        )}, ended up the highest-scoring driver in the draft.`
      },
    },
    {
      when: (c) => c.draft.steal !== null && c.draft.bust === null,
      text: (c) => {
        const s = c.draft.steal as NonNullable<CopyContext['draft']['steal']>
        return `${s.driverName}, taken ${ordinal(
          s.pickNumber
        )}, finished ${ordinal(
          s.pointsRank
        )} in points, and nothing else on the roster went bust.`
      },
    },
    {
      when: always,
      text: (c) => {
        const parts: string[] = []
        if (c.draft.steal !== null) {
          const s = c.draft.steal
          parts.push(
            `Steal: ${s.driverName}, taken ${ordinal(
              s.pickNumber
            )}, finished ${ordinal(s.pointsRank)} in points.`
          )
        }
        if (c.draft.bust !== null) {
          const b = c.draft.bust
          parts.push(
            `Bust: ${b.driverName}, taken ${ordinal(
              b.pickNumber
            )}, finished ${ordinal(b.pointsRank)} in points.`
          )
        }
        return parts.join(' ')
      },
    },
  ],

  places: [
    {
      when: (c) => c.placesGained > 0 && c.bestClimb !== null,
      text: (c) => {
        const climb = c.bestClimb as NonNullable<CopyContext['bestClimb']>
        return `${count(
          c.placesGained,
          'place'
        )} made up on Sundays. Best climb: ${climb.driverName}, from ${ordinal(
          climb.from
        )} to ${ordinal(climb.to)} at round ${climb.round}.`
      },
    },
    {
      when: always,
      text: (c) =>
        c.placesGained > 0
          ? `${count(c.placesGained, 'place')} made up on Sundays.`
          : 'No places made up on Sundays.',
    },
  ],

  dnfs: [
    {
      when: (c) =>
        c.dnfs.costliest !== null &&
        c.worst.raceName !== '' &&
        c.dnfs.costliest.raceName === c.worst.raceName,
      text: (c) =>
        `${count(c.dnfs.count, 'retirement')}. The costliest was ${
          c.dnfs.costliest?.driverName
        }${atRace(
          c.dnfs.costliest?.raceName ?? ''
        )}, on your toughest weekend of the year.`,
    },
    {
      when: (c) => c.dnfs.costliest !== null,
      text: (c) =>
        `${count(c.dnfs.count, 'retirement')}. The costliest was ${
          c.dnfs.costliest?.driverName
        }${atRace(c.dnfs.costliest?.raceName ?? '')}.`,
    },
    {
      when: always,
      text: (c) =>
        c.dnfs.count === 0
          ? 'No retirements all season.'
          : `${count(c.dnfs.count, 'retirement')} all season.`,
    },
  ],

  swaps: [
    {
      when: (c) => reversal(c) !== null,
      text: (c) => {
        const r = reversal(c) as NonNullable<ReturnType<typeof reversal>>
        const dropped =
          r.droppedRound !== null ? ` ahead of round ${r.droppedRound}` : ''
        const back =
          r.backRound !== null ? ` ahead of round ${r.backRound}` : ' later'
        return `You dropped ${r.name}${dropped} and picked them back up${back}. Growth isn't always linear.`
      },
    },
    {
      when: (c) => c.swaps.some((s) => s.pointsSince === 0),
      text: (c) => {
        const s = c.swaps.find((x) => x.pointsSince === 0) as SwapImpact
        return `You swapped ${s.outDriverName} for ${s.inDriverName}. ${s.inDriverName} scored no points for you afterwards.`
      },
    },
    {
      when: always,
      text: (c) => {
        const best = [...c.swaps].sort(
          (a, b) => b.pointsSince - a.pointsSince
        )[0]
        const tail =
          best !== undefined && best.pointsSince > 0
            ? ` ${best.inDriverName} scored the most after arriving: ${pts(
                best.pointsSince
              )}.`
            : ''
        return `${count(c.swaps.length, 'swap')} this season.${tail}`
      },
    },
  ],

  arc: [
    {
      when: (c) => c.arc.filter((p) => p === 1).length > 0,
      text: (c) =>
        `${count(
          c.arc.filter((p) => p === 1).length,
          'round'
        )} in the lead. Started ${ordinal(c.arc[0])}, finished ${ordinal(
          c.arc[c.arc.length - 1]
        )}.`,
    },
    {
      when: (c) => c.arc.length > 1 && c.arc[0] !== c.arc[c.arc.length - 1],
      text: (c) =>
        `Started ${ordinal(c.arc[0])}, finished ${ordinal(
          c.arc[c.arc.length - 1]
        )}. High point ${ordinal(Math.min(...c.arc))}, low point ${ordinal(
          Math.max(...c.arc)
        )}.`,
    },
    {
      when: always,
      text: (c) => `Held ${ordinal(c.position)} at the end of the season.`,
    },
  ],

  outro: [
    {
      when: (c) => c.position === 1,
      text: () =>
        "See you at next year's draft. Everyone else will be aiming at you.",
    },
    {
      when: (c) => isLastPlace(c),
      text: () => "See you at next year's draft. From here the only way is up.",
    },
    {
      when: always,
      text: () => "See you at next year's draft.",
    },
  ],
}

// ---------------------------------------------------------------------------
// Shoutout templates (one fact line per award; asides only where earned)
// ---------------------------------------------------------------------------

const award = (id: Shoutout['award']) => (c: ShoutoutContext) =>
  c.shoutout.award === id

const SHOUTOUT_TEMPLATES: Template<ShoutoutContext>[] = [
  {
    when: award('champion'),
    text: (c) => `${teamLabel(c.team)} won the league with ${pts(c.points)}.`,
  },
  {
    when: award('grid-climber'),
    text: (c) => `${count(c.placesGained, 'place')} made up on Sundays.`,
  },
  {
    when: award('big-weekend'),
    text: (c) => {
      const w = c.best
      return `${pts(w.points)}${atRace(w.raceName)}, round ${
        w.round
      }, their high point of the season.`
    },
  },
  {
    when: award('late-charger'),
    text: (c) => {
      // The stat reads "12.5 PTS"; spell it out so 1 reads "1 point".
      const match = c.shoutout.stat.match(/^(-?\d+(?:\.\d+)?) PTS$/)
      const stat = match
        ? pts(Number(match[1]))
        : c.shoutout.stat.replace(' PTS', ' points')
      return `${stat} scored over the final third of the season.`
    },
  },
  {
    when: (c) => award('draft-genius')(c) && c.draft.steal !== null,
    text: (c) => {
      const s = c.draft.steal as NonNullable<CopyContext['draft']['steal']>
      return `${s.driverName}, taken ${ordinal(
        s.pickNumber
      )}, finished ${ordinal(s.pointsRank)} in points.`
    },
  },
  {
    when: award('mr-consistent'),
    text: (c) => {
      const range = `${fmt(c.worst.points)} and ${fmt(c.best.points)}`
      return `Round scores stayed between ${range}. Predictable in the best way.`
    },
  },
  {
    when: award('boom-or-bust'),
    text: (c) => {
      const range = `${fmt(c.worst.points)} to ${fmt(c.best.points)} points`
      return `Rounds ranged from ${range}. Never boring, rarely calm.`
    },
  },
  {
    when: (c) => award('wheeler-dealer')(c) && reversal(c) !== null,
    text: (c) =>
      `${count(
        c.swaps.length,
        'swap'
      )}, including one that was later reversed.`,
  },
  {
    when: award('wheeler-dealer'),
    text: (c) => `${count(c.swaps.length, 'swap')} this season.`,
  },
  {
    when: award('iron-man'),
    text: (c) =>
      c.dnfs.count === 0
        ? 'Not a single retirement all season.'
        : `Only ${count(c.dnfs.count, 'retirement')} all season.`,
  },
  {
    when: award('comeback'),
    text: (c) => {
      const mid = c.arc[Math.floor((c.arc.length - 1) / 2)] ?? c.position
      return `Climbed to ${ordinal(c.position)} after sitting ${ordinal(
        mid
      )} at the halfway mark.`
    },
  },
  {
    when: award('vibes'),
    text: (c) =>
      `Nothing else fit, so: here for the vibes. ${pts(
        c.points
      )}, and ${ordinal(c.position)} place.`,
  },
  {
    when: always,
    text: (c) => `${c.shoutout.title}: ${c.shoutout.stat}.`,
  },
]

// ---------------------------------------------------------------------------
// League templates
// ---------------------------------------------------------------------------

const LEAGUE_TEMPLATES: Record<
  LeagueCardKind | 'outro',
  Template<LeagueContext>[]
> = {
  'league-intro': [
    {
      when: (c) => c.rounds >= 20,
      text: (c) =>
        `${count(c.teamCount, 'team')} scored ${pts(
          c.totalPoints
        )} over a full ${c.rounds}-round season.`,
    },
    {
      when: always,
      text: (c) =>
        `${count(c.teamCount, 'team')} scored ${pts(
          c.totalPoints
        )} over ${count(c.rounds, 'round')}.`,
    },
  ],

  'league-order': [
    {
      when: (c) => isTanking(c.last.team),
      text: (c) =>
        `${pts(c.spread)} from first to last. ${teamLabel(
          c.last.team
        )} committed to the name.`,
    },
    {
      when: (c) => c.spread <= 10,
      text: (c) =>
        `Only ${pts(
          c.spread
        )} from first to last. Nobody was ever really out of it.`,
    },
    {
      when: (c) => c.spread >= 100,
      text: (c) =>
        `${pts(c.spread)} from first to last. That is a lot of table.`,
    },
    {
      when: always,
      text: (c) =>
        `${pts(c.spread)} from first (${teamLabel(
          c.first.team
        )}) to last (${teamLabel(c.last.team)}).`,
    },
  ],

  'league-biggest': [
    {
      when: (c) => c.biggestWeekend.position > 1,
      text: (c) =>
        `${teamLabel(c.biggestWeekend.team)} scored ${pts(
          c.biggestWeekend.points
        )}${atRace(
          c.biggestWeekend.raceName
        )}, the biggest round of the year. They finished ${ordinal(
          c.biggestWeekend.position
        )} anyway.`,
    },
    {
      when: always,
      text: (c) =>
        `${teamLabel(c.biggestWeekend.team)} scored ${pts(
          c.biggestWeekend.points
        )}${atRace(c.biggestWeekend.raceName)}${inPlace(
          c.biggestWeekend.location
        )}, the biggest round of the year.`,
    },
  ],

  couples: [
    {
      // The top couple holds both the first and the last place overall.
      when: (c) => {
        const top = c.couples[0]
        if (top === undefined) return false
        const ids = top.teams.map((t) => t.id)
        return ids.includes(c.first.team.id) && ids.includes(c.last.team.id)
      },
      text: (c) =>
        `${coupleLine(
          c
        )} One of their teams finished first overall, the other last.`,
    },
    {
      // A close household title: 1 to 5 points.
      when: (c) => {
        const margin = coupleMargin(c)
        return margin !== null && margin >= 1 && margin <= 5
      },
      text: (c) =>
        `${coupleLine(c)} That was ${pts(coupleMargin(c) as number)} ahead of ${
          c.couples[1].name
        }.`,
    },
    {
      when: always,
      text: (c) => coupleLine(c),
    },
  ],

  outro: [
    {
      // The champions also had the biggest round of the year.
      when: (c) => c.first.team.id === c.biggestWeekend.team.id,
      text: (c) =>
        `${teamLabel(
          c.first.team
        )} won the title and had the biggest round of the year. See you at next year's draft.`,
    },
    {
      when: always,
      text: () => "See you at next year's draft.",
    },
  ],
}

export const copyTemplates = {
  team: TEAM_TEMPLATES,
  shoutout: SHOUTOUT_TEMPLATES,
  league: LEAGUE_TEMPLATES,
}

// ---------------------------------------------------------------------------
// copyFor
// ---------------------------------------------------------------------------

// Templates other than the last that match are candidates (the seed picks
// between them). The last template is the plain line and is used only when no
// other template matches, so an aside only appears where the data earns it.
const choose = <C>(templates: Template<C>[], ctx: C, seed: string): string => {
  const fallback = templates[templates.length - 1]
  const candidates = templates.slice(0, -1).filter((t) => t.when(ctx))
  return (candidates.length > 0 ? seededPick(seed, candidates) : fallback).text(
    ctx
  )
}

export function copyFor(
  kind: TeamCardKind,
  ctx: CopyContext,
  seed: string
): string
export function copyFor(
  kind: 'shoutout',
  ctx: ShoutoutContext,
  seed: string
): string
export function copyFor(
  kind: LeagueCardKind | 'outro',
  ctx: LeagueContext,
  seed: string
): string
export function copyFor(
  kind: CardKind,
  ctx: CopyContext | ShoutoutContext | LeagueContext,
  seed: string
): string {
  if ('scope' in ctx) {
    return choose(LEAGUE_TEMPLATES[kind as LeagueCardKind | 'outro'], ctx, seed)
  }
  if (kind === 'shoutout') {
    return choose(SHOUTOUT_TEMPLATES, ctx as ShoutoutContext, seed)
  }
  return choose(TEAM_TEMPLATES[kind as TeamCardKind], ctx, seed)
}
