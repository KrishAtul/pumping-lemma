import { useId, useReducer, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  GAME_MAX_I,
  createGame,
  gameReducer,
  getPhase,
  hintFor,
  pickP,
  playerWon,
} from '../logic/game'
import { findLanguage, languages } from '../logic/languages'
import type { InputProblem } from '../logic/types'
import Part from './Part'
import PumpedText from './PumpedText'
import PumpVisualizer from './PumpVisualizer'
import { useSmoothTransition } from './motion'

const I_VALUES = Array.from({ length: GAME_MAX_I + 1 }, (_, i) => i)

const STEPS = ['Adversary picks p', 'You pick w', 'Adversary splits, you pick i', 'See who wins']

function GameTab() {
  const [state, dispatch] = useReducer(gameReducer, languages[0].id, (id) =>
    createGame(id, pickP()),
  )
  // which round the hint was opened in, so it closes on a new round
  const [hintRound, setHintRound] = useState<number | null>(null)
  const transition = useSmoothTransition()
  const langSelectId = useId()
  const wInputId = useId()

  const lang = findLanguage(state.langId)
  const phase = getPhase(state)
  const won = playerWon(state)
  const adversary = state.adversary
  const chosen = adversary?.results.find((r) => r.i === state.chosenI) ?? null
  const hint = hintFor(lang, state.p)
  const showHint = hintRound === state.round
  const currentStep = phase === 'PICK_W' ? 1 : phase === 'PICK_I' ? 2 : 3

  function messageFor(problem: InputProblem): string {
    switch (problem) {
      case 'BAD_P':
        return 'p is not valid. Start a new round.'
      case 'W_TOO_SHORT':
        return `|w| = ${state.wText.length}, but it has to be at least p = ${state.p}.`
      case 'W_NOT_IN_L':
        return state.wText === '' ? 'Type a string first.' : 'w is not in L. Pick a string from the language.'
    }
  }

  function submitW(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    dispatch({ type: 'SUBMIT_W' })
  }

  return (
    <div className="tab-content game">
      <div className="game-top">
        <section className="card game-setup" aria-label="Round setup">
          <div className="field">
            <label htmlFor={langSelectId}>Language L</label>
            <select
              id={langSelectId}
              value={lang.id}
              onChange={(e) => dispatch({ type: 'SET_LANGUAGE', langId: e.target.value, p: pickP() })}
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <p className="hint">{lang.description}</p>
          </div>

          <div className="adversary-p" aria-live="polite">
            <span className="adversary-p-label">Round {state.round}: the adversary picks</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`${state.round}-${state.p}`}
                className="adversary-p-value mono"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={transition}
              >
                p = {state.p}
              </motion.span>
            </AnimatePresence>
          </div>
        </section>

        <section className="card scoreboard" aria-label="Score">
          <h2>Score</h2>
          <div className="score-row">
            <div className="score score-you">
              <span className="score-num">{state.wins}</span>
              <span className="score-label">You</span>
            </div>
            <div className="score score-adv">
              <span className="score-num">{state.losses}</span>
              <span className="score-label">Adversary</span>
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => dispatch({ type: 'NEW_ROUND', p: pickP() })}
          >
            New round
          </button>
        </section>
      </div>

      <ol className="steps" aria-label="Game steps">
        {STEPS.map((step, k) => (
          <li
            key={step}
            className={k < currentStep ? 'step step-done' : k === currentStep ? 'step step-now' : 'step'}
            aria-current={k === currentStep ? 'step' : undefined}
          >
            <span className="step-num">{k + 1}</span>
            {step}
          </li>
        ))}
      </ol>

      <section className="card" aria-labelledby="pick-w-title">
        <h2 id="pick-w-title">Your move: pick w</h2>
        <p className="hint">
          w must be in L and at least p = {state.p} characters long. Pick it so that every split can be
          broken.
        </p>
        <form className="w-row game-w" onSubmit={submitW}>
          <label htmlFor={wInputId} className="sr-only">
            w
          </label>
          <input
            id={wInputId}
            type="text"
            className="mono"
            spellCheck={false}
            autoComplete="off"
            maxLength={60}
            placeholder="type w here"
            value={state.wText}
            readOnly={phase !== 'PICK_W'}
            onChange={(e) => dispatch({ type: 'SET_W', w: e.target.value.replace(/\s/g, '') })}
          />
          <button type="submit" className="btn" disabled={phase !== 'PICK_W'}>
            Lock in w
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setHintRound(showHint ? null : state.round)}
            aria-expanded={showHint}
          >
            {showHint ? 'Hide hint' : 'Hint'}
          </button>
        </form>
        <p className="hint">|w| = {state.wText.length}</p>

        <ul className="warnings" aria-live="polite">
          {state.problems.map((problem) => (
            <li key={problem} className="warning">
              ⚠ {messageFor(problem)}
            </li>
          ))}
        </ul>

        <AnimatePresence initial={false}>
          {showHint && (
            <motion.div
              className="hint-box"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={transition}
            >
              <p>
                <b>Standard choice:</b> <span className="mono hint-w">{hint.w}</span>
              </p>
              <p>{hint.why}</p>
              {phase === 'PICK_W' && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => dispatch({ type: 'SET_W', w: hint.w })}
                >
                  Use this w
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {adversary && (
        <section className="card" aria-labelledby="split-title">
          <h2 id="split-title">The adversary splits w</h2>
          <p className="split-line mono">
            x = <Part text={adversary.split.x} kind="x" />, y ={' '}
            <Part text={adversary.split.y} kind="y" />, z = <Part text={adversary.split.z} kind="z" />
          </p>
          <PumpVisualizer split={adversary.split} i={state.chosenI ?? 1} />

          <h3 className="pick-i-title">Your move: pick i</h3>
          <div className="i-buttons" role="group" aria-label="Pick i">
            {I_VALUES.map((i) => (
              <button
                key={i}
                type="button"
                className={state.chosenI === i ? 'btn i-btn i-btn-chosen' : 'btn btn-ghost i-btn'}
                disabled={phase !== 'PICK_I'}
                onClick={() => dispatch({ type: 'PICK_I', i })}
              >
                i = {i}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {chosen && (
              <motion.div
                key={chosen.i}
                className="game-result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={transition}
              >
                <p className={chosen.inLanguage ? 'pump-line in' : 'pump-line out'}>
                  <span className="mono">
                    x y<sup>{chosen.i}</sup> z =
                  </span>{' '}
                  <PumpedText split={adversary.split} i={chosen.i} compact={chosen.string.length > 36} />{' '}
                  <b>{chosen.inLanguage ? '✓ in L' : '✗ not in L'}</b>
                </p>

                <div
                  className={won ? 'verdict verdict-win' : 'verdict verdict-survive'}
                  role="status"
                >
                  <span className="verdict-icon" aria-hidden="true">
                    {won ? '★' : '!'}
                  </span>
                  <div>
                    {won
                      ? 'You win, the language is not regular'
                      : 'The adversary survived, try another i or another w'}
                    {won && (
                      <small className="verdict-note">
                        You beat p = {state.p}. The proof works because the same kind of w wins for
                        every p, so try a new round and win again.
                      </small>
                    )}
                  </div>
                </div>

                <div className="game-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => dispatch({ type: 'TRY_ANOTHER_I' })}
                  >
                    Try another i
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => dispatch({ type: 'TRY_ANOTHER_W' })}
                  >
                    Try another w
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => dispatch({ type: 'NEW_ROUND', p: pickP() })}
                  >
                    New round
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )}
    </div>
  )
}

export default GameTab
