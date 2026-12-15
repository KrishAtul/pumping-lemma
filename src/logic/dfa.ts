// A small DFA and the pigeonhole argument from slides 4 and 5.
// Pure functions only, the drawing lives in components/DfaTab.tsx.

import type { Split } from './types'

export type Symbol01 = '0' | '1'

export interface Dfa {
  states: string[]
  start: string
  accepting: string[]
  // transitions[state][symbol] = next state
  transitions: Record<string, Record<Symbol01, string>>
}

// Strings over {0,1} with an even number of 0s.
// The state counts 0s mod 4, so q0 and q2 mean "even". Two states would be
// enough, but four makes the loop easier to see on the slide.
export const evenZerosDfa: Dfa = {
  states: ['q0', 'q1', 'q2', 'q3'],
  start: 'q0',
  accepting: ['q0', 'q2'],
  transitions: {
    q0: { '0': 'q1', '1': 'q0' },
    q1: { '0': 'q2', '1': 'q1' },
    q2: { '0': 'q3', '1': 'q2' },
    q3: { '0': 'q0', '1': 'q3' },
  },
}

export function isBinary(s: string): boolean {
  return /^[01]*$/.test(s)
}

// The list of states the DFA visits while reading s.
// It starts with the start state, so it has |s| + 1 entries.
export function runDfa(dfa: Dfa, s: string): string[] {
  if (!isBinary(s)) {
    throw new Error('the DFA only reads 0s and 1s')
  }
  const path = [dfa.start]
  let state = dfa.start
  for (const ch of s) {
    state = dfa.transitions[state][ch as Symbol01]
    path.push(state)
  }
  return path
}

export function accepts(dfa: Dfa, s: string): boolean {
  const path = runDfa(dfa, s)
  return dfa.accepting.includes(path[path.length - 1])
}

// First time a state shows up again in the path. first and second are
// positions in the path, so the loop is the input between them.
export interface Repeat {
  state: string
  first: number
  second: number
}

export function findFirstRepeat(path: string[]): Repeat | null {
  const seenAt = new Map<string, number>()
  for (let k = 0; k < path.length; k++) {
    const earlier = seenAt.get(path[k])
    if (earlier !== undefined) {
      return { state: path[k], first: earlier, second: k }
    }
    seenAt.set(path[k], k)
  }
  return null
}

// x is read before the repeated state, y is the loop, z is the rest
export function loopSplit(s: string, repeat: Repeat): Split {
  return {
    x: s.slice(0, repeat.first),
    y: s.slice(repeat.first, repeat.second),
    z: s.slice(repeat.second),
  }
}
