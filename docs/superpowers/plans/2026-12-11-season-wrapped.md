# Season Wrapped Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> On approval, the first step is to copy this file to `docs/superpowers/plans/2026-12-11-season-wrapped.md` in the repo. Plan mode only allows writing here.

**Goal:** Build `/[season]/wrapped`, a full-screen, tap-through season recap for each fantasy team, styled as "pit board stories" and ending with a shoutout for every team.

**Architecture:**
- `fetchWrappedInput` reads Supabase on the server and turns the rows into a flat `WrappedInput`.
- Pure functions in `client/helpers/wrapped/` compute every stat, award and copy line into a `WrappedData` object, which is passed to the page as props.
- A client-side `StoryPlayer` steps through the cards for the selected team. The page doesn't use `Layout`.

**Tech stack:** Next 13.5 (pages router), React 18, TypeScript 4.9, Tailwind, Recharts (already installed), Supabase JS, and Vitest (new, dev-only, for the pure helpers).

**Spec:**
- Design sections in this file, below the tasks.
- Approved mockups: https://claude.ai/artifact/4djkt8XPUxmPW8Lq7V5YMY

## Global constraints
- Run every command from `client/`. Work on the `feature/season-wrapped` branch: check out `main`, `git pull`, then create the branch.
- Race points = `finish_position_points + grid_difference_points`.
- `grid_difference` is signed: grid position − finish position, so a positive value means places gained. The data generator stores 0 for DNFs.
- Starting grid = finish + `grid_difference`. Show "P{finish} from P{grid}" only when `grid_difference > 0`.
- Places gained = sum of `max(0, grid_difference)`.
- A DNF is `is_dnf === true` or `finish_position` of 0 or null. Show it as "DNF", never "P0".
- Ignore result rows with a null `constructor_id` for team stats. They are kept only for driver-level ranks, such as the draft points rank.
- Nullable race fields (`location`, `name`, `country`, `round_number`) are normalised in `mapRows`. A missing text field becomes `''`. A missing `round_number` is replaced by the race's index in `start_date` order.
- Card colours come from `COLORS_BY_CONSTRUCTOR[season][normalizeConstructorName(name)]`. Fallback is `{primary:'#2E3135', secondary:'#F2F3F5', tertiary:'#FFCC00', numberBackground:'#1F2225'}`.
- Fixed colours:
  - Board `#1F2225`
  - Board slot `#282C30`
  - Chalk `#F2F3F5`
  - Muted on board `#B9BEC4`
  - Tarmac `#2E3135`
  - Marshal yellow `#FFCC00` (focus rings only)
- Fonts:
  - Big Shoulders Display 700/900 for board numbers and headlines.
  - Saira Condensed 400/600 for everything else.
  - No all-caps except text written on a board.
- Copy voice: every card has a plain fact line. Add a dry aside only where the data gives a real hook (a near miss, a swap reversed, a team name that fits the result). Aim for roughly half the cards, and make the rest plain, matching the mockup canvas.
  - Joke cards: intro, finish, rivalry, toughest weekend, draft, swaps, shoutouts, league order and league biggest weekend.
  - Plain cards: best weekend, form, MVP, places, DNFs, arc and league intro.
  - A joke template only wins when its `when` condition is true. Otherwise the plain line is used, so no card is forced to be funny.
- Jokes only state facts from the data. Never claim things about people that aren't in the data, and keep it to friendly ribbing for the team that finished last.
- Accessibility:
  - Tap targets at least 44px and a visible focus ring.
  - Turn off all animation when `prefers-reduced-motion` is set.
  - Put `aria-live="polite"` on the current card.
- No new runtime dependencies. Vitest is the only new dev dependency.

## Review focus
1. **Season not finished:** the 2026 season is over, so Wrapped is a final recap with no "so far" copy. If a season with any round missing results is opened (a future 2027, or a data gap), the page shows one board card instead: "Wrapped unlocks after the final round." Stats code still only counts rounds that have results. Tested in Task 2 and Task 5.
2. **Team with no swaps, or a season with no `draft_selection` rows:** the swaps card and the draft card are left out of the sequence, not shown empty. Tested in Task 3 and Task 6.
3. **Teams tied on points:** standings, final order and award tie-breaks are deterministic (points descending, then name ascending). Tested in Task 2 and Task 4.
4. **Saved identity that is missing or not in this season's teams:** the team picker shows first instead of a crash. Tested in Task 6 (`resolveInitialTeam`).
5. **Team name with no colour entry for the season:** the fallback livery is used. Tested in Task 5.

---

### Task 1: Vitest harness and input types

**Files:**
- Modify: `client/package.json`. Add `"test": "vitest run"` to scripts and `vitest@1.6.0` to devDependencies.
- Create: `client/vitest.config.ts`. Set node environment and the `@/` alias to the client root, to match the tsconfig paths.
- Create: `client/helpers/wrapped/types.ts`
- Create: `client/helpers/wrapped/__fixtures__/season.ts`
- Test: `client/helpers/wrapped/__tests__/fixture.test.ts`

**Interfaces:**

Produces:

```ts
export interface TeamRef { id: number; name: string; principal: string; normalized: string }
export interface RaceRef { id: number; round: number; name: string; country: string; location: string; startDate: string }
export interface ResultRow { raceId: number; round: number; constructorId: number | null; driverId: number;
  driverName: string; finishPosition: number | null; finishPoints: number; gridPoints: number;
  gridDifference: number; isDnf: boolean; driverNumber: number | null; imageUrl: string | null }
export interface PickRow { constructorId: number; driverId: number; driverName: string; pickNumber: number }
export interface SwapRow { constructorId: number; outDriverId: number | null; outDriverName: string | null;
  inDriverId: number; inDriverName: string; createdAt: string }
export interface WrappedInput { season: string; teams: TeamRef[]; races: RaceRef[]; results: ResultRow[]; picks: PickRow[]; swaps: SwapRow[] }
```

It also exports `makeFixture(overrides?: Partial<WrappedInput>): WrappedInput`. The fixture has:
- 4 teams (ids 1–4), 2 drivers each, and 3 races.
- Results for rounds 1–2 only, so round 3 is incomplete.
- Team 2 has one swap (out "Lance Stroll", in driver 9 "Alex Albon", `createdAt` before round 2).
- Picks numbered 1–8.
- One result row with `constructorId: null`: Lance Stroll in round 2, after he was swapped out.

It also exports `makeLeague(n: number, rounds = 6): WrappedInput`, a deterministic league of `n` teams. Driver points follow a fixed formula from team index and round, so there are no random values. It is used for the 8-team and 12-team tests.

- [ ] **Step 1:** Write `fixture.test.ts`. It asserts that `makeFixture().teams.length === 4`, that `results.every(r => r.round <= 2)`, and that `makeFixture({ swaps: [] }).swaps` is empty.
- [ ] **Step 2:** Run `yarn test`. Expected: FAIL (module not found).
- [ ] **Step 3:** Install Vitest (`yarn add -D vitest@1.6.0`), then add the config, types and fixture.
- [ ] **Step 4:** Run `yarn test`. Expected: PASS, 1 file.
- [ ] **Step 5:** Commit with message `chore: add vitest and wrapped input types`.

### Task 2: Core stats

**Files:**
- Create: `client/helpers/wrapped/stats.ts`
- Test: `client/helpers/wrapped/__tests__/stats.test.ts`

**Interfaces:**

Consumes the Task 1 types. Produces:
- `racePoints(r: ResultRow): number`
- `completedRounds(input): number[]`: rounds that have any result, ascending.
- `teamTotals(input): Record<number, number>`
- `finalOrder(input): { teamId: number; points: number; position: number }[]`: points descending, then team name ascending.
- `standingsByRound(input): Record<number, number[]>`: position after each completed round, using the same tie-break.
- `interface WeekendStat { round: number; raceName: string; country: string; points: number; drivers: { name: string; points: number; finish: number | null; grid: number | null }[] }`
- `weekends(input, teamId): { best: WeekendStat; worst: WeekendStat }`: on a tie, best takes the earliest round and worst takes the latest.
- `mvp(input, teamId): { driverName: string; points: number; share: number }`: `share` is a fraction from 0 to 1.
- `placesGained(input, teamId): number`: the sum of `max(0, gridDifference)`.
- `roundTotals(input): Record<number, Record<number, number>>`: round → teamId → points.
- `form(input, teamId): { roundWins: number; podiumRounds: number; longestTopThreeStreak: { length: number; fromRound: number; toRound: number } }`
  - A round win means the team scored the most points of any team in that round. A tie counts as a win for every tied team.
  - A podium round means the team was in the top 3 of that round's team totals.
- `headToHead(input, teamId, otherId): { wins: number; losses: number; ties: number; bestMargin: { round: number; margin: number } | null }`: compared round by round on team totals.
- `dnfs(input, teamId): { count: number; costliest: { raceName: string; driverName: string } | null }`: the costliest DNF is the one in the round where the team scored fewest points.

- [ ] **Step 1:** Write tests with values computed by hand from the fixture:
  - `teamTotals`
  - `finalOrder` with a forced points tie between teams 3 and 4 (the alphabetical name comes first)
  - `Object.keys(standingsByRound(f)).length === 4` and `standingsByRound(f)[1].length === 2`, because round 3 is incomplete
  - `teamTotals` ignores the null-constructor row
  - `placesGained` doesn't count a negative `gridDifference`
  - `form`: `roundWins` and `podiumRounds` for team 1, computed by hand from the fixture, and a tied round counting as a win for both teams
  - `headToHead(f, 1, 2)`: wins + losses + ties = 2 (completed rounds), and `headToHead(f, 2, 1)` mirrors it
  - best and worst weekend rounds
  - `mvp(...).share` to 2 decimals
  - `placesGained === sum(gridPoints) * 2`
  - `dnfs(...)` with one DNF row, and `count === 0` with `costliest === null` when there are none
- [ ] **Step 2:** Run `yarn test stats`. Expected: FAIL.
- [ ] **Step 3:** Implement `stats.ts`. Reuse `sum` from `@/helpers/utils`.
- [ ] **Step 4:** Run `yarn test stats`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat(wrapped): core team stats`.

### Task 3: Draft verdict and swaps

**Files:**
- Create: `client/helpers/wrapped/draft.ts`
- Test: `client/helpers/wrapped/__tests__/draft.test.ts`

**Interfaces:**

Consumes `racePoints` and the Task 1 types. Produces:
- `interface Verdict { driverName: string; pickNumber: number; pointsRank: number }`
- `draftVerdict(input, teamId): { steal: Verdict | null; bust: Verdict | null }`
  - `pointsRank` is the driver's rank by season points among all drafted drivers, counting every result row for that driver whichever team it was for.
  - value = `pickNumber − pointsRank`.
  - Steal is the highest value, only when it is above 0. Bust is the lowest value, only when it is below 0.
  - Both are `null` when there are no picks.
- `interface SwapImpact { outDriverName: string; inDriverName: string; firstRound: number | null; pointsSince: number }`
- `swapImpact(input, teamId): SwapImpact[]`
  - `firstRound` is the round of the incoming driver's first result row for `teamId`, or `null` if there isn't one. This doesn't depend on dates.
  - `outDriverName` is shown as "an empty seat" when it is null.
  - `pointsSince` is the incoming driver's points scored for `teamId`.

- [ ] **Step 1:** Write tests:
  - Steal and bust on fixture picks, with exact `pickNumber` and `pointsRank`.
  - `draftVerdict(makeFixture({picks: []}), 1)` gives `{steal: null, bust: null}`.
  - Team 2's `swapImpact` has length 1 with `pointsSince` equal to driver 9's team-2 points.
  - Team 1's `swapImpact` is empty.
- [ ] **Step 2:** Run `yarn test draft`. Expected: FAIL.
- [ ] **Step 3:** Implement `draft.ts`.
- [ ] **Step 4:** Run `yarn test draft`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat(wrapped): draft verdict and swap impact`.

### Task 4: Shoutouts, one per team

**Files:**
- Create: `client/helpers/wrapped/shoutouts.ts`
- Test: `client/helpers/wrapped/__tests__/shoutouts.test.ts`

**Interfaces:**

Consumes Task 2 and Task 3. Produces:
- `type AwardId = 'champion' | 'grid-climber' | 'big-weekend' | 'late-charger' | 'draft-genius' | 'mr-consistent' | 'boom-or-bust' | 'wheeler-dealer' | 'iron-man' | 'comeback' | 'vibes'`
- `interface Shoutout { teamId: number; award: AwardId; title: string; stat: string }`
- `assignShoutouts(input): Shoutout[]`: one entry per team, ordered by final position.

Awards in priority order (title, metric, which direction wins, and `stat` format):

| Award id | Title | Metric (winner) | `stat` |
|---|---|---|---|
| `champion` | Champion | total points (highest) | `"{n} PTS"` |
| `grid-climber` | Grid climber | places gained (highest) | `"+{n}"` |
| `big-weekend` | Big weekend | best single-round points (highest) | `"+{n}"` |
| `late-charger` | Late charger | points in the last third of completed rounds (highest) | `"{n} PTS"` |
| `draft-genius` | Draft genius | best steal value (highest) | `"PICK {pick}"` |
| `mr-consistent` | Mr. Consistent | standard deviation of round points (lowest) | `"±{n}"` |
| `boom-or-bust` | Boom or bust | standard deviation of round points (highest) | `"±{n}"` |
| `wheeler-dealer` | Wheeler-dealer | number of swaps (highest, must be above 0) | `"{n} SWAPS"` |
| `iron-man` | Iron man | DNF count (lowest) | `"{n} DNFS"` |
| `comeback` | Comeback | position at the midpoint minus final position (highest) | `"+{n} PLACES"` |

Algorithm:
- Go through the awards in order. Give each award to the best-ranked team that has no award yet.
- Ties go to the team with the better final position.
- An award is also skipped when every team has the same value for its metric.
- Awards that no team qualifies for are skipped. `draft-genius` needs picks, and `wheeler-dealer` needs a swap count above 0.
- Any team still without an award gets `vibes` (title "Here for the vibes", stat `"{points} PTS"`). This is the only award more than one team can get, and it guarantees every team has one.
- Round numbers in `stat` to 1 decimal place, and leave off a trailing `.0`.

- [ ] **Step 1:** Write tests:
  - The result has `teams.length` entries, and no team id repeats.
  - The top team gets `champion`.
  - When no team has swaps, `wheeler-dealer` goes to nobody and every team still gets an award.
  - With 12 teams (more teams than awards), the last 2 teams by final position get `vibes`.
  - With `makeLeague(8)`, all 8 award ids are unique.
  - In `makeLeague(8)` where every team has 0 DNFs, `iron-man` is skipped, because no award goes out when every team ties on its metric.
- [ ] **Step 2:** Run `yarn test shoutouts`. Expected: FAIL.
- [ ] **Step 3:** Implement `shoutouts.ts`.
- [ ] **Step 4:** Run `yarn test shoutouts`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat(wrapped): assign one shoutout per team`.

### Task 5: Copy lines and `buildWrapped`

**Files:**
- Create: `client/helpers/wrapped/copy.ts`
- Create: `client/helpers/wrapped/index.ts`
- Test: `client/helpers/wrapped/__tests__/copy.test.ts`
- Test: `client/helpers/wrapped/__tests__/build.test.ts`

**Interfaces:**

Consumes Tasks 2–4. Produces:
- `seededPick<T>(seed: string, options: T[]): T`: FNV-1a hash modulo the number of options.
- `type CardKind = 'intro' | 'finish' | 'rivalry' | 'best' | 'worst' | 'form' | 'mvp' | 'draft' | 'places' | 'dnfs' | 'swaps' | 'arc' | 'shoutout' | 'outro' | 'league-intro' | 'league-order' | 'league-biggest'`
- `copyFor(kind: CardKind, ctx: CopyContext, seed: string): string`
  - `CopyContext` = `Omit<TeamWrapped, 'copy'> & { isComplete: boolean; teamAhead: TeamRef | null; teamBehind: TeamRef | null; leagueBestRoundPoints: number }`
  - `buildWrapped` builds the context first, then fills `copy`.
  - Each kind has templates of the form `{ when: (ctx) => boolean, text: (ctx) => string }`. Pick with `seededPick` among the templates whose `when` is true. The last template always has `when: () => true` and no joke.
- `interface TeamWrapped`, with these fields:
  - `team: TeamRef`
  - `colors: { primary: string; secondary: string; tertiary: string; numberBackground: string }`
  - `position: number`, `points: number`
  - `gapAhead: number | null`, `gapBehind: number | null`
  - `best: WeekendStat`, `worst: WeekendStat`
  - `mvp`, `draft`, `placesGained`, `dnfs`, `swaps` (the results of the Task 2 and 3 functions)
  - `arc: number[]`
  - `form`: the result of `form(...)`
  - `leagueShare: number`: the team's points as a fraction of all league points.
  - `bestClimb: { driverName: string; round: number; from: number; to: number } | null`: the row with the largest positive `gridDifference`, where `from` = finish + `gridDifference` and `to` = finish.
  - `rivals: { ahead: { team: TeamRef; h2h: H2H } | null; behind: { team: TeamRef; h2h: H2H } | null }`, where `H2H` is the return type of `headToHead`.
  - `copy: Partial<Record<CardKind, string>>`
- `interface WrappedData`, with these fields:
  - `season: string`
  - `isComplete: boolean`, `roundsCompleted: number`, `totalRounds: number`
  - `teams: TeamWrapped[]` (in final order)
  - `shoutouts: (Shoutout & { copy: string })[]`
  - `league: { biggestWeekend: { teamId: number; round: number; raceName: string; location: string; points: number }; totalPoints: number; copy: Partial<Record<CardKind, string>> }`
- `buildWrapped(input: WrappedInput): WrappedData`: the result must be JSON-serialisable (no `undefined` values), because it goes through `getServerSideProps`.

Template examples taken from the mockups. Write 2–3 per card kind in this voice:
- **finish** (gap to P1 under 25): "{Gap} points short of the title, or about one decent {mvpSurname} weekend."
- **finish** (team behind has `normalized` containing `tanking`): "…who were, to be fair, tanking."
- **best:** "The most anyone scored in one round all year." Use this only when the best weekend is the league-wide highest.
- **draft** (bust was later swapped out): "{bust}, taken {ordinal(pick)}, was released after round {n}. No hard feelings, mostly."
- **rivalry:** "You beat {ahead} in {wins} of {rounds} rounds and still finished behind them." Use this when `wins > losses` and the rival ahead still finished higher.
- **form** (`roundWins === 0`): "Zero round wins, {podiumRounds} podiums. Consistency is a strategy, apparently."
- **outro:** "See you at next year's draft. Maybe bring a plan."
- No "so far" variants. Copy assumes a finished season, because the page is gated on `isComplete` (see Task 9).

Reuse `ordinal` from `@/helpers/utils`.

- [ ] **Step 1:** Write the tests.
  - In `copy.test.ts`:
    - `seededPick('1-2026', [a, b, c])` returns the same value on repeated calls.
    - A context matching no joke template returns the plain fallback.
    - A finish context with a 9-point gap includes "one decent".
    - For a plain-voice card (`places`) whose context matches no joke condition, `copyFor` returns the plain template exactly.
  - In `build.test.ts`:
    - `buildWrapped(makeFixture())` has `isComplete === false` and `roundsCompleted === 2`.
    - Each `arc` has length 2.
    - `teams[0].gapAhead === null`.
    - `JSON.parse(JSON.stringify(data))` deep-equals `data`.
    - A team named `"Nobody"` gets the fallback colours.
    - The leader has `rivals.ahead === null`, and the last team has `rivals.behind === null`.
    - `league.biggestWeekend.points` equals the max of `roundTotals` across every round and team.
    - The `leagueShare` values sum to 1 (to 2 decimals).
- [ ] **Step 2:** Run `yarn test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `copy.ts` and `index.ts`.
- [ ] **Step 4:** Run `yarn test`. Expected: all PASS.
- [ ] **Step 5:** Commit with message `feat(wrapped): copy lines and buildWrapped`.

### Task 6: Story sequence and player logic

**Files:**
- Create: `client/helpers/wrapped/story.ts`
- Test: `client/helpers/wrapped/__tests__/story.test.ts`

**Interfaces:**

Consumes `TeamWrapped`, `WrappedData` and `CardKind`. Produces:
- `buildSequence(team: TeamWrapped, data: WrappedData): { kind: CardKind; shoutoutIndex?: number }[]`
  - Order: intro, finish, rivalry, best, worst, form, mvp, draft, places, dnfs, swaps, arc, one `shoutout` per team, outro.
  - Leave out `rivalry` only when the team has neither a rival ahead nor one behind (a league of 1).
- `buildLeagueSequence(data: WrappedData): { kind: CardKind; shoutoutIndex?: number }[]`: league-intro, league-order, league-biggest, one `shoutout` per team, outro.
  - Leave out `draft` when both `steal` and `bust` are null. Leave out `swaps` when the team has none.
- `type StoryAction = { type: 'next' } | { type: 'prev' } | { type: 'goto'; index: number } | { type: 'pause' } | { type: 'resume' }`
- `storyReducer(state: { index: number; paused: boolean }, action: StoryAction, total: number)`: clamps the index to `[0, total - 1]`. `next` on the last card stays on the last card.
- `type Selection = number | 'league'`, where `'league'` comes from the "Whole league" option on the picker.
- `resolveInitialTeam(stored: string | null, season: string, teamIds: number[]): number | null`
  - `stored` is the raw localStorage value for `IDENTITY_KEY`, in the shape `{ [season]: { id } }`.
  - Returns `null` when the value is missing, invalid JSON, or names a team that isn't in `teamIds`.
- `teamCodes(names: string[]): Record<string, string>`
  - Drop a leading "The ", then take the first 3 letters of the first word, uppercased.
  - If two names produce the same code, both use the first letters of their first 3 words instead.
- `interface TowerRow { pos: number; code: string; color: string; points: number; gap: string; isSelf: boolean }`
- `towerRows(data: WrappedData, selectedId: number): TowerRow[]`
  - Returns the selected team plus one team either side (2 rows at either end of the standings).
  - The leader's `gap` is `"LEADER"`. Every other row is `"+{points of team ahead − own points}"`.
  - `color` is the team's `colors.primary`.

- [ ] **Step 1:** Write the tests:
  - `teamCodes(['The Villains','Turbo Team Racing','Tanking for 2027'])` deep-equals `{ 'The Villains':'VIL', 'Turbo Team Racing':'TUR', 'Tanking for 2027':'TAN' }`.
  - `teamCodes(['Team A','Team B'])` deep-equals `{ 'Team A':'TA', 'Team B':'TB' }`.
  - For the P2 team, `towerRows` has length 3, `rows[0].gap === 'LEADER'` and `rows[1].isSelf === true`. For the last team it has length 2.
  - The sequence for a team with no swaps has no `swaps` card.
  - The number of shoutout cards equals the number of teams.
  - `buildLeagueSequence` starts with `league-intro` and has `teams.length + 4` cards.
  - `next` at the last card stays put.
  - `prev` at 0 stays at 0.
  - `resolveInitialTeam('not json', '2026', [1])` returns `null`.
  - `resolveInitialTeam('{"2026":{"id":7}}', '2026', [1, 2])` returns `null`.
  - `resolveInitialTeam('{"2026":{"id":2}}', '2026', [1, 2])` returns `2`.
- [ ] **Step 2:** Run `yarn test story`. Expected: FAIL.
- [ ] **Step 3:** Implement `story.ts`.
- [ ] **Step 4:** Run `yarn test story`. Expected: PASS.
- [ ] **Step 5:** Commit with message `feat(wrapped): story sequence and reducer`.

### Task 7: Supabase loader and page route

**Files:**
- Create: `client/helpers/wrapped/map.ts`: `mapRows(raw: RawWrappedRows, season: string): WrappedInput`. It is pure. `RawWrappedRows` is the five Supabase result arrays, typed from the selects below. It applies the null-normalisation rules in Global constraints.
- Test: `client/helpers/wrapped/__tests__/map.test.ts`. Assert that:
  - a race with null `round_number` gets its `start_date` index
  - a result with `finish_position: 0` maps to `isDnf: true`
  - a transaction with null `current` gets `outDriverName: null`
  - a null `constructor_id` stays null
- Create: `client/lib/wrapped.ts` (the queries only, ending in `mapRows`)
- Create: `client/pages/[season]/wrapped.tsx` (data loading only in this task; it renders a placeholder `<pre>` with `roundsCompleted`)

**Interfaces:**

Consumes `WrappedInput` and `buildWrapped`. Produces:
- `fetchWrappedInput(season: string): Promise<WrappedInput>`
- Page props: `{ data: WrappedData }`

Queries, run in parallel with `Promise.all` on `supabase` from `@/lib/database`, following `pages/[season]/constructors/[name].tsx`:
- `constructor`: `constructorColumns`, with `.eq('season.year', season)`.
- `race`: `raceColumns + ', round_number'`, ordered by `start_date`.
- `driver_race_result`: a new `wrappedResultColumns` in `client/helpers/supabase.ts`. Copy `driverRaceResultColumns`, add `driver_id, finish_position, grid_difference, is_dnf` at the top level, and add `round_number` inside the existing `race!inner(...)` block. Don't add a second `race` embed. Filter with `.eq('race.season.year', season)` and add `.limit(2000)`.
- `draft_selection`: `'constructor_id, driver_id, pick_number, driver(id, first_name, last_name), constructor!inner(season!inner(year))'`, filtered by season year.
- `transaction`: `'constructor_id, created_at, current:current_driver_id(first_name,last_name), replacement:replacement_driver_id(id,first_name,last_name), season!inner(year)'`, filtered by season year.

Behaviour:
- Map driver names with `makeName`.
- Return `{ notFound: true }` when there are no teams, or no results for the season.
- `getSeasonParam(context)` supplies the season.

- [ ] **Step 1:** Implement the loader and page. Check the column names against `client/types/Supabase.ts` (`driver_race_result.is_dnf`, `finish_position`, `race.round_number`), and stop and report any that don't exist.
- [ ] **Step 2:** Run `yarn dev` and open `http://localhost:3000/2026/wrapped`. Expected: the placeholder shows `roundsCompleted` and `totalRounds`. `roundsCompleted` equals the number of 2026 races that have any `driver_race_result` rows; check that count with a Supabase SQL query. `/1999/wrapped` returns 404.
- [ ] **Step 3:** Run `yarn lint && yarn test`. Expected: no errors, and tests PASS.
- [ ] **Step 4:** Commit with message `feat(wrapped): load season data from supabase`.

### Task 8: Art, board and card components

**Interfaces:**
- Consumes `TeamWrapped`, `WrappedData`, `towerRows`, `TowerRow` and `CardKind`.
- Produces one card component per kind with props `{ team: TeamWrapped; data: WrappedData; shoutoutIndex?: number }`, plus `StoryPlayer` with props `{ cards: ReactNode[]; season: string; ink: 'dark' | 'light' }`.

**Files:**
- Create: `client/components/wrapped/StoryPlayer.tsx`
  - Uses `storyReducer`.
  - Progress segments: one 3px bar per card in the sequence. The count is `cards.length`, not a fixed 12.
  - Input: tap on the left 30% or right 70%, ←/→ keys (listen on the player element, not globally), and swipe (40px threshold).
  - Auto-advances after 7000ms. It pauses on pointerdown and resumes on pointerup, and pauses while focus is inside the card.
  - A close `<Link>` goes to `/${season}/standings`.
- Create: `client/components/wrapped/PitBoard.tsx`: `({ rows: { text: string; size: 'xl' | 'lg' | 'md'; tone?: 'chalk' | 'accent' }[] })`. Sizes are xl 200px, lg 72px and md 44px, all Big Shoulders 900, on slots of `#282C30` inside a `#1F2225` board.
- Create: `client/components/wrapped/Livery.tsx`: the stripe background. It takes `colors` and a `variant: 0 | 1 | 2 | 3` that rotates the stripe angle through 118°, 162°, 28° and 200° (taken from the mockups).
- Create the card components in `client/components/wrapped/cards/`:
  - `IntroCard`: the Cloudinary car photo (`getCloudinaryCarUrl`) when `HAS_IMAGES_BY_SEASON[season]` is true, otherwise `LiveryCar`.
  - `StatCard`: a pit board plus a fact line, plus an `art` slot that each card fills:
    - finish: `TimingTower`, and the league share as a "{n}% OF ALL POINTS" board row
    - best: `CircuitArt`
    - worst: `CircuitArt` with a yellow `Flag`
    - mvp: the driver's headshot from `driver.image_url` (add `imageUrl` to `ResultRow`) in a helmet-visor crop, falling back to the driver number on a race-number plate
    - places: `GridSlots`
    - dnfs: a red `Flag` plus a "RETIRED" `TimingTower` row
  - `RivalryCard`: two `LiveryCar`s nose to tail, with a "DRS" detection band between them. Two pit boards show the H2H against the team ahead and the team behind, as "W 11 L 13".
  - `FormCard`: a `Podium` graphic with the round wins on the top step and podium rounds on the steps beside it, plus the longest streak shown as a "R{from}–R{to}" board row.
  - `SwapsCard`: a "BOX BOX" pit board heading, then one row per swap: out → in, and points since.
  - League cards:
    - `LeagueIntroCard`: a 2×4 starting grid of `LiveryCar`s, one per team in its colours.
    - `LeagueOrderCard`: the full `TimingTower` for all teams.
    - `LeagueBiggestCard`: `CircuitArt` plus the team that scored the most in one round.
  - `ShoutoutCard` adds an `AwardIcon`.
  - `DraftCard`, `SwapsCard`, `ArcCard`, `ShoutoutCard`, `OutroCard` and `TeamPicker`.
  - `ArcCard` uses a Recharts `LineChart` with `type="stepAfter"`, a reversed Y axis over 1..teams, the selected team in `colors.primary` at strokeWidth 5, and the other teams in `#5A6068` at 2.
- Create the F1 imagery components in `client/components/wrapped/art/`. All are inline SVG or CSS, with no new assets, and each takes the team's `colors`:
  - `LiveryCar.tsx`: `({ colors, width })`, a side-profile car in a 400×120 viewBox. Copy the paths from the mockup canvas artboard `Car.dc.html`. The body is `primary`, the sidepod stripe `secondary`, and the engine fin and helmet `tertiary`. Use it on the intro (bleeding off the right edge) and at the bottom of each shoutout card, in that team's livery. When `HAS_IMAGES_BY_SEASON[season]` is true, the intro shows the real Cloudinary car photo instead.
  - `CircuitArt.tsx`: `({ location, season })`.
    - Shows `getCloudinaryCircuitUrl(location, season, { format: 'png' })` as a 196px-tall image, with `mix-blend-mode: multiply` and `filter: grayscale(1) contrast(1.4)` so it reads as an outline on the livery.
    - If `onError` fires, it hides itself and nothing replaces it.
    - Used on the best and worst weekend cards. A start-line chequer badge and a yellow dot mark the round.
  - `TimingTower.tsx`: `({ rows: TowerRow[] })`, with rows from `towerRows`.
    - Each row is a white position box, a 5px team-colour tick, the code, the points, and the gap.
    - The `isSelf` row has a `#3A2A2C` background, and its gap is shown in `colors.secondary`.
    - Used on the finish card.
  - `Tyre.tsx`: `({ compound: 'soft' | 'hard-worn' })`, a 40px tyre. The soft has a solid `#E10600` sidewall ring. The worn hard has a dashed `#F2F3F5` ring. Used as markers for the draft steal and bust.
  - `TimingScreen.tsx`: a wrapper around the arc chart.
    - `#111315` bezel with a 3px `#3A3F45` border and 10px radius.
    - Header row: "LAP {roundsCompleted}/{totalRounds}", three sector bars (`#A855F7`, `#22C55E`, `#EAB308`), and a chequer flag when the season is complete.
  - `Chequer.tsx`: `({ size })`, a band made with `repeating-conic-gradient`. Used at the top of the outro and under the car on shoutout cards.
  - `Flag.tsx`: `({ kind: 'red' | 'yellow' })`, a waving marshal's flag on a pole, as SVG.
  - `GridSlots.tsx`: `({ from: number; to: number })`, a staggered starting grid of slots with an arrow from slot `from` to slot `to`. The best single climb of the season comes from the max `gridDifference` row; add `bestClimb` to `TeamWrapped` in Task 5 with this test: it equals the max positive `gridDifference` row.
  - `Podium.tsx`: three steps labelled with numbers passed in as props.
  - `AwardIcon.tsx`: `({ award: AwardId })`. Each icon is a small inline SVG:
    - champion: trophy
    - grid-climber: up-arrow on a grid slot
    - big-weekend: purple sector bar
    - late-charger: chequered flag
    - draft-genius: soft tyre
    - mr-consistent: metronome-style timing bars
    - boom-or-bust: spark
    - wheeler-dealer: pit board
    - iron-man: helmet
    - comeback: DRS flap
    - vibes: a radio speaker
  - `LiveryCar` path data: copy it verbatim from the mockup canvas file `project/Car.dc.html`. Read it with the claude-artifacts `read_file` tool, slug `1d6c8a97-b93f-4c59-a20b-92cde8a088a3`, at the start of Task 8, then commit it as JSX in `LiveryCar.tsx`, replacing `{{primary}}`, `{{secondary}}` and `{{tertiary}}` with the colour props.
- Create: `client/styles/Wrapped.module.css` with two animations: `stripeSweep` (500ms) and `boardSettle` (400ms, translateY 12px to 0). Both are set to `animation: none` under `prefers-reduced-motion: reduce`.

- [ ] **Step 1:** Build the components and match them to the mockup canvas card by card. For a temporary visual check, render each card from `buildWrapped(makeFixture())` on the Task 7 placeholder page.
- [ ] **Step 2:** Run `yarn lint && yarn test && yarn build`. Expected: everything passes.
- [ ] **Step 3:** Commit with message `feat(wrapped): pit board cards and F1 art`.

### Task 9: Page wiring, nav link and verification

**Interfaces:**
- Consumes `buildSequence`, `resolveInitialTeam`, the cards and `StoryPlayer` from Task 8, and `IDENTITY_KEY` from `@/pages/[season]/identity`.

**Files:**
- Modify: `client/pages/[season]/wrapped.tsx`:
  - Load the fonts with `next/font/google` (`Big_Shoulders_Display` weights 700/900, `Saira_Condensed` weights 400/600), applied as CSS variables on the page root.
  - When `data.isComplete` is false, render only a single board card reading "Wrapped unlocks after the final round", with a link back to standings.
  - Set the team from `resolveInitialTeam(localStorage.getItem(IDENTITY_KEY), ...)`, or show `TeamPicker` when it returns null.
  - `TeamPicker` lists every team as a livery chip, plus a first option, "Whole league". Choosing it sets the `Selection` to `'league'`, which plays `buildLeagueSequence`.
  - Team chips under the desktop card include "Whole league" too.
  - On desktop, centre the card at 9:16 on `#2E3135`, with prev/next buttons and team chips beneath it.
  - Don't use `Layout`. Set the `<Head>` title to "{season} Wrapped".
- Modify: `client/components/Header.tsx`: add `{ href: \`/${season}/wrapped\`, title: 'Wrapped' }` to `routes`, after Race Points.

- [ ] **Step 1:** Replace the placeholder page with the player. Build the sequence with `buildSequence`, then map each `kind` to its card.
- [ ] **Step 2:** Run `yarn lint && yarn test && yarn build`. Expected: everything passes.
- [ ] **Step 3:** Run `yarn dev` and check `/2026/wrapped`, `/2025/wrapped` and `/2024/wrapped` (a season without car images):
  - Go through every card using taps, arrow keys and swipes.
  - Switch teams.
  - Check that the shoutouts show each team once, each with a different award unless it's `vibes`.
  - Check that total points match `/[season]/standings` and the best weekend matches `/[season]/race-points`.
  - Check that a race with a missing circuit image just hides the art.
  - Clear `f1fl_identity` and confirm the team picker shows first.
  - Check at 375px width and on desktop, with reduced motion on, and using only the keyboard.
- [ ] **Step 4:** Take screenshots of each card at 390×844 and compare them with the mockups. Fix any drift.
- [ ] **Step 5:** Commit with message `feat(wrapped): wire story player, nav link`. Then push and open a PR. The PR description ends with the Claude Code attribution line.

---

## Design reference (approved)
- **Look:** each card is the team's livery as diagonal hard-edged stripes (primary is dominant, then tertiary, secondary and `numberBackground`), with a dark pit board holding huge condensed numbers.
- **Progress:** segments along the top. Dark segments on light livery, light segments on dark livery.
- **Text on livery:** black or white, whichever has more contrast. Add a `readableInk(hex)` helper in `Livery.tsx` using the existing `hex-rgb`, with a 0.5 luminance threshold.
- **Shoutout cards:** use that team's own livery, with one team-colour chip per team (the current team's chip is wider and outlined), "Shoutout n of {teams}", and `LiveryCar` over a `Chequer` band at the bottom.
- **Outro:** a `Chequer` band at the top on a board-coloured (`#1F2225`) background, then one livery bar per team with width as a percentage of the leader's points, then "Watch again" and "See full standings".
- **Imagery per card** (no card is left as only angled colours):
  - Intro: car.
  - Finish: timing tower and league share.
  - Rivalry: two cars and a DRS band.
  - Best weekend: circuit.
  - Worst weekend: circuit and yellow flag.
  - Form: podium.
  - MVP: driver headshot or number plate.
  - Draft: tyres.
  - Places: grid slots.
  - DNFs: red flag and "RETIRED" row.
  - Swaps: "BOX BOX" board.
  - Arc: timing screen.
  - Shoutout: car, chequer and award icon.
  - Outro: chequer.
  - League intro: starting grid of 8 cars.
  - League order: full timing tower.
  - League biggest weekend: circuit.
- Every card in the canvas, the new ones included, carries F1 imagery. `LiveryCar` appears on: intro, rivalry (2 cars), form, MVP, places (in the grid slots), DNFs (stopped, with smoke), swaps (in the pit box), shoutouts, the team picker rows, league intro and the league timing tower rows. Circuits appear on the best and toughest weekend and the league biggest-round cards. Match each card to its artboard in the canvas.
