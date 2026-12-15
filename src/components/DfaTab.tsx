import { useEffect, useId, useState } from 'react'
import { motion } from 'framer-motion'
import { accepts, evenZerosDfa, findFirstRepeat, isBinary, loopSplit, runDfa } from '../logic/dfa'
import type { Symbol01 } from '../logic/dfa'
import { MAX_W_LENGTH } from '../logic/pumping'
import Part from './Part'
import PumpedText from './PumpedText'
import { useSmoothTransition } from './motion'

const dfa = evenZerosDfa
const P = dfa.states.length
const MAX_LENGTH = MAX_W_LENGTH
const STEP_MS = 800
const R = 34

// where each state sits in the drawing, going round a square
const POS: Record<string, { x: number; y: number }> = {
  q0: { x: 150, y: 140 },
  q1: { x: 450, y: 140 },
  q2: { x: 450, y: 330 },
  q3: { x: 150, y: 330 },
}
const CENTER = { x: 300, y: 235 }

// "at the start" or "after reading 3 symbols"
function whenRead(k: number): string {
  if (k === 0) return 'at the start'
  return `after reading ${k} symbol${k === 1 ? '' : 's'}`
}

interface Edge {
  id: string
  from: string
  to: string
  symbol: Symbol01
}

// one edge for every transition of the DFA
const EDGES: Edge[] = dfa.states.flatMap((from) =>
  (['0', '1'] as const).map((symbol) => ({
    id: `${from}-${symbol}`,
    from,
    to: dfa.transitions[from][symbol],
    symbol,
  })),
)

// a straight arrow between two different states, and where its label goes
function straightEdge(from: string, to: string) {
  const a = POS[from]
  const b = POS[to]
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const ux = (b.x - a.x) / len
  const uy = (b.y - a.y) / len
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  // push the label away from the middle of the square
  const ox = mid.x - CENTER.x
  const oy = mid.y - CENTER.y
  const olen = Math.hypot(ox, oy) || 1
  return {
    d: `M ${a.x + ux * R} ${a.y + uy * R} L ${b.x - ux * (R + 6)} ${b.y - uy * (R + 6)}`,
    label: { x: mid.x + (ox / olen) * 20, y: mid.y + (oy / olen) * 20 + 6 },
  }
}

// a loop from a state back to itself, drawn above or below it
function selfLoop(state: string) {
  const { x, y } = POS[state]
  const dir = y < CENTER.y ? -1 : 1
  const sy = y + dir * 28
  return {
    d: `M ${x - 18} ${sy} C ${x - 55} ${y + dir * 100}, ${x + 55} ${y + dir * 100}, ${x + 20} ${y + dir * (R - 2)}`,
    label: { x, y: y + dir * 96 + (dir > 0 ? 14 : 0) },
  }
}

function DfaTab() {
  const [w, setW] = useState('00001')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const transition = useSmoothTransition()
  const inputId = useId()
  // ids for the arrow heads, without the colons React puts in useId
  const markerBase = useId().replace(/:/g, '')

  const valid = isBinary(w) && w.length >= P
  const path = valid ? runDfa(dfa, w) : [dfa.start]
  const lastStep = path.length - 1
  const current = path[Math.min(step, lastStep)]
  const repeat = valid ? findFirstRepeat(path) : null
  // we only reveal the loop once the animation has reached the second visit
  const found = repeat !== null && step >= repeat.second
  const split = found && repeat ? loopSplit(w, repeat) : null
  const takenEdge = step > 0 ? `${path[step - 1]}-${w[step - 1]}` : null

  // edges used while reading y, so we can colour the loop
  const loopEdges = new Set<string>()
  if (found && repeat) {
    for (let k = repeat.first + 1; k <= repeat.second; k++) {
      loopEdges.add(`${path[k - 1]}-${w[k - 1]}`)
    }
  }

  // playing stops on its own once we reach the end of the string
  const isPlaying = playing && step < lastStep

  // Play moves one step at a time until the end of the string
  useEffect(() => {
    if (!isPlaying) return
    const timer = setTimeout(() => setStep((s) => s + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [isPlaying, step])

  function changeW(value: string) {
    setW(value.replace(/\s/g, ''))
    setStep(0)
    setPlaying(false)
  }

  function play() {
    if (step >= lastStep) setStep(0)
    setPlaying(true)
  }

  function reset() {
    setPlaying(false)
    setStep(0)
  }

  const pumped = split
    ? [0, 1, 2].map((i) => {
        const s = split.x + split.y.repeat(i) + split.z
        const run = runDfa(dfa, s)
        return { i, s, end: run[run.length - 1], accepted: accepts(dfa, s) }
      })
    : []
  const allAccepted = pumped.length > 0 && pumped.every((r) => r.accepted)
  const names = ['xz', 'xyz', 'xyyz']

  return (
    <div className="tab-content">
      <div className="dfa-layout">
        <section className="card" aria-labelledby="dfa-title">
          <h2 id="dfa-title">DFA for strings with an even number of 0s</h2>
          <p className="hint">
            p = {P} states. q0 and q2 (double circles) are final. Reading a 0 moves one step round the
            square, reading a 1 stays put.
          </p>

          <svg
            className="dfa-svg"
            viewBox="0 0 600 470"
            role="img"
            aria-label={`DFA with states q0 to q3. Current state ${current}.`}
          >
            <defs>
              {(['base', 'active', 'loop'] as const).map((kind) => (
                <marker
                  key={kind}
                  id={`${markerBase}-${kind}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerUnits="userSpaceOnUse"
                  markerWidth="16"
                  markerHeight="16"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" className={`dfa-arrowhead dfa-arrowhead-${kind}`} />
                </marker>
              ))}
            </defs>

            {/* start arrow into q0 */}
            <path
              d={`M 40 ${POS.q0.y} L ${POS.q0.x - R - 6} ${POS.q0.y}`}
              className="dfa-edge"
              markerEnd={`url(#${markerBase}-base)`}
            />
            <text x={40} y={POS.q0.y - 12} className="dfa-start-label">
              start
            </text>

            {EDGES.map((edge) => {
              const shape = edge.from === edge.to ? selfLoop(edge.from) : straightEdge(edge.from, edge.to)
              const kind = edge.id === takenEdge ? 'active' : loopEdges.has(edge.id) ? 'loop' : 'base'
              return (
                <g key={edge.id}>
                  <path
                    d={shape.d}
                    className={`dfa-edge dfa-edge-${kind}`}
                    markerEnd={`url(#${markerBase}-${kind})`}
                  />
                  <text x={shape.label.x} y={shape.label.y} className={`dfa-edge-label dfa-edge-label-${kind}`}>
                    {edge.symbol}
                  </text>
                </g>
              )
            })}

            {/* the ring that follows the current state */}
            <motion.circle
              className="dfa-cursor"
              r={R + 9}
              initial={false}
              animate={{ cx: POS[current].x, cy: POS[current].y }}
              transition={transition}
            />

            {dfa.states.map((state) => {
              const { x, y } = POS[state]
              const isRepeat = found && repeat?.state === state
              let className = 'dfa-state'
              if (state === current) className += ' dfa-state-current'
              if (isRepeat) className += ' dfa-state-repeat'
              return (
                <g key={state}>
                  <circle cx={x} cy={y} r={R} className={className} />
                  {dfa.accepting.includes(state) && (
                    <circle cx={x} cy={y} r={R - 6} className="dfa-state-inner" />
                  )}
                  <text x={x} y={y + 7} className="dfa-state-label">
                    {state}
                  </text>
                  {isRepeat && (
                    // put the tag on the outer corner so it never sits on an edge
                    <text
                      x={x + (x < CENTER.x ? -R - 8 : R + 8)}
                      y={y + (y < CENTER.y ? -R - 6 : R + 22)}
                      textAnchor={x < CENTER.x ? 'end' : 'start'}
                      className="dfa-qi-label"
                    >
                      q
                      <tspan baselineShift="sub" fontSize="18">
                        i
                      </tspan>
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </section>

        <section className="card dfa-side" aria-label="Controls and path">
          <div className="field">
            <label htmlFor={inputId}>Input string w</label>
            <input
              id={inputId}
              type="text"
              className="mono"
              spellCheck={false}
              autoComplete="off"
              maxLength={MAX_LENGTH}
              value={w}
              onChange={(e) => changeW(e.target.value)}
            />
            <p className="hint">
              Only 0s and 1s, at least p = {P} long. |w| = {w.length}
            </p>
          </div>
          <ul className="warnings" aria-live="polite">
            {!isBinary(w) && <li className="warning">⚠ The DFA only reads 0s and 1s.</li>}
            {isBinary(w) && w.length < P && (
              <li className="warning">
                ⚠ w needs at least p = {P} symbols, so that reading it makes p + 1 visits.
              </li>
            )}
          </ul>

          <div className="dfa-buttons">
            <button type="button" className="btn" onClick={isPlaying ? () => setPlaying(false) : play} disabled={!valid}>
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep((s) => Math.min(s + 1, lastStep))}
              disabled={!valid || isPlaying || step >= lastStep}
            >
              Step
            </button>
            <button type="button" className="btn btn-ghost" onClick={reset} disabled={step === 0 && !isPlaying}>
              Reset
            </button>
          </div>

          <p className="dfa-reading mono" aria-label="Input with the part read so far">
            {split ? (
              <>
                <Part text={split.x} kind="x" /> <Part text={split.y} kind="y" />{' '}
                <Part text={split.z} kind="z" />
              </>
            ) : (
              [...w].map((ch, k) => (
                <span key={k} className={k < step ? 'dfa-char dfa-char-read' : k === step ? 'dfa-char dfa-char-next' : 'dfa-char'}>
                  {ch}
                </span>
              ))
            )}
          </p>

          <h3 className="dfa-sub">Visits ({Math.min(step, lastStep) + 1})</h3>
          <ol className="dfa-visits" aria-live="polite">
            {path.slice(0, Math.min(step, lastStep) + 1).map((state, k) => {
              const marked = found && repeat !== null && (k === repeat.first || k === repeat.second)
              return (
                <li key={k} className={marked ? 'dfa-visit dfa-visit-repeat' : 'dfa-visit'}>
                  {k > 0 && <span className="dfa-visit-symbol">—{w[k - 1]}→</span>}
                  <span className="dfa-visit-state">{state}</span>
                </li>
              )
            })}
          </ol>

          {found && repeat && split && (
            <div className="dfa-pigeon" role="status">
              <p className="dfa-pigeon-main">p+1 visits, only p states, so a state repeats (pigeonhole)</p>
              <p>
                Here <b>{repeat.state}</b> is visited {whenRead(repeat.first)} and again{' '}
                {whenRead(repeat.second)}. That makes it q<sub>i</sub>.
              </p>
              <ul className="dfa-xyz">
                <li>
                  <span className="c-x">x</span> = <Part text={split.x} kind="x" />: from q0 up to q
                  <sub>i</sub>
                </li>
                <li>
                  <span className="c-y">y</span> = <Part text={split.y} kind="y" />: the loop from q
                  <sub>i</sub> back to q<sub>i</sub>
                </li>
                <li>
                  <span className="c-z">z</span> = <Part text={split.z} kind="z" />: from q<sub>i</sub> on to
                  the end
                </li>
              </ul>
            </div>
          )}
        </section>
      </div>

      {split && (
        <section className="card" aria-labelledby="dfa-pumped-title">
          <h2 id="dfa-pumped-title">Skip the loop, keep it, or go round twice</h2>
          <ul className="dfa-pumped">
            {pumped.map((r) => (
              <li key={r.i} className={r.accepted ? 'pump-line in' : 'pump-line out'}>
                <span className="dfa-pumped-name mono">{names[r.i]}</span>
                <PumpedText split={split} i={r.i} />
                <span className="dfa-pumped-end">
                  ends in <b>{r.end}</b>, {r.accepted ? '✓ accepted' : '✗ rejected'}
                </span>
              </li>
            ))}
          </ul>
          <p className={allAccepted ? 'dfa-conclusion in' : 'dfa-conclusion out'}>
            {allAccepted
              ? 'The DFA accepts all of them. Every one ends in the same final state, so the loop y can be pumped.'
              : `w is not accepted, so none of these are either. They still all end in the same state, ${pumped[0]?.end ?? ''}.`}
          </p>
        </section>
      )}
    </div>
  )
}

export default DfaTab
