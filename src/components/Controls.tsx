import { useId } from 'react'
import type { InputProblem, Language } from '../logic/types'

interface Props {
  languages: Language[]
  lang: Language
  onLanguageChange: (id: string) => void
  pText: string
  onPChange: (value: string) => void
  minP: number
  maxP: number
  w: string
  onWChange: (value: string) => void
  onAutoFill: () => void
  canAutoFill: boolean
  // shown under the button when the standard w would be too long
  autoFillNote: string | null
  maxLength: number
  problems: InputProblem[]
}

function Controls(props: Props) {
  const { lang, pText, w, problems, minP, maxP } = props
  const langId = useId()
  const pId = useId()
  const wId = useId()

  // turn each problem code into a sentence
  function messageFor(problem: InputProblem): string {
    switch (problem) {
      case 'BAD_P':
        return `p has to be a whole number from ${minP} to ${maxP}.`
      case 'W_TOO_SHORT':
        return w === ''
          ? `w is empty. It needs at least p = ${pText} characters.`
          : `|w| = ${w.length} is shorter than p = ${pText}. The lemma only talks about strings with |w| ≥ p.`
      case 'W_TOO_LONG':
        return `|w| = ${w.length} is over the limit of ${props.maxLength} characters.`
      case 'W_NOT_IN_L':
        return w === ''
          ? 'w is empty. Type a string or press "Auto-fill w".'
          : 'w is not in L, so pumping it proves nothing. Try "Auto-fill w".'
    }
  }

  return (
    <section className="card controls" aria-label="Settings">
      <div className="fields">
        <div className="field">
          <label htmlFor={langId}>Language L</label>
          <select
            id={langId}
            value={lang.id}
            onChange={(e) => props.onLanguageChange(e.target.value)}
          >
            {props.languages.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <p className="hint">{lang.description}</p>
        </div>

        <div className="field">
          <label htmlFor={pId}>p</label>
          <input
            id={pId}
            type="number"
            inputMode="numeric"
            min={minP}
            max={maxP}
            step={1}
            value={pText}
            onChange={(e) => props.onPChange(e.target.value)}
          />
          <p className="hint">
            {minP} to {maxP}
          </p>
        </div>

        <div className="field field-w">
          <label htmlFor={wId}>w</label>
          <div className="w-row">
            <input
              id={wId}
              type="text"
              className="mono"
              spellCheck={false}
              autoComplete="off"
              maxLength={props.maxLength}
              value={w}
              onChange={(e) => props.onWChange(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              onClick={props.onAutoFill}
              disabled={!props.canAutoFill}
            >
              Auto-fill w
            </button>
          </div>
          <p className="hint">
            |w| = {w.length} (at most {props.maxLength})
          </p>
          {props.autoFillNote && <p className="hint">{props.autoFillNote}</p>}
        </div>
      </div>

      <ul className="warnings" aria-live="polite">
        {problems
          // for an empty w one "w is empty" message is enough
          .filter((problem) => !(w === '' && problem === 'W_NOT_IN_L' && problems.includes('W_TOO_SHORT')))
          .map((problem) => (
            <li key={problem} className="warning">
              ⚠ {messageFor(problem)}
            </li>
          ))}
      </ul>
    </section>
  )
}

export default Controls
