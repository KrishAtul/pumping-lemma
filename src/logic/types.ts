// Shared types for the pumping lemma logic.

// A language we can test. isMember says if a string is in the language,
// and suggestW gives a good starting string for a given pumping length p.
export interface Language {
  id: string
  name: string
  description: string
  suggestW: (p: number) => string
  isMember: (s: string) => boolean
  isRegular: boolean
}

// One way of cutting w into three parts, w = xyz
export interface Split {
  x: string
  y: string
  z: string
}

// What we got after pumping y exactly i times
export interface PumpResult {
  i: number
  string: string
  inLanguage: boolean
}

// All pump results for one split. firstFailingI is the first i that
// gives a string outside the language, or null if every i stayed inside.
export interface SplitAnalysis {
  split: Split
  results: PumpResult[]
  firstFailingI: number | null
}

// ALL_SPLITS_FAIL means every split breaks for some i, so w works as a
// counterexample. SOME_SPLIT_SURVIVES means at least one split stays in
// the language for every i we tried.
export type Verdict = 'ALL_SPLITS_FAIL' | 'SOME_SPLIT_SURVIVES'

// Things that can be wrong with the input before we even start
export type InputProblem = 'BAD_P' | 'W_TOO_SHORT' | 'W_TOO_LONG' | 'W_NOT_IN_L'
