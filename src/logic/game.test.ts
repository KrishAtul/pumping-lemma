import { describe, expect, it } from 'vitest'
import {
  GAME_MAX_P,
  GAME_MIN_P,
  chooseAdversarySplit,
  createGame,
  gameReducer,
  getPhase,
  hintFor,
  pickP,
  pickPFor,
  playerWon,
  survivalCount,
} from './game'
import type { GameState } from './game'
import { evenZeros, languages, palindromes, squareZeros, zeroNOneN } from './languages'
import { MAX_W_LENGTH, analyzeAll } from './pumping'

describe('pickP', () => {
  it('stays between 3 and 6', () => {
    expect(pickP(() => 0)).toBe(GAME_MIN_P)
    expect(pickP(() => 0.9999)).toBe(GAME_MAX_P)
    for (let k = 0; k < 200; k++) {
      const p = pickP()
      expect(p).toBeGreaterThanOrEqual(3)
      expect(p).toBeLessThanOrEqual(6)
    }
  })

  it('can give every value in the range', () => {
    const seen = new Set([0, 0.25, 0.5, 0.75].map((r) => pickP(() => r)))
    expect([...seen].sort()).toEqual([3, 4, 5, 6])
  })
})

describe('pickPFor', () => {
  it('keeps the hinted w within the length limit for every language', () => {
    for (const lang of languages) {
      for (const r of [0, 0.3, 0.6, 0.9999]) {
        const p = pickPFor(lang, () => r)
        expect(p).toBeGreaterThanOrEqual(GAME_MIN_P)
        expect(hintFor(lang, p).w.length, `${lang.name} p = ${p}`).toBeLessThanOrEqual(MAX_W_LENGTH)
      }
    }
  })

  it('stops at p = 5 for 0^(n^2) because 6² = 36 is too long', () => {
    expect(pickPFor(squareZeros, () => 0.9999)).toBe(5)
  })

  it('still uses the full range when the w is short', () => {
    expect(pickPFor(zeroNOneN, () => 0.9999)).toBe(GAME_MAX_P)
  })
})

describe('chooseAdversarySplit', () => {
  it('picks a valid split', () => {
    const best = chooseAdversarySplit('000111', 3, zeroNOneN)
    expect(best.split.y.length).toBeGreaterThanOrEqual(1)
    expect(best.split.x.length + best.split.y.length).toBeLessThanOrEqual(3)
  })

  it('picks the split that survives the most i values', () => {
    const w = '10000'
    const p = 3
    const best = chooseAdversarySplit(w, p, evenZeros)
    const most = Math.max(...analyzeAll(w, p, evenZeros).analyses.map(survivalCount))
    expect(survivalCount(best)).toBe(most)
    expect(best.firstFailingI).toBeNull()
  })

  it('survives every i when w is a bad choice', () => {
    // all 0s is a palindrome, and pumping 0s keeps it a palindrome
    const best = chooseAdversarySplit('0000', 3, palindromes)
    expect(best.firstFailingI).toBeNull()
  })

  it('can only survive i = 1 against the standard w for 0^n 1^n', () => {
    const best = chooseAdversarySplit(zeroNOneN.suggestW(4), 4, zeroNOneN)
    expect(survivalCount(best)).toBe(1)
  })
})

describe('hintFor', () => {
  it('gives a w that is in L and long enough for every language', () => {
    for (const lang of languages) {
      for (let p = GAME_MIN_P; p <= GAME_MAX_P; p++) {
        const hint = hintFor(lang, p)
        expect(lang.isMember(hint.w)).toBe(true)
        expect(hint.w.length).toBeGreaterThanOrEqual(p)
        expect(hint.choose.length).toBeGreaterThan(0)
        expect(hint.pump).toMatch(/i/)
      }
    }
  })

  it('the hinted w always beats the adversary for non-regular languages', () => {
    for (const lang of languages.filter((l) => !l.isRegular)) {
      for (let p = GAME_MIN_P; p <= GAME_MAX_P; p++) {
        const best = chooseAdversarySplit(hintFor(lang, p).w, p, lang)
        expect(best.firstFailingI, `${lang.name} p = ${p}`).not.toBeNull()
      }
    }
  })
})

describe('hint i from the slides', () => {
  it('breaks every allowed split of the hinted w', () => {
    for (const lang of languages.filter((l) => !l.isRegular)) {
      for (let p = 1; p <= 8; p++) {
        const hint = hintFor(lang, p)
        expect(hint.i, lang.name).not.toBeNull()
        const { analyses } = analyzeAll(hint.w, p, lang)
        for (const a of analyses) {
          const pumped = a.results.find((r) => r.i === hint.i)
          expect(pumped?.inLanguage, `${lang.name} p = ${p} y = ${a.split.y}`).toBe(false)
        }
      }
    }
  })

  it('has no i for the regular language', () => {
    expect(hintFor(evenZeros, 4).i).toBeNull()
  })
})

describe('gameReducer', () => {
  function start(): GameState {
    return createGame(zeroNOneN.id, 3)
  }

  it('starts by waiting for w', () => {
    expect(getPhase(start())).toBe('PICK_W')
  })

  it('rejects a w that is too short or not in L', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '01' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    expect(s.problems).toEqual(['W_TOO_SHORT'])
    expect(getPhase(s)).toBe('PICK_W')

    s = gameReducer(s, { type: 'SET_W', w: '0001' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    expect(s.problems).toEqual(['W_NOT_IN_L'])
  })

  it('plays a winning round', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    expect(getPhase(s)).toBe('PICK_I')
    expect(s.adversary).not.toBeNull()

    s = gameReducer(s, { type: 'PICK_I', i: 0 })
    expect(getPhase(s)).toBe('RESULT')
    expect(playerWon(s)).toBe(true)
    expect(s.wins).toBe(1)
    expect(s.losses).toBe(0)
  })

  it('counts a loss when the adversary survives', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    s = gameReducer(s, { type: 'PICK_I', i: 1 })
    expect(playerWon(s)).toBe(false)
    expect(s.losses).toBe(1)
  })

  it('does not count the same pick twice', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    s = gameReducer(s, { type: 'PICK_I', i: 0 })
    s = gameReducer(s, { type: 'PICK_I', i: 2 })
    expect(s.wins).toBe(1)
    expect(s.chosenI).toBe(0)
  })

  it('lets you try another i with the same split', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    const split = s.adversary?.split
    s = gameReducer(s, { type: 'PICK_I', i: 1 })
    s = gameReducer(s, { type: 'TRY_ANOTHER_I' })
    expect(getPhase(s)).toBe('PICK_I')
    expect(s.adversary?.split).toEqual(split)
  })

  it('lets you try another w', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    s = gameReducer(s, { type: 'TRY_ANOTHER_W' })
    expect(getPhase(s)).toBe('PICK_W')
    expect(s.wText).toBe('000111')
  })

  it('keeps the score on a new round but resets the rest', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    s = gameReducer(s, { type: 'PICK_I', i: 0 })
    s = gameReducer(s, { type: 'NEW_ROUND', p: 5 })
    expect(s.p).toBe(5)
    expect(s.wText).toBe('')
    expect(getPhase(s)).toBe('PICK_W')
    expect(s.wins).toBe(1)
    expect(s.round).toBe(2)
  })

  it('starts a new round when the language changes', () => {
    const s = gameReducer(start(), { type: 'SET_LANGUAGE', langId: palindromes.id, p: 4 })
    expect(s.langId).toBe(palindromes.id)
    expect(s.p).toBe(4)
    expect(s.round).toBe(2)
  })

  it('ignores i outside 0 to 5', () => {
    let s = gameReducer(start(), { type: 'SET_W', w: '000111' })
    s = gameReducer(s, { type: 'SUBMIT_W' })
    expect(gameReducer(s, { type: 'PICK_I', i: 6 })).toBe(s)
    expect(gameReducer(s, { type: 'PICK_I', i: -1 })).toBe(s)
  })
})
