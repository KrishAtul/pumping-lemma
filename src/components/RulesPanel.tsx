interface Props {
  maxI: number
}

// The three things a split has to do for the pumping lemma
function RulesPanel({ maxI }: Props) {
  return (
    <section className="card rules" aria-labelledby="rules-title">
      <h2 id="rules-title">Rules</h2>
      <p className="rules-intro">
        If L is regular, every long enough w can be split into{' '}
        <span className="mono">
          <b className="c-x">x</b>
          <b className="c-y">y</b>
          <b className="c-z">z</b>
        </span>{' '}
        so that:
      </p>
      <ol className="rules-list">
        <li>
          <span className="mono rule-formula">
            |<b className="c-y">y</b>| ≥ 1
          </span>
          <span className="rule-text">y is not empty</span>
        </li>
        <li>
          <span className="mono rule-formula">
            |<b className="c-x">x</b>
            <b className="c-y">y</b>| ≤ p
          </span>
          <span className="rule-text">y sits in the first p characters</span>
        </li>
        <li>
          <span className="mono rule-formula">
            <b className="c-x">x</b>
            <b className="c-y">
              y<sup>i</sup>
            </b>
            <b className="c-z">z</b> ∈ L
          </span>
          <span className="rule-text">for every i ≥ 0 (we check i = 0 to {maxI})</span>
        </li>
      </ol>
    </section>
  )
}

export default RulesPanel
