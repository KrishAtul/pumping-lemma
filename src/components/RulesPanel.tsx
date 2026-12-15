interface Props {
  maxI: number
}

// The formal statement of the lemma, worded like slide 6
function RulesPanel({ maxI }: Props) {
  return (
    <section className="card rules" aria-labelledby="rules-title">
      <h2 id="rules-title">Rules</h2>
      <p className="rules-intro">
        If L is regular, there is a p ≥ 1 such that every w ∈ L with |w| ≥ p can be split as{' '}
        <span className="mono">
          w = <b className="c-x">x</b>
          <b className="c-y">y</b>
          <b className="c-z">z</b>
        </span>{' '}
        where:
      </p>
      <ol className="rules-list">
        <li>
          <span className="mono rule-formula">
            |<b className="c-y">y</b>| ≥ 1
          </span>
          <span className="rule-text">The pumped part is never empty</span>
        </li>
        <li>
          <span className="mono rule-formula">
            |<b className="c-x">x</b>
            <b className="c-y">y</b>| ≤ p
          </span>
          <span className="rule-text">The loop lies within the first p symbols</span>
        </li>
        <li>
          <span className="mono rule-formula">
            <b className="c-x">x</b>
            <b className="c-y">
              y<sup>i</sup>
            </b>
            <b className="c-z">z</b> ∈ L
          </span>
          <span className="rule-text">
            for every i ≥ 0: repeating or removing y keeps the string in L (we check i = 0 to{' '}
            {maxI})
          </span>
        </li>
      </ol>
      <p className="rules-foot">
        <b>Contrapositive:</b> if some long string in L cannot be pumped this way, then L is not
        regular.
      </p>
    </section>
  )
}

export default RulesPanel
