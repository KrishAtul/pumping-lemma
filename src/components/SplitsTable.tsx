import { useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { staggerIn } from '../animations/animations'
import type { SplitMark } from '../logic/proof'
import type { SplitAnalysis } from '../logic/types'
import AnimatedNumber from './AnimatedNumber'
import Part from './Part'
import PumpedText from './PumpedText'
import StatusBadge from './StatusBadge'

// the table only has room for a few values of i
const TABLE_I_VALUES = [0, 1, 2, 3]

interface Props {
  analyses: SplitAnalysis[]
  selected: number
  onSelect: (index: number) => void
  // red crosses from the running proof (empty when no proof is running)
  marks: Record<number, SplitMark>
}

function SplitsTable({ analyses, selected, onSelect, marks }: Props) {
  const bodyRef = useRef<HTMLTableSectionElement>(null)

  // every time a new list of splits is made, the rows come in one by one
  useLayoutEffect(() => {
    if (bodyRef.current) staggerIn([...bodyRef.current.rows])
  }, [analyses])

  function handleKey(e: KeyboardEvent<HTMLTableRowElement>, index: number) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(index)
    }
  }

  return (
    <section className="card splits" aria-labelledby="splits-title">
      <h2 id="splits-title">
        All splits (<AnimatedNumber value={analyses.length} />)
      </h2>
      <p className="hint">Click a row to see that split pumped up and down.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col" className="c-x">
                x
              </th>
              <th scope="col" className="c-y">
                y
              </th>
              <th scope="col" className="c-z">
                z
              </th>
              <th scope="col">Status</th>
              {TABLE_I_VALUES.map((i) => (
                <th scope="col" key={i}>
                  i = {i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {analyses.map((a, index) => (
              <tr
                key={`${a.split.x.length}-${a.split.y.length}`}
                className={index === selected ? 'row selected' : 'row'}
                tabIndex={0}
                aria-selected={index === selected}
                onClick={() => onSelect(index)}
                onKeyDown={(e) => handleKey(e, index)}
              >
                <td className="row-num">
                  {index + 1}
                  {marks[index] === 'BROKEN' && (
                    <span className="stamp" aria-label="broken">
                      ✗
                    </span>
                  )}
                </td>
                <td>
                  <Part text={a.split.x} kind="x" compact />
                </td>
                <td>
                  <Part text={a.split.y} kind="y" compact />
                </td>
                <td>
                  <Part text={a.split.z} kind="z" compact />
                </td>
                <td>
                  <StatusBadge firstFailingI={a.firstFailingI} />
                </td>
                {TABLE_I_VALUES.map((i) => {
                  const inLanguage = a.results[i]?.inLanguage ?? false
                  return (
                    <td key={i} className={inLanguage ? 'cell-in' : 'cell-out'}>
                      <PumpedText split={a.split} i={i} compact />
                      <span
                        className={inLanguage ? 'mark mark-in' : 'mark mark-out'}
                        aria-label={inLanguage ? 'in L' : 'not in L'}
                      >
                        {inLanguage ? '✓' : '✗'}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default SplitsTable
