import { describe, expect, it } from 'vitest'
import {
  doubledStrings,
  evenZeros,
  languages,
  moreZerosThanOnes,
  palindromes,
  squareZeros,
  zeroNOneN,
} from './languages'
import { analyzeAll, analyzeSplit, getAllSplits, pump } from './pumping'

describe('getAllSplits', () => {
  it('only gives splits with |y| >= 1 and |xy| <= p', () => {
    const w = '00001111'
    const p = 4
    const splits = getAllSplits(w, p)

    // start 0..3, end start+1..4 gives 4 + 3 + 2 + 1 = 10 splits
    expect(splits).toHaveLength(10)
    for (const s of splits) {
      expect(s.y.length).toBeGreaterThanOrEqual(1)
      expect(s.x.length + s.y.length).toBeLessThanOrEqual(p)
      expect(s.x + s.y + s.z).toBe(w)
    }
  })

  it('does not go past the end of a short string', () => {
    const splits = getAllSplits('01', 5)
    // y can be "0", "01" or "1"
    expect(splits).toHaveLength(3)
  })

  it('gives no splits for an empty string', () => {
    expect(getAllSplits('', 3)).toEqual([])
  })
})

describe('pump', () => {
  const split = { x: 'a', y: 'bc', z: 'd' }

  it('removes y when i = 0', () => {
    expect(pump(split, 0)).toBe('ad')
  })

  it('gives back w when i = 1', () => {
    expect(pump(split, 1)).toBe('abcd')
  })

  it('repeats y i times', () => {
    expect(pump(split, 3)).toBe('abcbcbcd')
  })

  it('rejects negative i', () => {
    expect(() => pump(split, -1)).toThrow()
  })
})

describe('analyzeSplit', () => {
  it('checks i = 0 to maxI', () => {
    const result = analyzeSplit({ x: '', y: '0', z: '0111' }, zeroNOneN, 3)
    expect(result.results.map((r) => r.i)).toEqual([0, 1, 2, 3])
  })

  it('finds the first failing i', () => {
    // w = x + y + z = 000111
    // i = 0 gives 00111 (2 zeros, 3 ones), so it fails right away
    const result = analyzeSplit({ x: '0', y: '0', z: '0111' }, zeroNOneN)
    expect(result.firstFailingI).toBe(0)
    expect(result.results[1].inLanguage).toBe(true)
  })

  it('gives null when every i stays in the language', () => {
    const result = analyzeSplit({ x: '', y: '1', z: '00' }, evenZeros)
    expect(result.firstFailingI).toBeNull()
    expect(result.results.every((r) => r.inLanguage)).toBe(true)
  })
})

describe('analyzeAll', () => {
  it('0^n 1^n with p = 4 and w = 00001111: every split fails', () => {
    const { analyses, verdict } = analyzeAll('00001111', 4, zeroNOneN)

    expect(analyses).toHaveLength(10)
    expect(verdict).toBe('ALL_SPLITS_FAIL')
    for (const a of analyses) {
      // y is only 0s, so pumping down already breaks the count
      expect(a.split.y).toMatch(/^0+$/)
      expect(a.firstFailingI).toBe(0)
    }
  })

  it('even number of 0s has a split that survives', () => {
    const p = 3
    const { verdict } = analyzeAll(evenZeros.suggestW(p), p, evenZeros)
    expect(verdict).toBe('SOME_SPLIT_SURVIVES')
  })

  it('suggested w breaks every non-regular preset', () => {
    for (const lang of languages.filter((l) => !l.isRegular)) {
      for (let p = 1; p <= 5; p++) {
        const { verdict } = analyzeAll(lang.suggestW(p), p, lang)
        expect(verdict, `${lang.name} with p = ${p}`).toBe('ALL_SPLITS_FAIL')
      }
    }
  })

  it('rejects w shorter than p', () => {
    expect(() => analyzeAll('01', 4, zeroNOneN)).toThrow()
  })

  it('rejects p below 1', () => {
    expect(() => analyzeAll('01', 0, zeroNOneN)).toThrow()
  })
})

describe('languages', () => {
  it('every suggested w is in its language and long enough', () => {
    for (const lang of languages) {
      for (let p = 1; p <= 6; p++) {
        const w = lang.suggestW(p)
        expect(lang.isMember(w), `${lang.name} with p = ${p}`).toBe(true)
        expect(w.length).toBeGreaterThanOrEqual(p)
      }
    }
  })

  it('0^n 1^n', () => {
    expect(zeroNOneN.isMember('')).toBe(true)
    expect(zeroNOneN.isMember('0011')).toBe(true)
    expect(zeroNOneN.isMember('011')).toBe(false)
    expect(zeroNOneN.isMember('0101')).toBe(false)
  })

  it('palindromes', () => {
    expect(palindromes.isMember('0110')).toBe(true)
    expect(palindromes.isMember('010')).toBe(true)
    expect(palindromes.isMember('01')).toBe(false)
    expect(palindromes.isMember('a')).toBe(false)
  })

  it('ss', () => {
    expect(doubledStrings.isMember('0101')).toBe(true)
    expect(doubledStrings.isMember('')).toBe(true)
    expect(doubledStrings.isMember('0110')).toBe(false)
    expect(doubledStrings.isMember('010')).toBe(false)
  })

  it('0^(n^2)', () => {
    expect(squareZeros.isMember('')).toBe(true)
    expect(squareZeros.isMember('0')).toBe(true)
    expect(squareZeros.isMember('0000')).toBe(true)
    expect(squareZeros.isMember('000')).toBe(false)
    expect(squareZeros.isMember('0001')).toBe(false)
  })

  it('0^m 1^n with m > n', () => {
    expect(moreZerosThanOnes.isMember('0')).toBe(true)
    expect(moreZerosThanOnes.isMember('00011')).toBe(true)
    expect(moreZerosThanOnes.isMember('0011')).toBe(false)
    expect(moreZerosThanOnes.isMember('010')).toBe(false)
  })

  it('even number of 0s', () => {
    expect(evenZeros.isMember('')).toBe(true)
    expect(evenZeros.isMember('1001')).toBe(true)
    expect(evenZeros.isMember('0')).toBe(false)
    expect(evenZeros.isMember('0002')).toBe(false)
  })
})
