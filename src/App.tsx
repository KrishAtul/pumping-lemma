import { useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import Controls from './components/Controls'
import Header from './components/Header'
import RulesPanel from './components/RulesPanel'
import SplitDetail from './components/SplitDetail'
import SplitsTable from './components/SplitsTable'
import VerdictBanner from './components/VerdictBanner'
import { languages } from './logic/languages'
import { analyzeAll, checkInput } from './logic/pumping'
import type { InputProblem, Language } from './logic/types'

const MIN_P = 1
const MAX_P = 12
const MAX_I = 5
const START_P = 4

function findLanguage(id: string): Language {
  return languages.find((l) => l.id === id) ?? languages[0]
}

function App() {
  const [langId, setLangId] = useState(languages[0].id)
  const [pText, setPText] = useState(String(START_P))
  const [w, setW] = useState(() => languages[0].suggestW(START_P))
  const [selected, setSelected] = useState(0)
  const detailRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()

  const lang = findLanguage(langId)
  const p = Number(pText)
  const pIsValid = pText.trim() !== '' && Number.isInteger(p) && p >= MIN_P && p <= MAX_P

  const problems: InputProblem[] = pIsValid ? checkInput(w, p, lang) : ['BAD_P']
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
    // give a good w for the new language straight away
    if (pIsValid) {
      setW(findLanguage(id).suggestW(p))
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
    if (pIsValid) {
      setW(lang.suggestW(p))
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
    <>
      <Header />
      <main className="page">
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
            canAutoFill={pIsValid}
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
      </main>
    </>
  )
}

export default App
