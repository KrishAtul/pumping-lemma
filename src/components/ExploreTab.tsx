import { useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import Controls from './Controls'
import RulesPanel from './RulesPanel'
import SplitDetail from './SplitDetail'
import SplitsTable from './SplitsTable'
import VerdictBanner from './VerdictBanner'
import { findLanguage, languages, largestFittingP } from '../logic/languages'
import { MAX_W_LENGTH, analyzeAll, checkInput, getAllSplits } from '../logic/pumping'
import type { InputProblem } from '../logic/types'

const MIN_P = 1
const MAX_P = 12
const MAX_I = 5
const START_P = 4

// We open on the trace from slide 9: w = 00001111 split as x = 0, y = 00, z = 01111
function slideNineSplit(w: string): number {
  const index = getAllSplits(w, START_P).findIndex((s) => s.x === '0' && s.y === '00')
  return Math.max(index, 0)
}

// The first tab: pick any language, p and w and look at every split
function ExploreTab() {
  const [langId, setLangId] = useState(languages[0].id)
  const [pText, setPText] = useState(String(START_P))
  const [w, setW] = useState(() => languages[0].suggestW(START_P))
  const [selected, setSelected] = useState(() => slideNineSplit(languages[0].suggestW(START_P)))
  const detailRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()

  const lang = findLanguage(langId)
  const p = Number(pText)
  const pIsValid = pText.trim() !== '' && Number.isInteger(p) && p >= MIN_P && p <= MAX_P

  const problems: InputProblem[] = pIsValid ? checkInput(w, p, lang) : ['BAD_P']

  // the standard w for this p, if it fits in the length limit
  const suggestion = pIsValid ? lang.suggestW(p) : null
  const suggestionFits = suggestion !== null && suggestion.length <= MAX_W_LENGTH
  const autoFillNote =
    suggestion !== null && !suggestionFits
      ? `The standard w for p = ${p} has ${suggestion.length} characters, over the limit. Use p ≤ ${largestFittingP(lang, MIN_P, MAX_P, MAX_W_LENGTH)} to auto-fill.`
      : null
  const inputOk = problems.length === 0

  // only work out all the splits when the input makes sense
  const result = useMemo(
    () => (inputOk ? analyzeAll(w, p, lang, MAX_I) : null),
    [inputOk, w, p, lang],
  )

  const analyses = result?.analyses ?? []
  const selectedIndex = selected < analyses.length ? selected : 0
  const selectedAnalysis = analyses[selectedIndex]
  const breaking = analyses.filter((a) => a.firstFailingI !== null).length

  function changeLanguage(id: string) {
    setLangId(id)
    setSelected(0)
    // give a good w for the new language straight away, if it fits
    if (pIsValid) {
      const next = findLanguage(id).suggestW(p)
      if (next.length <= MAX_W_LENGTH) setW(next)
    }
  }

  function changeP(value: string) {
    setPText(value)
    setSelected(0)
  }

  function changeW(value: string) {
    // spaces are never part of w, so just drop them
    setW(value.replace(/\s/g, ''))
    setSelected(0)
  }

  function autoFill() {
    if (suggestion !== null && suggestionFits) {
      setW(suggestion)
      setSelected(0)
    }
  }

  function selectSplit(index: number) {
    if (index < 0 || index >= analyses.length) return
    setSelected(index)
    // on small screens the detail panel is above the table, so scroll to it
    detailRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }

  return (
    <div className="tab-content">
      <div className="top">
        <Controls
          languages={languages}
          lang={lang}
          onLanguageChange={changeLanguage}
          pText={pText}
          onPChange={changeP}
          minP={MIN_P}
          maxP={MAX_P}
          w={w}
          onWChange={changeW}
          onAutoFill={autoFill}
          canAutoFill={suggestionFits}
          autoFillNote={autoFillNote}
          maxLength={MAX_W_LENGTH}
          problems={problems}
        />
        <RulesPanel maxI={MAX_I} />
      </div>

      {result && selectedAnalysis ? (
        <>
          <VerdictBanner
            verdict={result.verdict}
            breaking={breaking}
            total={analyses.length}
            maxI={MAX_I}
          />
          <div className="results">
            <SplitsTable analyses={analyses} selected={selectedIndex} onSelect={selectSplit} />
            <div className="detail-wrap" ref={detailRef}>
              <SplitDetail
                analysis={selectedAnalysis}
                index={selectedIndex}
                total={analyses.length}
                maxI={MAX_I}
                onSelect={selectSplit}
              />
            </div>
          </div>
        </>
      ) : (
        <p className="empty-state">Fix the input above to see the splits.</p>
      )}
    </div>
  )
}

export default ExploreTab
