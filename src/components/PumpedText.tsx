import type { Split } from '../logic/types'
import Part from './Part'

interface Props {
  split: Split
  i: number
  compact?: boolean
}

// Shows x y^i z with each part in its own colour.
// In the full view every copy of y gets its own box so you can count them.
function PumpedText({ split, i, compact = false }: Props) {
  const length = split.x.length + split.y.length * i + split.z.length
  if (length === 0) {
    return <span className="part part-empty">ε</span>
  }

  return (
    <span className="pumped">
      <Part text={split.x} kind="x" compact={compact} showEmpty={false} />
      {compact ? (
        <Part text={split.y.repeat(i)} kind="y" compact showEmpty={false} />
      ) : (
        Array.from({ length: i }, (_, k) => (
          <span key={k} className={k % 2 === 1 ? 'part part-y part-y-alt' : 'part part-y'}>
            {split.y}
          </span>
        ))
      )}
      <Part text={split.z} kind="z" compact={compact} showEmpty={false} />
    </span>
  )
}

export default PumpedText
