import { AnimatePresence, motion } from 'framer-motion'
import type { Verdict } from '../logic/types'
import { useSmoothTransition } from './motion'

interface Props {
  verdict: Verdict
  breaking: number
  total: number
  maxI: number
}

function VerdictBanner({ verdict, breaking, total, maxI }: Props) {
  const transition = useSmoothTransition()
  const allFail = verdict === 'ALL_SPLITS_FAIL'

  return (
    <div aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={verdict}
          className={allFail ? 'verdict verdict-fail' : 'verdict verdict-survive'}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={transition}
        >
          <span className="verdict-icon" aria-hidden="true">
            {allFail ? '✗' : '!'}
          </span>
          <div>
            {allFail
              ? 'Every split breaks, so L is NOT regular'
              : 'Some split survives, so the lemma gives no contradiction (this does not prove L is regular)'}
            <small>
              {breaking} of {total} splits break (checking i = 0 to {maxI}).
            </small>
            {allFail && (
              <small className="verdict-note">
                This is for one p. The full proof needs a w like this for every p, which is why we
                write w in terms of p.
              </small>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default VerdictBanner
