import { describe, expect, it } from 'vitest'
import { moveHandle, nearestBoundary } from './splitter'
import { buildProof, viewAt } from './proof'
import { evenZeros, zeroNOneN } from './languages'
import { analyzeAll } from './pumping'

describe('moveHandle', () => {
  const here = { start: 1, end: 3 }

  it('moves the end handle freely inside the first p letters', () => {
    expect(moveHandle('end', 4, here, 4, 8)).toEqual({ start: 1, end: 4, violation: null })
  })

  it('stops the end handle at p and says why', () => {
    expect(moveHandle('end', 6, here, 4, 8)).toEqual({ start: 1, end: 4, violation: 'XY_TOO_LONG' })
  })

  it('never lets y become empty from either side', () => {
    expect(moveHandle('end', 1, here, 4, 8)).toEqual({ start: 1, end: 2, violation: 'Y_EMPTY' })
    expect(moveHandle('start', 3, here, 4, 8)).toEqual({ start: 2, end: 3, violation: 'Y_EMPTY' })
  })

  it('keeps the start handle at 0 or more', () => {
    expect(moveHandle('start', -2, here, 4, 8)).toEqual({ start: 0, end: 3, violation: null })
  })

  it('always gives a split that follows the rules', () => {
    for (let p = 1; p <= 6; p++) {
      for (let target = -2; target <= 10; target++) {
        for (const which of ['start', 'end'] as const) {
          const out = moveHandle(which, target, { start: 0, end: 1 }, p, 8)
          expect(out.end - out.start).toBeGreaterThanOrEqual(1)
          expect(out.end).toBeLessThanOrEqual(p)
          expect(out.start).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })
})

describe('nearestBoundary', () => {
  it('counts the letters to the left of the pointer', () => {
    const centres = [10, 30, 50, 70]
    expect(nearestBoundary(0, centres)).toBe(0)
    expect(nearestBoundary(35, centres)).toBe(2)
    expect(nearestBoundary(100, centres)).toBe(4)
  })
})

describe('buildProof', () => {
  it('plays the 0^n 1^n proof from the slides', () => {
    const { analyses, verdict } = analyzeAll('00001111', 4, zeroNOneN)
    const steps = buildProof('00001111', 4, analyses, verdict)

    expect(steps.slice(0, 3).map((s) => s.kind)).toEqual(['ASSUME', 'PICK_P', 'PICK_W'])
    expect(steps.at(-1)).toEqual({ kind: 'CONCLUDE', verdict: 'ALL_SPLITS_FAIL' })
    // every split: try it, pump i = 0, 1, 2, then mark it
    expect(steps.filter((s) => s.kind === 'TRY_SPLIT')).toHaveLength(10)
    expect(steps.filter((s) => s.kind === 'PUMP')).toHaveLength(30)
    expect(steps.filter((s) => s.kind === 'MARK')).toHaveLength(10)
  })

  it('keeps pumping when a split only breaks after i = 2', () => {
    // in the even-0s language some split never breaks, so it is pumped to i = 5
    const { analyses, verdict } = analyzeAll('10000', 3, evenZeros)
    const steps = buildProof('10000', 3, analyses, verdict)
    const survivor = analyses.findIndex((a) => a.firstFailingI === null)
    const pumps = steps.filter((s) => s.kind === 'PUMP' && s.split === survivor)
    // a survivor is pumped all the way to i = 5
    expect(pumps.map((s) => (s.kind === 'PUMP' ? s.i : -1))).toEqual([0, 1, 2, 3, 4, 5])
  })
})

describe('viewAt', () => {
  const { analyses, verdict } = analyzeAll('00001111', 4, zeroNOneN)
  const steps = buildProof('00001111', 4, analyses, verdict)

  it('shows nothing selected before the first split', () => {
    expect(viewAt(steps, 2)).toEqual({ split: null, i: null, marks: {}, conclusion: null })
  })

  it('follows the current split and i', () => {
    // steps 3.. are: TRY_SPLIT 0, PUMP 0 i=0, PUMP 0 i=1
    expect(viewAt(steps, 3)).toMatchObject({ split: 0, i: 1 })
    expect(viewAt(steps, 4)).toMatchObject({ split: 0, i: 0 })
    expect(viewAt(steps, 5)).toMatchObject({ split: 0, i: 1 })
  })

  it('marks every split broken and concludes at the end', () => {
    const end = viewAt(steps, steps.length - 1)
    expect(Object.values(end.marks)).toHaveLength(10)
    expect(Object.values(end.marks).every((m) => m === 'BROKEN')).toBe(true)
    expect(end.conclusion).toBe('ALL_SPLITS_FAIL')
  })
})
