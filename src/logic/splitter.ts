// Rules for the two drag handles over the tiles.
// The handles sit on boundaries between letters: boundary 0 is before the
// first letter and boundary n is after the last one.
//   start = |x|        (where y begins)
//   end   = |x| + |y|  (where y stops)
// The lemma says |y| >= 1 and |xy| <= p, so start < end <= p.

export type HandleName = 'start' | 'end'

export type SplitViolation = 'Y_EMPTY' | 'XY_TOO_LONG'

export interface HandleSpot {
  start: number
  end: number
}

export interface HandleMove extends HandleSpot {
  // set when the handle wanted to go further than the rules allow
  violation: SplitViolation | null
}

// Move one handle towards target, but never break the rules.
export function moveHandle(
  which: HandleName,
  target: number,
  current: HandleSpot,
  p: number,
  n: number,
): HandleMove {
  const last = Math.min(p, n)

  if (which === 'start') {
    if (target > current.end - 1) {
      return { start: current.end - 1, end: current.end, violation: 'Y_EMPTY' }
    }
    return { start: Math.max(0, target), end: current.end, violation: null }
  }

  if (target > last) {
    return { start: current.start, end: last, violation: target > p ? 'XY_TOO_LONG' : null }
  }
  if (target < current.start + 1) {
    return { start: current.start, end: current.start + 1, violation: 'Y_EMPTY' }
  }
  return { start: current.start, end: target, violation: null }
}

// Which boundary is closest to the pointer, given the centre of every letter.
// Counting the letters whose centre is to the left of the pointer gives it.
export function nearestBoundary(pointerX: number, letterCentres: number[]): number {
  return letterCentres.filter((c) => c < pointerX).length
}
