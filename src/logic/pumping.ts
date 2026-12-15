import type { InputProblem, Language, PumpResult, Split, SplitAnalysis, Verdict } from './types'

// Longest w we allow anywhere in the app, so the table and tiles stay readable
export const MAX_W_LENGTH = 30

// Checks w and p before we try any splits. An empty list means all good.
export function checkInput(w: string, p: number, lang: Language): InputProblem[] {
  const problems: InputProblem[] = []

  if (!Number.isInteger(p) || p < 1) {
    problems.push('BAD_P')
  } else if (w.length < p) {
    problems.push('W_TOO_SHORT')
  }

  if (w.length > MAX_W_LENGTH) {
    problems.push('W_TOO_LONG')
  }

  if (!lang.isMember(w)) {
    problems.push('W_NOT_IN_L')
  }

  return problems
}

// Every way to write w = xyz with |y| >= 1 and |xy| <= p.
// start is where y begins and end is where y stops (end is not included).
export function getAllSplits(w: string, p: number): Split[] {
  const splits: Split[] = []
  const maxEnd = Math.min(p, w.length)

  for (let start = 0; start < maxEnd; start++) {
    for (let end = start + 1; end <= maxEnd; end++) {
      splits.push({
        x: w.slice(0, start),
        y: w.slice(start, end),
        z: w.slice(end),
      })
    }
  }

  return splits
}

// x y^i z
export function pump(split: Split, i: number): string {
  if (i < 0 || !Number.isInteger(i)) {
    throw new Error('i has to be a whole number, 0 or more')
  }
  return split.x + split.y.repeat(i) + split.z
}

// Pump one split for i = 0 to maxI and check each result.
export function analyzeSplit(split: Split, lang: Language, maxI = 5): SplitAnalysis {
  const results: PumpResult[] = []
  let firstFailingI: number | null = null

  for (let i = 0; i <= maxI; i++) {
    const s = pump(split, i)
    const inLanguage = lang.isMember(s)
    results.push({ i, string: s, inLanguage })

    if (!inLanguage && firstFailingI === null) {
      firstFailingI = i
    }
  }

  return { split, results, firstFailingI }
}

// Try every split of w. If every split fails for some i, then w shows
// the language breaks the pumping lemma for this p.
export function analyzeAll(
  w: string,
  p: number,
  lang: Language,
  maxI = 5,
): { analyses: SplitAnalysis[]; verdict: Verdict } {
  // the lemma only talks about strings of length at least p
  if (!Number.isInteger(p) || p < 1) {
    throw new Error('p has to be a whole number, 1 or more')
  }
  if (w.length < p) {
    throw new Error('w has to be at least p characters long')
  }

  const analyses = getAllSplits(w, p).map((split) => analyzeSplit(split, lang, maxI))
  const allFail = analyses.every((a) => a.firstFailingI !== null)

  return {
    analyses,
    verdict: allFail ? 'ALL_SPLITS_FAIL' : 'SOME_SPLIT_SURVIVES',
  }
}
