import { getSeasonParam } from '@/helpers/utils'
import { buildWrapped } from '@/helpers/wrapped'
import type { WrappedData } from '@/helpers/wrapped'
import { fetchWrappedInput } from '@/lib/wrapped'
import { GetServerSidePropsContext } from 'next'

interface Props {
  data: WrappedData
}

const Wrapped = ({ data }: Props) => (
  <pre>
    roundsCompleted: {data.roundsCompleted}
    {'\n'}totalRounds: {data.totalRounds}
  </pre>
)

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const season = getSeasonParam(context)
  const input = await fetchWrappedInput(season)

  if (input.teams.length === 0 || input.results.length === 0) {
    return { notFound: true }
  }

  const data = buildWrapped(input)
  return { props: { data } }
}

export default Wrapped
