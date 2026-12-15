import type { Verdict } from '../logic/types'
import AnimatedNumber from './AnimatedNumber'

interface Props {
  verdict: Verdict
  breaking: number
  total: number
  maxI: number
}

function VerdictBanner({ verdict, breaking, total, maxI }: Props) {
  const allFail = verdict === 'ALL_SPLITS_FAIL'

  return (
    <div aria-live="polite">
        {/* a new key when the verdict flips, so the CSS entry animation plays again */}
        <div
          key={verdict}
          className={allFail ? 'verdict verdict-fail anim-fade-slide' : 'verdict verdict-survive anim-fade-slide'}
        >
          <span className="verdict-icon" aria-hidden="true">
            {allFail ? '✗' : '!'}
          </span>
          <div>
            {allFail
              ? 'Every split breaks, so L is NOT regular'
              : 'Some split survives, so the lemma gives no contradiction (this does not prove L is regular)'}
            <small>
              <AnimatedNumber value={breaking} /> of <AnimatedNumber value={total} /> splits break (checking i = 0 to {maxI}).
            </small>
            {allFail && (
              <small className="verdict-note">
                This is for one p. The full proof needs a w like this for every p, which is why we
                write w in terms of p.
              </small>
            )}
          </div>
        </div>
    </div>
  )
}

export default VerdictBanner
