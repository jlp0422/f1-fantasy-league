import { describe, expect, it } from 'vitest'
import {
  copyFor,
  copyTemplates,
  seededPick,
  type CopyContext,
  type LeagueContext,
  type ShoutoutContext,
} from '../copy'
import type { WeekendStat } from '../stats'
import type { TeamRef } from '../types'

const ref = (id: number, name: string, normalized = `team${id}`): TeamRef => ({
  id,
  name,
  principal: `Principal ${id}`,
  normalized,
})

const weekend = (points: number, round = 3): WeekendStat => ({
  round,
  raceName: 'Monaco Grand Prix',
  country: 'Monaco',
  location: 'Monaco',
  points,
  drivers: [{ name: 'Alex Albon', points, finish: 4, grid: 9 }],
})

const h2h = (wins: number, losses: number, ties = 0) => ({
  wins,
  losses,
  ties,
  bestMargin: null,
})

// A mid-table team with nothing remarkable going on: no joke should match.
const plainCtx = (over: Partial<CopyContext> = {}): CopyContext => ({
  team: ref(5, 'Mid Table'),
  colors: {
    primary: '#111111',
    secondary: '#222222',
    tertiary: '#333333',
    numberBackground: '#444444',
  },
  position: 5,
  points: 120,
  gapAhead: 40,
  gapBehind: 30,
  best: weekend(30),
  worst: weekend(15, 2),
  mvp: {
    driverName: 'Alex Albon',
    points: 70,
    share: 0.4,
    driverNumber: 23,
    bestRoundPoints: 25,
  },
  draft: { steal: null, bust: null },
  placesGained: 0,
  dnfs: { count: 0, costliest: null, list: [] },
  swaps: [],
  arc: [5, 5, 5, 5],
  form: {
    roundWins: 1,
    podiumRounds: 1,
    longestTopThreeStreak: { length: 1, fromRound: 1, toRound: 1 },
  },
  leagueShare: 0.1,
  bestClimb: null,
  rivals: {
    ahead: { team: ref(4, 'Ahead Racing'), h2h: h2h(2, 2) },
    behind: { team: ref(6, 'Behind Racing'), h2h: h2h(2, 2) },
  },
  isComplete: true,
  arcRounds: [1, 2, 3, 4],
  teamAhead: ref(4, 'Ahead Racing'),
  teamBehind: ref(6, 'Behind Racing'),
  teamCount: 8,
  leagueBestRoundPoints: 60,
  ...over,
})

// Every optional field populated, so every template's text can run.
const richCtx = (): CopyContext =>
  plainCtx({
    position: 2,
    gapAhead: 9,
    gapBehind: 4,
    draft: {
      steal: { driverName: 'Alex Albon', pickNumber: 14, pointsRank: 1 },
      bust: { driverName: 'Lance Stroll', pickNumber: 3, pointsRank: 20 },
    },
    placesGained: 41,
    dnfs: {
      count: 2,
      costliest: {
        raceName: 'Monaco Grand Prix',
        driverName: 'Lance Stroll',
        round: 6,
      },
      list: [
        {
          round: 2,
          raceName: 'Chinese Grand Prix',
          location: 'Shanghai',
          driverName: 'Alex Albon',
        },
        {
          round: 6,
          raceName: 'Monaco Grand Prix',
          location: 'Monte Carlo',
          driverName: 'Lance Stroll',
        },
      ],
    },
    swaps: [
      {
        outDriverName: 'Lance Stroll',
        inDriverName: 'Alex Albon',
        startRound: 2,
        firstRound: 2,
        pointsSince: 30,
      },
      {
        outDriverName: 'Alex Albon',
        inDriverName: 'Lance Stroll',
        startRound: 5,
        firstRound: 5,
        pointsSince: 0,
      },
      {
        outDriverName: 'Isack Hadjar',
        inDriverName: 'Alex Albon',
        startRound: 8,
        firstRound: 8,
        pointsSince: 12,
      },
    ],
    arc: [3, 2, 1, 2, 2, 2],
    arcRounds: [1, 2, 3, 4, 5, 6, 7, 8],
    bestClimb: { driverName: 'Alex Albon', round: 12, from: 17, to: 6 },
    teamBehind: ref(6, 'Tanking for 2027', 'tanking-for-2027'),
    best: weekend(60),
    worst: weekend(0, 2),
  })

const leagueCtx = (over: Partial<LeagueContext> = {}): LeagueContext => ({
  scope: 'league',
  season: '2026',
  isComplete: true,
  teamCount: 8,
  rounds: 24,
  totalPoints: 1600,
  spread: 166,
  first: { team: ref(1, 'Winners'), points: 300 },
  last: { team: ref(8, 'Slowpokes'), points: 134 },
  biggestWeekend: {
    team: ref(3, 'Third'),
    position: 3,
    round: 9,
    raceName: 'Monaco Grand Prix',
    location: 'Monaco',
    points: 61,
  },
  leagueBestRoundPoints: 61,
  couples: [],
  ...over,
})

describe('seededPick', () => {
  it('is deterministic for the same seed', () => {
    const options = ['a', 'b', 'c']
    const first = seededPick('1-2026', options)
    for (let i = 0; i < 5; i++)
      expect(seededPick('1-2026', options)).toBe(first)
    expect(options).toContain(first)
  })

  it('spreads different seeds across the options', () => {
    const options = ['a', 'b', 'c']
    const picked = new Set(
      Array.from({ length: 40 }, (_, i) =>
        seededPick(`${i}-2026-finish`, options)
      )
    )
    expect(picked.size).toBe(3)
  })
})

describe('copyFor', () => {
  it('returns the plain fallback when no joke template matches', () => {
    expect(copyFor('finish', plainCtx(), '5-2026-finish')).toBe(
      'Finished 5th with 120 points.'
    )
  })

  it('uses the one-decent-weekend line for a small gap to the title', () => {
    const ctx = plainCtx({
      position: 2,
      gapAhead: 9,
      teamAhead: ref(1, 'Leaders'),
    })
    expect(copyFor('finish', ctx, '5-2026-finish')).toContain('one decent')
    expect(copyFor('finish', ctx, '5-2026-finish')).toContain('Albon')
  })

  it('only says "one decent weekend" when the gap fits in the MVP best round', () => {
    const base = {
      position: 2,
      teamAhead: ref(1, 'Leaders'),
    }
    const close = plainCtx({
      ...base,
      gapAhead: 9,
      mvp: { ...plainCtx().mvp, bestRoundPoints: 9 },
    })
    expect(copyFor('finish', close, '5-2026-finish')).toContain('one decent')
    const far = plainCtx({
      ...base,
      gapAhead: 9.5,
      mvp: { ...plainCtx().mvp, bestRoundPoints: 9 },
    })
    expect(copyFor('finish', far, '5-2026-finish')).not.toContain('one decent')
  })

  it('does not name a blank principal for the champion', () => {
    const ctx = plainCtx({
      position: 1,
      team: { ...ref(5, 'Mid Table'), principal: '' },
    })
    const text = copyFor('intro', ctx, '5-2026-intro')
    expect(text).not.toContain('Principal')
    expect(text).not.toMatch(/\s{2}| ,/)
    const named = plainCtx({ position: 1 })
    expect(copyFor('intro', named, '5-2026-intro')).toContain('Principal 5')
  })

  describe('release round for a swapped-out bust', () => {
    const bustCtx = (startRound: number | null, arcRounds: number[]) =>
      plainCtx({
        arcRounds,
        draft: {
          steal: null,
          bust: { driverName: 'Lance Stroll', pickNumber: 3, pointsRank: 20 },
        },
        swaps: [
          {
            outDriverName: 'Lance Stroll',
            inDriverName: 'Alex Albon',
            startRound,
            firstRound: startRound,
            pointsSince: 10,
          },
        ],
      })

    // Every template that could be picked for this context.
    const candidates = (ctx: CopyContext): string[] =>
      copyTemplates.team.draft
        .slice(0, -1)
        .filter((t) => t.when(ctx))
        .map((t) => t.text(ctx))

    it('names the last completed round before the swap', () => {
      const texts = candidates(bustCtx(7, [1, 2, 3, 4, 6, 7]))
      expect(texts.join(' ')).toContain('was released after round 6')
    })

    it('skips a cancelled round rather than naming it', () => {
      // Round 5 was cancelled; the replacement's first scored round is 6.
      const text = candidates(bustCtx(5, [1, 2, 3, 4, 6, 7])).join(' ')
      expect(text).toContain('was released after round 4')
      expect(text).not.toContain('round 5')
    })

    it('uses the plain variant when no round came before the swap', () => {
      for (const ctx of [bustCtx(1, [1, 2, 3]), bustCtx(null, [1, 2, 3])]) {
        const texts = candidates(ctx)
        expect(texts.length).toBeGreaterThan(0)
        expect(texts.join(' ')).toContain('was eventually released')
        expect(texts.join(' ')).not.toMatch(/after round/)
      }
    })
  })

  it('says "ahead of round" with a completed round, not a cancelled one', () => {
    const swap = (
      out: string,
      inn: string,
      startRound: number
    ): CopyContext['swaps'][number] => ({
      outDriverName: out,
      inDriverName: inn,
      startRound,
      firstRound: null,
      pointsSince: 5,
    })
    const ctx = plainCtx({
      arcRounds: [1, 2, 3, 4, 6, 7],
      swaps: [
        swap('Lance Stroll', 'Alex Albon', 5),
        swap('Alex Albon', 'Lance Stroll', 7),
      ],
    })
    const text = copyFor('swaps', ctx, 'x')
    expect(text).toContain('You dropped Lance Stroll')
    expect(text).toContain('ahead of round 6')
    expect(text).not.toContain('round 5')
  })

  it('adds the tanking aside when the team behind was tanking', () => {
    const ctx = plainCtx({
      teamBehind: ref(6, 'Tanking for 2027', 'tanking-for-2027'),
      teamCount: 6,
    })
    expect(copyFor('finish', ctx, '5-2026-finish')).toContain(
      'to be fair, tanking'
    )
  })

  it('skips the tanking aside unless the tanking team finished last', () => {
    const ctx = plainCtx({
      teamBehind: ref(6, 'Tanking for 2027', 'tanking-for-2027'),
      teamCount: 8,
    })
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      expect(copyFor('finish', ctx, seed)).not.toContain('tanking')
    }
  })

  it('returns the plain template exactly for a plain-voice card with no matching variant', () => {
    expect(copyFor('places', plainCtx(), '5-2026-places')).toBe(
      'No places made up on Sundays.'
    )
    expect(
      copyFor('places', plainCtx({ placesGained: 12 }), '5-2026-places')
    ).toBe('12 places made up on Sundays.')
  })

  it('has no joke in the plain card kinds', () => {
    const plainKinds = ['best', 'form', 'mvp', 'places', 'dnfs', 'arc'] as const
    for (const kind of plainKinds) {
      const texts = copyTemplates.team[kind].map((t) => t.text(richCtx()))
      for (const text of texts) {
        expect(text).not.toMatch(/apparently|annoyingly|fairness|to be fair/i)
      }
    }
    const zeroWins = plainCtx({
      form: {
        roundWins: 0,
        podiumRounds: 6,
        longestTopThreeStreak: { length: 3, fromRound: 1, toRound: 3 },
      },
    })
    expect(copyFor('form', zeroWins, '5-2026-form')).toBe(
      'Zero round wins, 6 top-three rounds.'
    )
  })

  it('states the league-best line only when the best weekend was the league best', () => {
    const top = plainCtx({ best: weekend(60) })
    expect(copyFor('best', top, '5-2026-best')).toContain(
      'The most anyone scored in one round all year.'
    )
    expect(copyFor('best', plainCtx(), '5-2026-best')).not.toContain(
      'most anyone'
    )
  })

  it('uses the rivalry line for a team that won more rounds yet finished behind', () => {
    const ctx = plainCtx({
      rivals: {
        ahead: { team: ref(4, 'Ahead Racing'), h2h: h2h(13, 11) },
        behind: null,
      },
    })
    expect(copyFor('rivalry', ctx, '5-2026-rivalry')).toBe(
      'You beat Ahead Racing (Principal) in 13 of 24 rounds and still finished behind them.'
    )
  })

  it('mentions the bust that was released after the swap', () => {
    const ctx = richCtx()
    const texts = copyTemplates.team.draft
      .filter((t) => t.when(ctx))
      .map((t) => t.text(ctx))
    expect(texts).toContain(
      'Lance Stroll, taken 3rd, was released after round 1. No hard feelings, mostly.'
    )
  })

  it('writes the reversed swap line', () => {
    const ctx = richCtx()
    const texts = copyTemplates.team.swaps
      .filter((t) => t.when(ctx))
      .map((t) => t.text(ctx))
    expect(texts.some((t) => t.includes("Growth isn't always linear"))).toBe(
      true
    )
  })

  it('words a tied total as level on points rather than a zero gap', () => {
    const ahead = plainCtx({ gapAhead: 0 })
    const behind = plainCtx({ gapBehind: 0 })
    expect(copyFor('finish', ahead, '5-2026-finish')).toBe(
      'Finished 5th, level on 120 points with Ahead Racing (Principal).'
    )
    expect(copyFor('finish', behind, '5-2026-finish')).toBe(
      'Finished 5th, level on 120 points with Behind Racing (Principal).'
    )
    const second = plainCtx({
      position: 2,
      gapAhead: 0,
      teamBehind: ref(6, 'Tanking for 2027', 'tanking-for-2027'),
      gapBehind: 0,
    })
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      for (const c of [ahead, behind, second]) {
        expect(copyFor('finish', c, seed)).not.toMatch(/\b0 points/)
      }
    }
    const tiedRivals = plainCtx({ gapAhead: 0, gapBehind: 0 })
    expect(copyFor('rivalry', tiedRivals, 'x')).not.toMatch(/\b0 points/)
  })

  it('only jokes in the outro where the data gives a hook', () => {
    const plan = 'Maybe bring a plan'
    const midTable = plainCtx() // 40 points off the team above
    expect(copyFor('outro', midTable, '5-2026-outro')).toBe(
      "See you at next year's draft."
    )
    const close = plainCtx({ gapAhead: 7 })
    expect(copyFor('outro', close, '5-2026-outro')).toBe(
      "See you at next year's draft."
    )
    const last = plainCtx({ teamBehind: null, gapBehind: null })
    expect(copyFor('outro', last, '5-2026-outro')).toContain('only way is up')
    const champs = plainCtx({
      position: 1,
      teamAhead: null,
      gapAhead: null,
    })
    expect(copyFor('outro', champs, '5-2026-outro')).toContain('aiming at you')
    expect(copyFor('outro', leagueCtx(), 'league-2026-outro')).toBe(
      "See you at next year's draft."
    )
    const bigChamps = leagueCtx({
      biggestWeekend: {
        ...leagueCtx().biggestWeekend,
        team: ref(1, 'Winners'),
      },
    })
    expect(copyFor('outro', bigChamps, 'league-2026-outro')).toContain(
      'biggest round of the year'
    )
    expect(copyFor('outro', bigChamps, 'league-2026-outro')).not.toContain(plan)
  })

  it("calls the big weekend 'their' high point", () => {
    const ctx: ShoutoutContext = {
      ...plainCtx(),
      shoutout: {
        teamId: 5,
        award: 'big-weekend',
        title: 'Big weekend',
        stat: '+40',
      } as ShoutoutContext['shoutout'],
    }
    const text = copyFor('shoutout', ctx, '5-2026-shoutout')
    expect(text).toContain('their high point of the season')
    expect(text).not.toContain('the high point of the season')
  })

  it('does not claim swaps were good ideas', () => {
    for (const t of copyTemplates.team.swaps) {
      expect(t.text(richCtx())).not.toMatch(/good ideas/)
    }
  })

  it('writes shoutout copy that always includes a fact', () => {
    const ctx: ShoutoutContext = {
      ...plainCtx(),
      shoutout: {
        teamId: 5,
        award: 'vibes',
        title: 'Here for the vibes',
        stat: '120 PTS',
      },
    }
    expect(copyFor('shoutout', ctx, '5-2026-shoutout')).toContain('120')
  })

  it('pluralises the late-charger points', () => {
    const copy = (stat: string) =>
      copyFor(
        'shoutout',
        {
          ...plainCtx(),
          shoutout: {
            teamId: 5,
            award: 'late-charger',
            title: 'Late charger',
            stat,
          },
        },
        '5-2026-shoutout'
      )
    expect(copy('1 PTS')).toBe(
      '1 point scored over the final third of the season.'
    )
    expect(copy('12.5 PTS')).toContain('12.5 points scored')
  })

  it('writes league copy for each league kind', () => {
    expect(
      copyFor('league-intro', leagueCtx(), 'league-2026-league-intro')
    ).toContain('1600')
    expect(
      copyFor('league-order', leagueCtx(), 'league-2026-league-order')
    ).toContain('166 points')
    expect(
      copyFor('league-biggest', leagueCtx(), 'league-2026-league-biggest')
    ).toContain('61')
    expect(copyFor('outro', leagueCtx(), 'league-2026-outro')).toContain(
      "next year's draft"
    )
  })
})

describe('template tables', () => {
  const allTables: [string, { when: (c: never) => boolean }[]][] = [
    ...Object.entries(copyTemplates.team),
    ['shoutout', copyTemplates.shoutout],
    ...Object.entries(copyTemplates.league),
  ]

  it('ends every kind with an unconditional template', () => {
    for (const [kind, templates] of allTables) {
      const last = templates[templates.length - 1]
      expect(last.when(plainCtx() as never), kind).toBe(true)
      expect(last.when(leagueCtx() as never), kind).toBe(true)
    }
  })

  it('has templates that never print undefined, NaN or a raw placeholder', () => {
    const shoutoutCtx = (award: ShoutoutContext['shoutout']['award']) =>
      ({
        ...richCtx(),
        shoutout: { teamId: 5, award, title: 'T', stat: 'S' },
      } as ShoutoutContext)
    const check = (text: string) =>
      expect(text).not.toMatch(/undefined|NaN|\{|\}|null/)
    for (const [, templates] of Object.entries(copyTemplates.team)) {
      for (const t of templates) check(t.text(richCtx()))
      check(templates[templates.length - 1].text(plainCtx()))
    }
    const awards = [
      'champion',
      'grid-climber',
      'big-weekend',
      'late-charger',
      'draft-genius',
      'mr-consistent',
      'boom-or-bust',
      'wheeler-dealer',
      'iron-man',
      'comeback',
      'vibes',
    ] as const
    for (const award of awards) {
      for (const t of copyTemplates.shoutout) check(t.text(shoutoutCtx(award)))
    }
    const pairs = [1, 2].map((n) => ({
      lastName: `Name${n}`,
      name: `The Name${n}s`,
      teams: [ref(n * 2, `Team ${n * 2}`), ref(n * 2 + 1, `Team ${n * 2 + 1}`)],
      points: 100 - n,
      position: n,
    }))
    for (const templates of Object.values(copyTemplates.league)) {
      for (const t of templates) check(t.text(leagueCtx({ couples: pairs })))
    }
  })
})

describe('team labels in copy', () => {
  it('names other teams with their principal first name', () => {
    const ctx = plainCtx({
      gapAhead: 0,
      teamAhead: { ...ref(4, 'Turbo Team Racing'), principal: 'Jeremy Smith' },
    })
    expect(copyFor('finish', ctx, '5-2026-finish')).toBe(
      'Finished 5th, level on 120 points with Turbo Team Racing (Jeremy).'
    )
  })

  it('falls back to the bare name when the principal is blank', () => {
    const ctx = plainCtx({
      gapAhead: 0,
      teamAhead: { ...ref(4, 'Turbo Team Racing'), principal: '' },
    })
    expect(copyFor('finish', ctx, '5-2026-finish')).toBe(
      'Finished 5th, level on 120 points with Turbo Team Racing.'
    )
  })

  it('labels teams in the rivalry, league and shoutout lines', () => {
    const named = (id: number, name: string) => ({
      ...ref(id, name),
      principal: 'Sam Jones',
    })
    const rival = plainCtx({
      rivals: {
        ahead: { team: named(4, 'Ahead Racing'), h2h: h2h(1, 3) },
        behind: null,
      },
    })
    expect(copyFor('rivalry', rival, 'x')).toContain('Ahead Racing (Sam)')
    const league = leagueCtx({
      spread: 40,
      first: { team: named(1, 'Winners'), points: 400 },
      last: { team: named(2, 'Backmarkers'), points: 360 },
    })
    expect(copyFor('league-order', league, 'x')).toContain(
      'first (Winners (Sam)) to last (Backmarkers (Sam))'
    )
    expect(
      copyFor(
        'league-biggest',
        leagueCtx({
          biggestWeekend: {
            ...leagueCtx().biggestWeekend,
            team: named(3, 'Big Day'),
          },
        }),
        'x'
      )
    ).toContain('Big Day (Sam) scored')
    const champ: ShoutoutContext = {
      ...plainCtx({ team: named(5, 'Champs') }),
      shoutout: {
        teamId: 5,
        award: 'champion',
        title: 'Champion',
        stat: '1 PTS',
      },
    }
    expect(copyFor('shoutout', champ, 'x')).toContain('Champs (Sam) won')
  })

  it('drops the retired jokes', () => {
    const last = plainCtx({
      position: 8,
      teamAhead: ref(7, 'Above'),
      gapAhead: 12,
      teamBehind: null,
      gapBehind: null,
    })
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      expect(copyFor('finish', last, seed)).not.toContain('hold the table up')
    }
    expect(copyFor('finish', last, 'a')).toBe('Finished 8th with 120 points.')
  })
})

describe('couples copy', () => {
  const pair = (name: string, points: number, ids: number[]) => ({
    lastName: name,
    name: `The ${name}s`,
    teams: ids.map((id) => ref(id, `Team ${id}`)),
    points,
    position: 0,
  })
  const withCouples = (
    list: ReturnType<typeof pair>[],
    over: Partial<LeagueContext> = {}
  ) =>
    leagueCtx({
      couples: list.map((c, i) => ({ ...c, position: i + 1 })),
      ...over,
    })

  it('states the household title with combined points', () => {
    const ctx = withCouples([
      pair('Ehrlich', 1230.5, [2, 7]),
      pair('Philipson', 1188, [3, 5]),
    ])
    expect(copyFor('couples', ctx, 'x')).toBe(
      'The Ehrlichs took the household title with 1230.5 combined points.'
    )
  })

  it('adds an aside only for a 1 to 5 point margin', () => {
    const close = withCouples([
      pair('Ehrlich', 1000, [2, 7]),
      pair('Philipson', 997, [3, 5]),
    ])
    expect(copyFor('couples', close, 'x')).toBe(
      'The Ehrlichs took the household title with 1000 combined points. That was 3 points ahead of The Philipsons.'
    )
    for (const margin of [0.5, 6, 40]) {
      const ctx = withCouples([
        pair('Ehrlich', 1000, [2, 7]),
        pair('Philipson', 1000 - margin, [3, 5]),
      ])
      expect(copyFor('couples', ctx, 'x')).toBe(
        'The Ehrlichs took the household title with 1000 combined points.'
      )
    }
  })

  it('notes a couple that holds first and last place', () => {
    const ctx = withCouples(
      [pair('Ehrlich', 1000, [1, 8]), pair('Philipson', 700, [3, 5])],
      {
        first: { team: ref(1, 'Winners'), points: 500 },
        last: { team: ref(8, 'Slowpokes'), points: 50 },
      }
    )
    expect(copyFor('couples', ctx, 'x')).toContain(
      'One of their teams finished first overall, the other last.'
    )
  })

  it('does not mention a margin for a single couple', () => {
    const ctx = withCouples([pair('Ehrlich', 1000, [2, 7])])
    expect(copyFor('couples', ctx, 'x')).toBe(
      'The Ehrlichs took the household title with 1000 combined points.'
    )
  })
})
