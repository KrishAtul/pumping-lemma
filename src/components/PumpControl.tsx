import { useId, useLayoutEffect, useRef } from 'react'
import { bounce, shake } from '../animations/animations'
import type { Split } from '../logic/types'
import AnimatedNumber from './AnimatedNumber'
import PumpedText from './PumpedText'

interface Props {
  split: Split
  i: number
  maxI: number
  inLanguage: boolean
  onChange: (i: number) => void
  // the slider is locked while the proof plays
  disabled?: boolean
}

// The i slider, the live result string and the "in L / NOT in L" chip
function PumpControl({ split, i, maxI, inLanguage, onChange, disabled = false }: Props) {
  const sliderId = useId()
  const chipRef = useRef<HTMLSpanElement>(null)
  const lastAnswer = useRef(inLanguage)
  const length = split.x.length + split.y.length * i + split.z.length

  // bounce when the answer flips to "in L", shake when it flips to "NOT in L"
  useLayoutEffect(() => {
    if (lastAnswer.current === inLanguage) return
    lastAnswer.current = inLanguage
    if (chipRef.current) {
      if (inLanguage) bounce(chipRef.current)
      else shake(chipRef.current)
    }
  }, [inLanguage])

  return (
    <div className="pump-control">
      <div className="pump-slider-row">
        <label htmlFor={sliderId} className="pump-slider-label mono">
          i = <AnimatedNumber value={i} />
        </label>
        <input
          id={sliderId}
          type="range"
          className="pump-slider"
          min={0}
          max={maxI}
          step={1}
          disabled={disabled}
          value={i}
          onChange={(e) => onChange(Number(e.target.value))}
          list={`${sliderId}-ticks`}
        />
        <datalist id={`${sliderId}-ticks`}>
          {Array.from({ length: maxI + 1 }, (_, k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
        <span
          ref={chipRef}
          className={inLanguage ? 'status-chip status-chip-in' : 'status-chip status-chip-out'}
          aria-live="polite"
        >
          {inLanguage ? '✓ in L' : '✗ NOT in L'}
        </span>
      </div>
      <p className="pump-result">
        <span className="mono pump-result-label">
          xy<sup>{i}</sup>z =
        </span>{' '}
        <PumpedText split={split} i={i} compact={length > 36} />
        <span className="pump-row-len">|s| = {length}</span>
      </p>
    </div>
  )
}

export default PumpControl
