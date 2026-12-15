import type { Language } from './types'

// every language here is over the alphabet {0, 1}
function onlyZerosAndOnes(s: string): boolean {
  return /^[01]*$/.test(s)
}

function countChar(s: string, c: string): number {
  let count = 0
  for (const ch of s) {
    if (ch === c) count++
  }
  return count
}

export const zeroNOneN: Language = {
  id: 'zero-n-one-n',
  name: '{ 0ⁿ1ⁿ | n ≥ 0 }',
  description: 'Some 0s followed by the same number of 1s.',
  isRegular: false,
  suggestW: (p) => '0'.repeat(p) + '1'.repeat(p),
  isMember: (s) => {
    // must look like 0...01...1 and have equal counts
    if (!/^0*1*$/.test(s)) return false
    return countChar(s, '0') === countChar(s, '1')
  },
}

export const palindromes: Language = {
  id: 'palindromes',
  name: 'Palindromes over {0, 1}',
  description: 'Strings over {0,1} that read the same forwards and backwards.',
  isRegular: false,
  // 0^p 1 0^p, the 1 in the middle stops us from just pumping 0s
  suggestW: (p) => '0'.repeat(p) + '1' + '0'.repeat(p),
  isMember: (s) => {
    if (!onlyZerosAndOnes(s)) return false
    return s === s.split('').reverse().join('')
  },
}

export const doubledStrings: Language = {
  id: 'ss',
  name: '{ ss | s ∈ {0, 1}* }',
  description: 'A string over {0,1} written twice in a row.',
  isRegular: false,
  suggestW: (p) => {
    const s = '0'.repeat(p) + '1'
    return s + s
  },
  isMember: (s) => {
    if (!onlyZerosAndOnes(s)) return false
    if (s.length % 2 !== 0) return false
    const half = s.length / 2
    return s.slice(0, half) === s.slice(half)
  },
}

export const squareZeros: Language = {
  id: 'zero-n-squared',
  name: '{ 0ⁿ² | n ≥ 0 }',
  description: 'Strings of 0s whose length is a perfect square.',
  isRegular: false,
  suggestW: (p) => '0'.repeat(p * p),
  isMember: (s) => {
    if (!/^0*$/.test(s)) return false
    const root = Math.round(Math.sqrt(s.length))
    return root * root === s.length
  },
}

export const moreZerosThanOnes: Language = {
  id: 'zero-m-one-n-m-gt-n',
  name: '{ 0ᵐ1ⁿ | m > n }',
  description: 'Some 0s followed by some 1s, with more 0s than 1s.',
  isRegular: false,
  // only one extra 0, so pumping down (i = 0) breaks it
  suggestW: (p) => '0'.repeat(p + 1) + '1'.repeat(p),
  isMember: (s) => {
    if (!/^0*1*$/.test(s)) return false
    return countChar(s, '0') > countChar(s, '1')
  },
}

export const evenZeros: Language = {
  id: 'even-zeros',
  name: 'Even number of 0s',
  description: 'Strings over {0,1} with an even number of 0s. This one is regular.',
  isRegular: true,
  // starts with a 1 so there is always a split (y = "1") that survives
  suggestW: (p) => '1' + '0'.repeat(p % 2 === 0 ? p : p + 1),
  isMember: (s) => {
    if (!onlyZerosAndOnes(s)) return false
    return countChar(s, '0') % 2 === 0
  },
}

export const languages: Language[] = [
  zeroNOneN,
  palindromes,
  doubledStrings,
  squareZeros,
  moreZerosThanOnes,
  evenZeros,
]

// The biggest p in [minP, maxP] whose suggested w still fits in maxLength.
// For example 0ⁿ² needs p² characters, so with a limit of 30 it stops at p = 5.
export function largestFittingP(lang: Language, minP: number, maxP: number, maxLength: number): number {
  for (let p = maxP; p > minP; p--) {
    if (lang.suggestW(p).length <= maxLength) return p
  }
  return minP
}

// look up a language by id, falling back to the first one
export function findLanguage(id: string): Language {
  return languages.find((l) => l.id === id) ?? languages[0]
}
