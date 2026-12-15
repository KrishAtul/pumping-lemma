import { useEffect, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from '../animations/animations'
import { buildProof, viewAt } from '../logic/proof'
import type { ProofStep } from '../logic/proof'
import Controls from './Controls'
import { ProofBanner, ProofControls, ProofNarration } from './ProofPanel'
import PumpControl from './PumpControl'
import RulesPanel from './RulesPanel'
import SplitDetail from './SplitDetail'
import SplitsTable from './SplitsTable'
import StringVisualizer from './StringVisualizer'
import VerdictBanner from './VerdictBanner'
import { findLanguage, languages, largestFittingP } from '../logic/languages'
import { MAX_W_LENGTH, analyzeAll, checkInput, getAllSplits } from '../logic/pumping'
import type { InputProblem } from '../logic/types'

const MIN_P = 1
const MAX_P = 12
// the i slider goes from 0 to 6
const MAX_I = 6
const START_P = 4

// how long each kind of proof step stays on screen at 1× speed (ms)
const STEP_TIME: Record<ProofStep['kind'], number> = {
  ASSUME: 1800,
  PICK_P: 1400,
  PICK_W: 1600,
  TRY_SPLIT: 1000,
  PUMP: 850,
  MARK: 750,
  CONCLUDE: 0,
}

// We open on the trace from slide 9: w = 00001111 split as x = 0, y = 00, z = 01111
function slideNineSplit(w: string): number {
  const index = getAllSplits(w, START_P).findIndex((s) => s.x === '0' && s.y === '00')
  return Math.max(index, 0)
}

interface ProofRun {
  steps: ProofStep[]
  index: number
  playing: boolean
}

// The first tab: pick any language, p and w and look at every split
function ExploreTab() {
  const [langId, setLangId] = useState(languages[0].id)
  const [pText, setPText] = useState(String(START_P))
  const [w, setW] = useState(() => languages[0].suggestW(START_P))
  const [selected, setSelected] = useState(() => slideNineSplit(languages[0].suggestW(START_P)))
  const [i, setI] = useState(2)
  const [proof, setProof] = useState<ProofRun | null>(null)
  const [speed, setSpeed] = useState(1)
  const stageRef = useRef<HTMLElement>(null)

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
  const breaking = analyses.filter((a) => a.firstFailingI !== null).length

  // while the proof runs it decides which split and which i we look at
  const view = proof ? viewAt(proof.steps, proof.index) : null
  const shownSplit = view?.split ?? (selected < analyses.length ? selected : 0)
  const shownI = view?.i ?? i
  const shownAnalysis = analyses[shownSplit]
  const atEnd = proof !== null && proof.index === proof.steps.length - 1

  // play the proof: move one step forward after a short wait
  useEffect(() => {
    if (!proof || !proof.playing) return
    const step = proof.steps[proof.index]
    const timer = window.setTimeout(() => {
      setProof((run) => {
        if (!run) return run
        const next = run.index + 1
        return { ...run, index: next, playing: next < run.steps.length - 1 }
      })
    }, STEP_TIME[step.kind] / speed)
    return () => window.clearTimeout(timer)
  }, [proof, speed])

  // any change to the input makes the running proof out of date
  function stopProof() {
    setProof(null)
  }

  function runProof() {
    if (!result) return
    setProof({ steps: buildProof(w, p, result.analyses, result.verdict), index: 0, playing: true })
    stageRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  function changeLanguage(id: string) {
    stopProof()
    setLangId(id)
    setSelected(0)
    // give a good w for the new language straight away, if it fits
    if (pIsValid) {
      const next = findLanguage(id).suggestW(p)
      if (next.length <= MAX_W_LENGTH) setW(next)
    }
  }

  function changeP(value: string) {
    stopProof()
    setPText(value)
    setSelected(0)
  }

  function changeW(value: string) {
    stopProof()
    // spaces are never part of w, so just drop them
    setW(value.replace(/\s/g, ''))
    setSelected(0)
  }

  function autoFill() {
    if (suggestion !== null && suggestionFits) {
      stopProof()
      setW(suggestion)
      setSelected(0)
    }
  }

  function selectSplit(index: number) {
    if (proof || index < 0 || index >= analyses.length) return
    setSelected(index)
  }

  // the drag handles give |x| and |x| + |y|; find that split in the list
  function dragSplit(start: number, end: number) {
    const index = analyses.findIndex((a) => a.split.x.length === start && a.split.x.length + a.split.y.length === end)
    if (index >= 0) setSelected(index)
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

      {result && shownAnalysis ? (
        <>
          <VerdictBanner
            verdict={result.verdict}
            breaking={breaking}
            total={analyses.length}
            maxI={MAX_I}
          />

          <section className="card stage" aria-labelledby="stage-title" ref={stageRef}>
            <div className="stage-head">
              <div>
                <h2 id="stage-title">
                  Split {shownSplit + 1} of {analyses.length}
                </h2>
                <p className="stage-note">
                  {proof
                    ? 'The proof is playing. Press Stop to explore by hand again.'
                    : 'Drag the handles, click a row in the table, or move the i slider.'}
                </p>
              </div>
              <ProofControls
                running={proof !== null}
                playing={proof?.playing ?? false}
                atEnd={atEnd}
                canRun={result !== null}
                speed={speed}
                onRun={runProof}
                onPlay={() =>
                  setProof((run) => run && { ...run, index: atEnd ? 0 : run.index, playing: true })
                }
                onPause={() => setProof((run) => run && { ...run, playing: false })}
                onStep={() =>
                  setProof((run) => run && { ...run, index: Math.min(run.index + 1, run.steps.length - 1) })
                }
                onStop={stopProof}
                onSpeed={setSpeed}
              />
            </div>

            <StringVisualizer
              w={w}
              split={shownAnalysis.split}
              i={shownI}
              p={p}
              editable={proof === null}
              onSplitChange={dragSplit}
            />

            <PumpControl
              split={shownAnalysis.split}
              i={shownI}
              maxI={MAX_I}
              inLanguage={shownAnalysis.results[shownI]?.inLanguage ?? false}
              onChange={setI}
              disabled={proof !== null}
            />

            {proof && view && (
              <div className="proof-box">
                <ProofNarration steps={proof.steps} index={proof.index} analyses={analyses} />
                <ul className="proof-strip" aria-label="Splits checked so far">
                  {analyses.map((_, k) => {
                    const mark = view.marks[k]
                    let className = 'proof-cell'
                    if (mark === 'BROKEN') className += ' proof-cell-broken'
                    if (mark === 'SURVIVED') className += ' proof-cell-survived'
                    if (k === view.split && !view.conclusion) className += ' proof-cell-now'
                    return (
                      <li key={k} className={className}>
                        {mark ? <span>{mark === 'BROKEN' ? '✗' : '!'}</span> : k + 1}
                      </li>
                    )
                  })}
                </ul>
                {view.conclusion && <ProofBanner verdict={view.conclusion} />}
              </div>
            )}
          </section>

          <div className="results">
            <SplitsTable
              analyses={analyses}
              selected={shownSplit}
              onSelect={selectSplit}
              marks={view?.marks ?? {}}
            />
            <div className="detail-wrap">
              <SplitDetail
                analysis={shownAnalysis}
                index={shownSplit}
                total={analyses.length}
                i={shownI}
                onPickI={setI}
                onSelect={selectSplit}
                locked={proof !== null}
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
