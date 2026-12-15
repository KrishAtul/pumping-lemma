import { useId } from 'react'
import { confettiPieces } from '../animations/animations'
import type { ProofStep } from '../logic/proof'
import type { SplitAnalysis, Verdict } from '../logic/types'

const SPEEDS = [0.5, 1, 2, 4]

// one sentence for each step, read out as the proof plays
function narrate(step: ProofStep, analyses: SplitAnalysis[]): string {
  const total = analyses.length
  switch (step.kind) {
    case 'ASSUME':
      return 'Assume L is regular. Then it has some pumping length p.'
    case 'PICK_P':
      return `The adversary picks p = ${step.p}.`
    case 'PICK_W':
      return `We pick w = ${step.w}. It is in L and |w| = ${step.w.length} ≥ p.`
    case 'TRY_SPLIT': {
      const { x, y, z } = analyses[step.split].split
      return `Split ${step.split + 1} of ${total}: x = ${x || 'ε'}, y = ${y}, z = ${z || 'ε'}`
    }
    case 'PUMP':
      return `i = ${step.i}: ${step.s || 'ε'} is ${step.inLanguage ? 'in L' : 'NOT in L'}`
    case 'MARK':
      return step.firstFailingI === null
        ? `Split ${step.split + 1} survives every i we tried.`
        : `✗ Split ${step.split + 1} breaks at i = ${step.firstFailingI}.`
    case 'CONCLUDE':
      return step.verdict === 'ALL_SPLITS_FAIL'
        ? 'Every split breaks. Contradiction, so L is NOT regular.'
        : 'Some split survives, so this w gives no contradiction.'
  }
}

interface ControlsProps {
  running: boolean
  playing: boolean
  atEnd: boolean
  canRun: boolean
  speed: number
  onRun: () => void
  onPlay: () => void
  onPause: () => void
  onStep: () => void
  onStop: () => void
  onSpeed: (speed: number) => void
}

export function ProofControls(props: ControlsProps) {
  const speedId = useId()

  if (!props.running) {
    return (
      <button type="button" className="btn btn-proof" onClick={props.onRun} disabled={!props.canRun}>
        ▶ Run proof
      </button>
    )
  }

  return (
    <div className="proof-controls" role="group" aria-label="Proof controls">
      {props.playing ? (
        <button type="button" className="btn" onClick={props.onPause}>
          Pause
        </button>
      ) : (
        <button type="button" className="btn" onClick={props.onPlay}>
          {props.atEnd ? 'Replay' : 'Play'}
        </button>
      )}
      <button type="button" className="btn btn-ghost" onClick={props.onStep} disabled={props.playing || props.atEnd}>
        Step
      </button>
      <label htmlFor={speedId} className="proof-speed-label">
        Speed
      </label>
      <select
        id={speedId}
        className="proof-speed"
        value={props.speed}
        onChange={(e) => props.onSpeed(Number(e.target.value))}
      >
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>
      <button type="button" className="btn btn-ghost" onClick={props.onStop}>
        Stop
      </button>
    </div>
  )
}

interface NarrationProps {
  steps: ProofStep[]
  index: number
  analyses: SplitAnalysis[]
}

// the last few sentences of the proof, newest at the bottom
export function ProofNarration({ steps, index, analyses }: NarrationProps) {
  const from = Math.max(0, index - 4)
  return (
    <ol className="proof-log" aria-live="polite" start={from + 1}>
      {steps.slice(from, index + 1).map((step, k) => {
        const n = from + k
        return (
          <li key={n} className={n === index ? 'proof-line proof-line-now' : 'proof-line'}>
            {narrate(step, analyses)}
          </li>
        )
      })}
      <li className="proof-progress" aria-hidden="true">
        step {index + 1} of {steps.length}
      </li>
    </ol>
  )
}

const PIECES = confettiPieces()

// the big ending, with a CSS-only burst when the proof succeeds
export function ProofBanner({ verdict }: { verdict: Verdict }) {
  const win = verdict === 'ALL_SPLITS_FAIL'
  return (
    <div className={win ? 'proof-banner proof-banner-win' : 'proof-banner proof-banner-survive'} role="status">
      {win && (
        <span className="burst" aria-hidden="true">
          {PIECES.map((piece, k) => (
            <span
              key={k}
              className="burst-piece"
              style={{
                ['--dx' as string]: `${piece.dx}px`,
                ['--dy' as string]: `${piece.dy}px`,
                ['--spin' as string]: `${piece.spin}deg`,
                ['--hue' as string]: String(piece.hue),
                animationDelay: `${piece.delay}ms`,
              }}
            />
          ))}
        </span>
      )}
      <span className="proof-banner-text">
        {win ? 'Contradiction, NOT regular' : 'No contradiction for this w'}
      </span>
    </div>
  )
}
