// Logic for the "Play the Game" tab. You play against an adversary:
//   1. the adversary picks p
//   2. you pick w (in L, at least p long)
//   3. the adversary picks the split x y z
//   4. you pick i, and you win if x y^i z falls out of L
// Everything here is pure so it can be tested without React.

import { findLanguage } from './languages'
import { analyzeSplit, checkInput, getAllSplits } from './pumping'
import type { InputProblem, Language, SplitAnalysis } from './types'

export const GAME_MIN_P = 3
export const GAME_MAX_P = 6
export const GAME_MAX_I = 5

// rng gives a number in [0, 1), same as Math.random. Passing it in makes testing easy.
export function pickP(rng: () => number = Math.random): number {
  const count = GAME_MAX_P - GAME_MIN_P + 1
  return GAME_MIN_P + Math.min(count - 1, Math.floor(rng() * count))
}

// how many values of i keep the pumped string inside L
export function survivalCount(analysis: SplitAnalysis): number {
  return analysis.results.filter((r) => r.inLanguage).length
}

// The adversary tries every valid split and keeps the one that survives the
// most values of i. If two splits tie, the one that fails later wins, and
// after that the first one in the list.
export function chooseAdversarySplit(
  w: string,
  p: number,
  lang: Language,
  maxI = GAME_MAX_I,
): SplitAnalysis {
  const splits = getAllSplits(w, p)
  if (splits.length === 0) {
    throw new Error('there is no valid split for this w and p')
  }

  let best = analyzeSplit(splits[0], lang, maxI)
  for (const split of splits.slice(1)) {
    const current = analyzeSplit(split, lang, maxI)
    if (isBetterForAdversary(current, best)) {
      best = current
    }
  }
  return best
}

function isBetterForAdversary(a: SplitAnalysis, b: SplitAnalysis): boolean {
  const diff = survivalCount(a) - survivalCount(b)
  if (diff !== 0) return diff > 0
  // a split that never fails beats one that fails at some point
  const failA = a.firstFailingI ?? Infinity
  const failB = b.firstFailingI ?? Infinity
  return failA > failB
}

// The standard w for each language, with a short reason why it works
export function hintFor(lang: Language, p: number): { w: string; why: string } {
  const w = lang.suggestW(p)
  switch (lang.id) {
    case 'zero-n-one-n':
      return { w, why: 'Use 0^p 1^p. Since |xy| ≤ p, y is only 0s, so pumping changes the 0s but not the 1s.' }
    case 'palindromes':
      return { w, why: 'Use 0^p 1 0^p. y is stuck in the first block of 0s, so pumping breaks the mirror.' }
    case 'ss':
      return { w, why: 'Use 0^p 1 0^p 1. y is only 0s from the first half, so pumping makes the two halves different.' }
    case 'zero-n-squared':
      return { w, why: 'Use 0^(p²). With i = 2 the length is between p² + 1 and p² + p, which is less than (p+1)², so it is not a square.' }
    case 'zero-m-one-n-m-gt-n':
      return { w, why: 'Use 0^(p+1) 1^p. y is only 0s, so pump down with i = 0 and there are no longer more 0s than 1s.' }
    default:
      return {
        w,
        why: lang.isRegular
          ? 'This language is regular, so no w can beat the adversary. Try it and watch it survive.'
          : 'Try a w where y is forced into one part of the string.',
      }
  }
}

// ---------- the game state ----------

export interface GameState {
  langId: string
  p: number
  wText: string
  problems: InputProblem[]
  // the adversary's split, once you have locked in w
  adversary: SplitAnalysis | null
  chosenI: number | null
  wins: number
  losses: number
  round: number
}

export type GamePhase = 'PICK_W' | 'PICK_I' | 'RESULT'

export type GameAction =
  | { type: 'NEW_ROUND'; p: number }
  | { type: 'SET_LANGUAGE'; langId: string; p: number }
  | { type: 'SET_W'; w: string }
  | { type: 'SUBMIT_W' }
  | { type: 'PICK_I'; i: number }
  | { type: 'TRY_ANOTHER_I' }
  | { type: 'TRY_ANOTHER_W' }

export function createGame(langId: string, p: number): GameState {
  return {
    langId,
    p,
    wText: '',
    problems: [],
    adversary: null,
    chosenI: null,
    wins: 0,
    losses: 0,
    round: 1,
  }
}

export function getPhase(state: GameState): GamePhase {
  if (state.adversary === null) return 'PICK_W'
  if (state.chosenI === null) return 'PICK_I'
  return 'RESULT'
}

// did the chosen i push the string out of L?
export function playerWon(state: GameState): boolean | null {
  if (state.adversary === null || state.chosenI === null) return null
  const result = state.adversary.results.find((r) => r.i === state.chosenI)
  return result ? !result.inLanguage : null
}

function freshRound(state: GameState, p: number): GameState {
  return {
    ...state,
    p,
    wText: '',
    problems: [],
    adversary: null,
    chosenI: null,
    round: state.round + 1,
  }
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEW_ROUND':
      return freshRound(state, action.p)

    case 'SET_LANGUAGE':
      return { ...freshRound(state, action.p), langId: action.langId }

    case 'SET_W':
      // you can only change w before the adversary has split it
      if (getPhase(state) !== 'PICK_W') return state
      return { ...state, wText: action.w, problems: [] }

    case 'SUBMIT_W': {
      if (getPhase(state) !== 'PICK_W') return state
      const lang = findLanguage(state.langId)
      const problems = checkInput(state.wText, state.p, lang)
      if (problems.length > 0) {
        return { ...state, problems }
      }
      return {
        ...state,
        problems: [],
        adversary: chooseAdversarySplit(state.wText, state.p, lang),
      }
    }

    case 'PICK_I': {
      if (getPhase(state) !== 'PICK_I') return state
      if (!Number.isInteger(action.i) || action.i < 0 || action.i > GAME_MAX_I) return state
      const next = { ...state, chosenI: action.i }
      return playerWon(next)
        ? { ...next, wins: state.wins + 1 }
        : { ...next, losses: state.losses + 1 }
    }

    case 'TRY_ANOTHER_I':
      if (getPhase(state) !== 'RESULT') return state
      return { ...state, chosenI: null }

    case 'TRY_ANOTHER_W':
      return { ...state, adversary: null, chosenI: null, problems: [] }
  }
}
