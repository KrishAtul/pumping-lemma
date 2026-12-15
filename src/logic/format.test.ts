import { describe, expect, it } from 'vitest'
import { toRuns } from './format'
import { evenZeros, zeroNOneN } from './languages'
import { checkInput } from './pumping'

describe('toRuns', () => {
  it('groups repeated characters', () => {
    expect(toRuns('0000111')).toEqual([
      { char: '0', count: 4 },
      { char: '1', count: 3 },
    ])
  })

  it('keeps single characters as runs of 1', () => {
    expect(toRuns('010')).toEqual([
      { char: '0', count: 1 },
      { char: '1', count: 1 },
      { char: '0', count: 1 },
    ])
  })

  it('gives nothing for an empty string', () => {
    expect(toRuns('')).toEqual([])
  })
})

describe('checkInput', () => {
  it('is happy with a good w', () => {
    expect(checkInput('00001111', 4, zeroNOneN)).toEqual([])
  })

  it('complains when w is shorter than p', () => {
    expect(checkInput('01', 4, zeroNOneN)).toEqual(['W_TOO_SHORT'])
  })

  it('complains when w is not in L', () => {
    expect(checkInput('0001111', 4, zeroNOneN)).toEqual(['W_NOT_IN_L'])
  })

  it('can report two problems at once', () => {
    expect(checkInput('0', 4, evenZeros)).toEqual(['W_TOO_SHORT', 'W_NOT_IN_L'])
  })

  it('complains about a bad p', () => {
    expect(checkInput('0011', 0, zeroNOneN)).toEqual(['BAD_P'])
    expect(checkInput('0011', 2.5, zeroNOneN)).toEqual(['BAD_P'])
  })
})
