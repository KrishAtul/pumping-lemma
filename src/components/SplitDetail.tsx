import { useState } from 'react'
import type { SplitAnalysis } from '../logic/types'
import Part from './Part'
import PumpedText from './PumpedText'
import PumpVisualizer from './PumpVisualizer'
import StatusBadge from './StatusBadge'

// strings longer than this are shown in the short 0⁵ form
const LONG_STRING = 36

interface Props {
  analysis: SplitAnalysis
  index: number
  total: number
  maxI: number
  onSelect: (index: number) => void
}

function SplitDetail({ analysis, index, total, maxI, onSelect }: Props) {
  // which i the tiles are showing right now
  const [i, setI] = useState(2)
  const { split, results, firstFailingI } = analysis
  const current = results.find((r) => r.i === i)
  const longW = split.x.length + split.y.length + split.z.length > LONG_STRING

  return (
    <section className="card detail" aria-labelledby="detail-title">
      <div className="detail-head">
        <h2 id="detail-title">
          Split {index + 1} of {total}
        </h2>
        <div className="detail-nav">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onSelect(index - 1)}
            disabled={index === 0}
            aria-label="Previous split"
          >
            ← Prev
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onSelect(index + 1)}
            disabled={index === total - 1}
            aria-label="Next split"
          >
            Next →
          </button>
        </div>
      </div>

      <p className="split-line mono">
        x = <Part text={split.x} kind="x" compact={longW} />, y ={' '}
        <Part text={split.y} kind="y" compact={longW} />, z ={' '}
        <Part text={split.z} kind="z" compact={longW} />{' '}
        <StatusBadge firstFailingI={firstFailingI} />
      </p>

      <div className="pump-controls">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setI(i - 1)}
          disabled={i === 0}
        >
          − Pump down
        </button>
        <span className="pump-i mono" aria-live="polite">
          i = {i}
        </span>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setI(i + 1)}
          disabled={i === maxI}
        >
          + Pump up
        </button>
        {current && (
          <span className={current.inLanguage ? 'pump-status in' : 'pump-status out'}>
            {current.inLanguage ? '✓ in L' : '✗ not in L'}
          </span>
        )}
      </div>

      <PumpVisualizer split={split} i={i} />

      <h3 className="pump-list-title">
        <span className="mono">
          <b className="c-x">x</b>
          <b className="c-y">
            y<sup>i</sup>
          </b>
          <b className="c-z">z</b>
        </span>{' '}
        for i = 0 to {maxI}
      </h3>
      <ol className="pump-list">
        {results.map((r) => {
          let className = r.inLanguage ? 'pump-row pump-in' : 'pump-row pump-out'
          if (r.i === firstFailingI) className += ' pump-first'
          if (r.i === i) className += ' pump-current'

          return (
            <li key={r.i} className={className}>
              <button type="button" onClick={() => setI(r.i)} aria-pressed={r.i === i}>
                <span className="mono pump-row-i">i = {r.i}</span>
                <span className="pump-row-string">
                  <PumpedText split={split} i={r.i} compact={r.string.length > LONG_STRING} />
                  <span className="pump-row-len">|s| = {r.string.length}</span>
                </span>
                <span className="pump-row-status">
                  {r.inLanguage ? '✓ in L' : '✗ not in L'}
                  {r.i === firstFailingI && <span className="tag-first">first fail</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default SplitDetail
