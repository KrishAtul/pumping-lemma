import { toRuns } from '../logic/format'

interface Props {
  text: string
}

// Shows runs of 3 or more as a power, so 00000 becomes 0⁵.
// This keeps long strings short enough to fit in the table.
function CompactText({ text }: Props) {
  return (
    <>
      {toRuns(text).map((run, k) =>
        run.count >= 3 ? (
          <span key={k}>
            {run.char}
            <sup>{run.count}</sup>
          </span>
        ) : (
          <span key={k}>{run.char.repeat(run.count)}</span>
        ),
      )}
    </>
  )
}

export default CompactText
