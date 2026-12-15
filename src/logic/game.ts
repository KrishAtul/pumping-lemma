// Logic for the "Play the Game" tab. You play against an adversary:
//   1. the adversary picks p
//   2. you pick w (in L, at least p long)
//   3. the adversary picks the split x y z
//   4. you pick i, and you win if x y^i z falls out of L
// Everything here is pure so it can be tested without React.

import { findLanguage, largestFittingP } from './languages'
import { MAX_W_LENGTH, analyzeSplit, checkInput, getAllSplits } from './pumping'
import type { InputProblem, Language, SplitAnalysis } from './types'

export const GAME_MIN_P = 3
export const GAME_MAX_P = 6
export const GAME_MAX_I = 5

// rng gives a number in [0, 1), same as Math.random. Passing it in makes testing easy.
// maxP lets us keep p small enough that the standard w fits in the length limit.
export function pickP(rng: () => number = Math.random, maxP = GAME_MAX_P): number {
  const top = Math.max(GAME_MIN_P, Math.min(maxP, GAME_MAX_P))
  const count = top - GAME_MIN_P + 1
  return GAME_MIN_P + Math.min(count - 1, Math.floor(rng() * count))
}

// the adversary's p for this language, never so big that the hinted w is too long
export function pickPFor(lang: Language, rng: () => number = Math.random): number {
  return pickP(rng, largestFittingP(lang, GAME_MIN_P, GAME_MAX_P, MAX_W_LENGTH))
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

// The standard w for each language, written the same way as slides 8 and 10:
// which w to choose, which i to pump with, and why the result falls out of L.
export interface Hint {
  w: string
  // the i from the slides, or null when no i can work (a regular language)
  i: number | null
  choose: string
  pump: string
  result: string
}

export function hintFor(lang: Language, p: number): Hint {
  const w = lang.suggestW(p)
  switch (lang.id) {
    case 'zero-n-one-n':
      return {
        w,
        choose: 'w = 0ᵖ1ᵖ. Since |xy| ≤ p, y = 0ᵏ sits inside the block of 0s.',
        i: 2,
        pump: 'i = 2, adding k extra 0s',
        result: '0ᵖ⁺ᵏ1ᵖ has more 0s than 1s',
      }
    case 'palindromes':
      return {
        w,
        choose: 'w = 0ᵖ10ᵖ',
        i: 0,
        pump: 'i = 0, removing 0s from the first block',
        result: '0ᵖ⁻ᵏ10ᵖ is not a palindrome',
      }
    case 'ss':
      return {
        w,
        choose: 'w = 0ᵖ10ᵖ1',
        i: 2,
        pump: 'i = 2, adding k extra 0s at the front',
        result: '0ᵖ⁺ᵏ10ᵖ1 has no two equal halves',
      }
    case 'zero-n-squared':
      return {
        w,
        choose: 'w = 0ᵖ²',
        i: 2,
        pump: 'i = 2, the length becomes p² + k',
        result: 'p² < p² + k < (p + 1)², so it is not a square',
      }
    case 'zero-m-one-n-m-gt-n':
      return {
        w,
        choose: 'w = 0ᵖ⁺¹1ᵖ',
        i: 0,
        pump: 'i = 0 (pump down)',
        result: '0ᵖ⁺¹⁻ᵏ1ᵖ has no more 0s than 1s',
      }
    default:
      return {
        w,
        choose: 'any w in L',
        i: null,
        pump: 'any i',
        result: lang.isRegular
          ? 'this language is regular, so the adversary can always find a split that survives'
          : 'pick w so that |xy| ≤ p fixes where y is',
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
