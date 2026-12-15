import { useState } from 'react'

interface Props {
  value: number
}

// When the number changes, the new one rolls in from below (going up) or
// from above (going down). The span gets a new key, so its CSS animation
// plays again. Only transform and opacity move.
function AnimatedNumber({ value }: Props) {
  const [previous, setPrevious] = useState(value)
  const [direction, setDirection] = useState<'up' | 'down' | null>(null)

  // remember which way it moved (React allows this kind of update during render)
  if (value !== previous) {
    setDirection(value > previous ? 'up' : 'down')
    setPrevious(value)
  }

  return (
    <span className="num-roll">
      <span key={value} className={direction ? `num-roll-${direction}` : undefined}>
        {value}
      </span>
    </span>
  )
}

export default AnimatedNumber
