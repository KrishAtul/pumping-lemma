import type { SplitAnalysis } from '../logic/types'
import Part from './Part'
import PumpedText from './PumpedText'
import StatusBadge from './StatusBadge'

// strings longer than this are shown in the short 0⁵ form
const LONG_STRING = 36

interface Props {
  analysis: SplitAnalysis
  index: number
  total: number
  // which i the stage above is showing
  i: number
  onPickI: (i: number) => void
  onSelect: (index: number) => void
  // the proof is running, so the buttons wait
  locked: boolean
}

// The chosen split with x y^i z written out for every i
function SplitDetail({ analysis, index, total, i, onPickI, onSelect, locked }: Props) {
  const { split, results, firstFailingI } = analysis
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
            disabled={locked || index === 0}
            aria-label="Previous split"
          >
            ← Prev
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onSelect(index + 1)}
            disabled={locked || index === total - 1}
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

      <h3 className="pump-list-title">
        <span className="mono">
          <b className="c-x">x</b>
          <b className="c-y">
            y<sup>i</sup>
          </b>
          <b className="c-z">z</b>
        </span>{' '}
        for i = 0 to {results.length - 1}
      </h3>
      <ol className="pump-list">
        {results.map((r) => {
          let className = r.inLanguage ? 'pump-row pump-in' : 'pump-row pump-out'
          if (r.i === firstFailingI) className += ' pump-first'
          if (r.i === i) className += ' pump-current'

          return (
            <li key={r.i} className={className}>
              <button type="button" onClick={() => onPickI(r.i)} aria-pressed={r.i === i} disabled={locked}>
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
