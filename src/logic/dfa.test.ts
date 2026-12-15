import { describe, expect, it } from 'vitest'
import { accepts, evenZerosDfa, findFirstRepeat, loopSplit, runDfa } from './dfa'
import { evenZeros } from './languages'
import { pump } from './pumping'

const dfa = evenZerosDfa
const p = dfa.states.length

// every binary string up to a given length
function allStrings(maxLength: number): string[] {
  const out = ['']
  for (let len = 1; len <= maxLength; len++) {
    for (let n = 0; n < 2 ** len; n++) {
      out.push(n.toString(2).padStart(len, '0'))
    }
  }
  return out
}

describe('evenZerosDfa', () => {
  it('has 4 states, q0 to q3', () => {
    expect(dfa.states).toEqual(['q0', 'q1', 'q2', 'q3'])
  })

  it('accepts exactly the strings with an even number of 0s', () => {
    for (const s of allStrings(9)) {
      expect(accepts(dfa, s), s).toBe(evenZeros.isMember(s))
    }
  })
})

describe('runDfa', () => {
  it('visits |s| + 1 states', () => {
    expect(runDfa(dfa, '0100')).toEqual(['q0', 'q1', 'q1', 'q2', 'q3'])
  })

  it('rejects characters other than 0 and 1', () => {
    expect(() => runDfa(dfa, '012')).toThrow()
  })
})

describe('pigeonhole', () => {
  it('always finds a repeat within the first p symbols when |s| >= p', () => {
    for (const s of allStrings(9).filter((s) => s.length >= p)) {
      const repeat = findFirstRepeat(runDfa(dfa, s))
      expect(repeat, s).not.toBeNull()
      if (repeat === null) continue
      const split = loopSplit(s, repeat)
      // these are the lemma's conditions
      expect(split.y.length).toBeGreaterThanOrEqual(1)
      expect(split.x.length + split.y.length).toBeLessThanOrEqual(p)
      expect(split.x + split.y + split.z).toBe(s)
    }
  })

  it('finds the big loop for 0000', () => {
    const repeat = findFirstRepeat(runDfa(dfa, '00001'))
    expect(repeat).toEqual({ state: 'q0', first: 0, second: 4 })
    expect(loopSplit('00001', repeat!)).toEqual({ x: '', y: '0000', z: '1' })
  })

  it('xz, xyz and xyyz end in the same state as w', () => {
    for (const s of allStrings(8).filter((s) => s.length >= p)) {
      const path = runDfa(dfa, s)
      const split = loopSplit(s, findFirstRepeat(path)!)
      const end = path[path.length - 1]
      for (const i of [0, 1, 2, 3]) {
        const pumped = runDfa(dfa, pump(split, i))
        expect(pumped[pumped.length - 1], `${s} i = ${i}`).toBe(end)
      }
    }
  })

  it('gives null for a path with no repeat', () => {
    expect(findFirstRepeat(['q0', 'q1', 'q2'])).toBeNull()
  })
})
