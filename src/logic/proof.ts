// The "Run proof" mode turns one analysis into a list of small steps that the
// screen can play one at a time, like a teacher writing on the board.

import type { SplitAnalysis, Verdict } from './types'

export type ProofStep =
  | { kind: 'ASSUME' }
  | { kind: 'PICK_P'; p: number }
  | { kind: 'PICK_W'; w: string }
  | { kind: 'TRY_SPLIT'; split: number }
  | { kind: 'PUMP'; split: number; i: number; s: string; inLanguage: boolean }
  | { kind: 'MARK'; split: number; firstFailingI: number | null }
  | { kind: 'CONCLUDE'; verdict: Verdict }

// we always show i = 0, 1, 2 like the slides, and keep going if a split
// only breaks later than that
const SHOWN_I = [0, 1, 2]

export function buildProof(
  w: string,
  p: number,
  analyses: SplitAnalysis[],
  verdict: Verdict,
): ProofStep[] {
  const steps: ProofStep[] = [{ kind: 'ASSUME' }, { kind: 'PICK_P', p }, { kind: 'PICK_W', w }]

  analyses.forEach((analysis, split) => {
    steps.push({ kind: 'TRY_SPLIT', split })

    const lastI =
      analysis.firstFailingI === null
        ? analysis.results.length - 1
        : Math.max(SHOWN_I[SHOWN_I.length - 1], analysis.firstFailingI)

    for (const result of analysis.results) {
      if (result.i > lastI) break
      steps.push({ kind: 'PUMP', split, i: result.i, s: result.string, inLanguage: result.inLanguage })
    }
    steps.push({ kind: 'MARK', split, firstFailingI: analysis.firstFailingI })
  })

  steps.push({ kind: 'CONCLUDE', verdict })
  return steps
}

export type SplitMark = 'BROKEN' | 'SURVIVED'

// What the screen should show after playing steps 0 to index
export interface ProofView {
  split: number | null
  i: number | null
  marks: Record<number, SplitMark>
  conclusion: Verdict | null
}

export function viewAt(steps: ProofStep[], index: number): ProofView {
  const view: ProofView = { split: null, i: null, marks: {}, conclusion: null }

  for (const step of steps.slice(0, index + 1)) {
    switch (step.kind) {
      case 'TRY_SPLIT':
        view.split = step.split
        view.i = 1
        break
      case 'PUMP':
        view.split = step.split
        view.i = step.i
        break
      case 'MARK':
        view.marks = {
          ...view.marks,
          [step.split]: step.firstFailingI === null ? 'SURVIVED' : 'BROKEN',
        }
        break
      case 'CONCLUDE':
        view.conclusion = step.verdict
        break
      default:
        break
    }
  }

  return view
}
